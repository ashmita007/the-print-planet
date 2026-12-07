import csv
import logging
import os
from rest_framework import generics, viewsets, permissions, status
from rest_framework.response import Response
from rest_framework.decorators import action
from rest_framework.parsers import MultiPartParser, FormParser, JSONParser
from django.db import DatabaseError
from django.conf import settings
from django.core.exceptions import ValidationError
from django.core.validators import validate_email
from django.db.models import Count, Q
from django.utils import timezone
from django.http import FileResponse, Http404, HttpResponse
from django.shortcuts import get_object_or_404
from django.views.decorators.csrf import csrf_exempt
from django.views.decorators.http import require_http_methods
from apps.core.pagination import StandardResultsSetPagination
from . import outreach
from .models import Enquiry, OutreachLead, OutreachSettings
from .serializers import (
    EnquiryCreateSerializer, EnquiryDetailSerializer, OutreachLeadDetailSerializer, OutreachLeadSerializer,
    OutreachSettingsSerializer,
)
from .services import _send_email_via_https, trigger_enquiry_notifications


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


def _csv_safe(column, value):
    """Prefix values Excel would run as formulas (CSV injection); phone numbers may start with +."""
    text = '' if value is None else str(value)
    if text and text[0] in '=+-@\t\r' and not (column == 'phone' and text[0] == '+'):
        return "'" + text
    return text


class OwnerOutreachViewSet(viewsets.ModelViewSet):
    """Owner view of first-contact outreach: import leads, run the email sequence, track replies."""
    queryset = OutreachLead.objects.all()
    serializer_class = OutreachLeadSerializer
    permission_classes = [permissions.IsAuthenticated, permissions.IsAdminUser]
    pagination_class = StandardResultsSetPagination
    http_method_names = ['get', 'patch', 'post', 'delete']
    ORDERING = {
        'reviews': ('-review_count', 'id'), 'name': ('name', 'id'), 'recent': ('-last_sent_at', 'id'),
        'followup': ('next_followup', 'id'), 'updated': ('-updated_at', 'id'),
    }

    def get_serializer_class(self):
        return OutreachLeadDetailSerializer if self.action == 'retrieve' else OutreachLeadSerializer

    def filter_leads(self, qs):
        params = self.request.query_params
        if params.get('status'):
            qs = qs.filter(status__in=params['status'].split(','))
        if params.get('segment'):
            qs = qs.filter(segment=params['segment'])
        if params.get('due') == '1':
            qs = qs.filter(next_followup__lte=timezone.localdate()).exclude(
                status__in=('won', 'not_interested', 'unsubscribed'))
        q = (params.get('search') or '').strip()
        if q:
            qs = qs.filter(Q(name__icontains=q) | Q(email__icontains=q) | Q(phone__icontains=q) |
                           Q(address__icontains=q) | Q(notes__icontains=q))
        return qs.order_by(*self.ORDERING.get(params.get('ordering', ''), self.ORDERING['reviews']))

    def get_queryset(self):
        qs = super().get_queryset()
        if self.action == 'retrieve':
            return qs.prefetch_related('emails')
        return self.filter_leads(qs) if self.action in ('list', 'export') else qs

    def create(self, request, *args, **kwargs):
        return Response({'detail': 'Add leads with the CSV import.'}, status=status.HTTP_405_METHOD_NOT_ALLOWED)

    @action(detail=False, methods=['get'])
    def stats(self, request):
        cfg = OutreachSettings.get_solo()
        counts = dict(OutreachLead.objects.values_list('status').annotate(n=Count('id')).order_by())
        contacted = sum(counts.get(k, 0) for k in ('sent', 'replied', 'interested', 'quoted', 'won', 'not_interested', 'unsubscribed'))
        responded = sum(counts.get(k, 0) for k in ('replied', 'interested', 'quoted', 'won', 'not_interested'))
        return Response({
            'total': sum(counts.values()),
            'by_status': counts,
            'sent_today': outreach.sent_today(),
            'remaining_today': outreach.remaining_today(cfg),
            'daily_limit': cfg.daily_limit,
            'enabled': cfg.enabled,
            'followups_due': outreach.due_followups(cfg).count(),
            'calls_due': OutreachLead.objects.filter(next_followup__lte=timezone.localdate()).exclude(
                status__in=('won', 'not_interested', 'unsubscribed')).count(),
            'reply_rate': round(100 * responded / contacted, 1) if contacted else 0,
        })

    @action(detail=False, methods=['get', 'patch'], url_path='settings')
    def outreach_settings(self, request):
        cfg = OutreachSettings.get_solo()
        if request.method == 'PATCH':
            serializer = OutreachSettingsSerializer(cfg, data=request.data, partial=True)
            serializer.is_valid(raise_exception=True)
            serializer.save()
            return Response(serializer.data)
        return Response(OutreachSettingsSerializer(cfg).data)

    @action(detail=False, methods=['post'])
    def preview(self, request):
        """Render a draft (unsaved) template for the biggest lead, so the owner sees exactly what goes out."""
        step = 2 if str(request.data.get('step')) == '2' else 1
        serializer = OutreachSettingsSerializer(OutreachSettings.get_solo(), data=request.data, partial=True)
        serializer.is_valid(raise_exception=True)
        draft = OutreachSettings.get_solo()  # in-memory copy; never saved here
        for field, value in serializer.validated_data.items():
            setattr(draft, field, value)
        lead = OutreachLead.objects.order_by('-review_count').first()
        name = lead.name if lead else 'Sample School'
        subject, text, _ = outreach.build_email(name, step, f'{outreach.SITE}/api/v1/outreach/unsubscribe/<token>/', draft)
        return Response({'to': lead.email if lead else '', 'subject': subject, 'text': text})

    @action(detail=False, methods=['post'], url_path='test-send')
    def test_send(self, request):
        step = 2 if str(request.data.get('step')) == '2' else 1
        to = (request.data.get('to') or getattr(settings, 'OWNER_NOTIFICATION_EMAIL', '') or request.user.email or '').strip()
        try:
            validate_email(to)
        except ValidationError:
            return Response({'detail': 'Enter a valid email address for the test.'}, status=status.HTTP_400_BAD_REQUEST)
        lead = OutreachLead.objects.order_by('-review_count').first()
        url = f'{outreach.SITE}/api/v1/outreach/unsubscribe/00000000-0000-0000-0000-000000000000/'
        subject, text, html_body = outreach.build_email(lead.name if lead else 'Sample School', step, url)
        try:
            ok = _send_email_via_https(to, f'[TEST] {subject}', text, html_body,
                                       headers={'List-Unsubscribe': f'<{url}>', 'List-Unsubscribe-Post': 'List-Unsubscribe=One-Click'})
        except Exception:
            logger.exception('Outreach test email crashed')
            ok = False
        if not ok:
            return Response({'detail': 'The email provider refused the test. Check Settings > Email.'}, status=status.HTTP_502_BAD_GATEWAY)
        return Response({'sent_to': to})

    @action(detail=False, methods=['post'])
    def bulk(self, request):
        ids = request.data.get('ids')
        if not isinstance(ids, list) or not ids or not all(isinstance(i, int) for i in ids) or len(ids) > 500:
            return Response({'detail': 'Send 1 to 500 lead ids.'}, status=status.HTTP_400_BAD_REQUEST)
        qs = OutreachLead.objects.filter(pk__in=ids).exclude(status='sending')
        op = request.data.get('action')
        if op == 'delete':
            return Response({'deleted': qs.delete()[0]})
        if op == 'status':
            new_status = request.data.get('status')
            allowed = {k for k, _ in OutreachLead.STATUS_CHOICES} - {'sending'}
            if new_status not in allowed:
                return Response({'detail': 'Unknown status.'}, status=status.HTTP_400_BAD_REQUEST)
            extra = {'emails_sent': 0, 'last_error': ''} if new_status == 'new' else {}  # "new" re-queues the intro
            return Response({'updated': qs.update(status=new_status, updated_at=timezone.now(), **extra)})
        return Response({'detail': 'action must be "status" or "delete".'}, status=status.HTTP_400_BAD_REQUEST)

    @action(detail=False, methods=['get'])
    def export(self, request):
        response = HttpResponse(content_type='text/csv; charset=utf-8')
        response['Content-Disposition'] = 'attachment; filename="outreach.csv"'
        response.write('\ufeff')  # Excel opens UTF-8 correctly with a BOM
        writer = csv.writer(response)
        cols = ['name', 'email', 'phone', 'status', 'emails_sent', 'last_sent_at', 'next_followup',
                'review_count', 'rating', 'address', 'website', 'notes']
        writer.writerow(cols)
        for lead in self.get_queryset().iterator():
            writer.writerow([_csv_safe(c, getattr(lead, c)) for c in cols])
        return response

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
        raw = request.data.get('count')
        try:
            count = None if raw in (None, '') else int(raw)
        except (TypeError, ValueError):
            return Response({'detail': 'count must be a number.'}, status=status.HTTP_400_BAD_REQUEST)
        try:
            queued = outreach.start_batch(count)
        except outreach.BatchError as exc:
            return Response({'detail': str(exc)}, status=status.HTTP_409_CONFLICT)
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
