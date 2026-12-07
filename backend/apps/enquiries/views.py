import logging
import os
from rest_framework import generics, viewsets, permissions, status
from rest_framework.response import Response
from rest_framework.decorators import action
from rest_framework.parsers import MultiPartParser, FormParser, JSONParser
from django.db import DatabaseError
from django.db.models import Q
from django.db.models import Count
from django.http import FileResponse, Http404, HttpResponse
from django.shortcuts import get_object_or_404
from django.views.decorators.csrf import csrf_exempt
from django.views.decorators.http import require_http_methods
from apps.core.pagination import StandardResultsSetPagination
from . import outreach
from .models import Enquiry, OutreachLead
from .serializers import EnquiryCreateSerializer, EnquiryDetailSerializer, OutreachLeadSerializer
from .services import trigger_enquiry_notifications


logger = logging.getLogger(__name__)


class PublicEnquiryCreateView(generics.CreateAPIView):
    """Public customer enquiry submission endpoint with automated email alerts and optional attachments."""
    queryset = Enquiry.objects.all()
    serializer_class = EnquiryCreateSerializer
    permission_classes = [permissions.AllowAny]
    throttle_scope = 'enquiry'
    parser_classes = [MultiPartParser, FormParser, JSONParser]

    def perform_create(self, serializer):
        user = self.request.user if (self.request.user and self.request.user.is_authenticated) else None
        if not user:
            email = serializer.validated_data.get('email', '').strip().lower()
            if email:
                from django.contrib.auth.models import User
                user = User.objects.filter(email__iexact=email).first()

        enquiry = serializer.save(user=user)
        if enquiry.attachment and not enquiry.attachment_url:
            try:
                enquiry.attachment_url = f"/api/v1/owner/enquiries/{enquiry.id}/attachment/"
                enquiry.save(update_fields=['attachment_url'])
            except DatabaseError:
                logger.exception('Could not save attachment url for enquiry %s', enquiry.id)
        trigger_enquiry_notifications(enquiry)
        from apps.catalog.backup_service import trigger_auto_backup_async
        trigger_auto_backup_async(force=True)


class OwnerEnquiryViewSet(viewsets.ModelViewSet):
    """Owner enquiry management ViewSet."""
    queryset = Enquiry.objects.all().select_related('product')
    serializer_class = EnquiryDetailSerializer
    permission_classes = [permissions.IsAuthenticated, permissions.IsAdminUser]
    pagination_class = StandardResultsSetPagination

    @action(detail=True, methods=['get'], url_path='attachment', permission_classes=[permissions.IsAuthenticated, permissions.IsAdminUser])
    def download_attachment(self, request, pk=None):
        """Secure authenticated attachment download endpoint enforcing least-privilege owner access."""
        enquiry = self.get_object()
        if not enquiry.attachment:
            raise Http404("No attachment associated with this enquiry.")
        try:
            file_handle = enquiry.attachment.open('rb')
            filename = os.path.basename(enquiry.attachment.name)
            response = FileResponse(file_handle, as_attachment=True, filename=filename)
            response['X-Content-Type-Options'] = 'nosniff'
            return response
        except (FileNotFoundError, ValueError):
            raise Http404("Attachment file does not exist on storage.")

    def perform_update(self, serializer):
        serializer.save()
        from apps.catalog.backup_service import trigger_auto_backup_async
        trigger_auto_backup_async(force=True)

    def perform_destroy(self, instance):
        instance.delete()
        from apps.catalog.backup_service import trigger_auto_backup_async
        trigger_auto_backup_async(force=True)

    def get_queryset(self):
        qs = super().get_queryset()
        status_param = self.request.query_params.get('status')
        if status_param:
            qs = qs.filter(status=status_param)

        q = self.request.query_params.get('search')
        if q:
            qs = qs.filter(
                Q(full_name__icontains=q) |
                Q(company_name__icontains=q) |
                Q(email__icontains=q) |
                Q(phone__icontains=q) |
                Q(message__icontains=q)
            )
        return qs


class OwnerOutreachViewSet(viewsets.ModelViewSet):
    """Owner view of first-contact outreach: import leads, send paced intro emails, track replies."""
    queryset = OutreachLead.objects.all()
    serializer_class = OutreachLeadSerializer
    permission_classes = [permissions.IsAuthenticated, permissions.IsAdminUser]
    pagination_class = StandardResultsSetPagination
    http_method_names = ['get', 'patch', 'post', 'delete']

    def get_queryset(self):
        qs = super().get_queryset()
        status_param = self.request.query_params.get('status')
        if status_param:
            qs = qs.filter(status=status_param)
        q = self.request.query_params.get('search')
        if q:
            qs = qs.filter(Q(name__icontains=q) | Q(email__icontains=q) | Q(phone__icontains=q) | Q(address__icontains=q))
        return qs

    def create(self, request, *args, **kwargs):
        return Response({'detail': 'Add leads with the CSV import.'}, status=status.HTTP_405_METHOD_NOT_ALLOWED)

    @action(detail=False, methods=['get'])
    def stats(self, request):
        counts = dict(OutreachLead.objects.values_list('status').annotate(n=Count('id')))
        return Response({'total': sum(counts.values()), 'by_status': counts})

    @action(detail=False, methods=['post'], url_path='import', parser_classes=[MultiPartParser, FormParser])
    def import_leads(self, request):
        upload = request.FILES.get('file')
        if not upload or not upload.name.lower().endswith('.csv'):
            return Response({'detail': 'Upload a .csv file.'}, status=status.HTTP_400_BAD_REQUEST)
        if upload.size > 10 * 1024 * 1024:
            return Response({'detail': 'CSV must be under 10 MB.'}, status=status.HTTP_400_BAD_REQUEST)
        segment = (request.data.get('segment') or 'school').strip()[:50] or 'school'
        return Response(outreach.import_csv(upload.file, segment=segment))

    @action(detail=False, methods=['post'], url_path='send-batch')
    def send_batch(self, request):
        try:
            count = int(request.data.get('count', outreach.MAX_BATCH))
        except (TypeError, ValueError):
            return Response({'detail': 'count must be a number.'}, status=status.HTTP_400_BAD_REQUEST)
        segment = (request.data.get('segment') or 'school').strip()[:50] or 'school'
        # Fixed public URL: behind the Next.js proxy the request host is the internal backend address.
        base = f'{outreach.SITE}/api/v1/outreach/unsubscribe/'
        queued = outreach.start_batch(count, base, segment=segment)
        if queued is None:
            return Response({'detail': 'A batch is already sending. Wait for it to finish.'}, status=status.HTTP_409_CONFLICT)
        return Response({'queued': queued, 'seconds_between_sends': outreach.SEND_GAP_SECONDS})


@require_http_methods(['GET', 'POST'])
@csrf_exempt  # the unguessable token in the URL is the credential; there is no session to protect
def outreach_unsubscribe(request, token):
    """Opt-out link from outreach emails. GET only shows a button, so mail scanners that open links do not unsubscribe."""
    lead = get_object_or_404(OutreachLead, unsubscribe_token=token)
    if request.method == 'POST':
        if lead.status != 'unsubscribed':
            lead.status = 'unsubscribed'
            lead.next_followup = None
            lead.save(update_fields=['status', 'next_followup', 'updated_at'])
        body = '<h2>You are unsubscribed</h2><p>The Print Planet will not email this address again.</p>'
    else:
        body = ('<h2>Stop emails from The Print Planet?</h2>'
                '<form method="post"><button type="submit" style="padding:10px 18px;font-size:15px">Unsubscribe</button></form>')
    return HttpResponse(
        '<!DOCTYPE html><meta charset="utf-8"><meta name="viewport" content="width=device-width">'
        '<meta name="robots" content="noindex"><title>Unsubscribe</title>'
        f'<body style="font-family:Arial,sans-serif;max-width:480px;margin:60px auto;padding:0 16px">{body}</body>'
    )
