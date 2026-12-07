import logging
import os
import re
from rest_framework import serializers
from .models import Enquiry, OutreachEmail, OutreachLead, OutreachSettings
from .validators import looks_fake_mobile, normalize_indian_mobile
from apps.catalog.serializers import ProductListSerializer

logger = logging.getLogger(__name__)

ALLOWED_ATTACHMENT_EXTENSIONS = {
    '.pdf', '.doc', '.docx', '.xls', '.xlsx', '.csv', '.txt', '.rtf',
    '.jpg', '.jpeg', '.png', '.webp', '.zip', '.rar', '.ai', '.eps', '.cdr', '.psd'
}

DANGEROUS_ATTACHMENT_EXTENSIONS = {
    '.exe', '.bat', '.cmd', '.sh', '.php', '.phtml', '.pl', '.cgi',
    '.js', '.mjs', '.ts', '.html', '.htm', '.svg', '.xhtml', '.py',
    '.vbs', '.scr', '.jar', '.war', '.apk', '.bin', '.msi', '.dll'
}

MAX_ATTACHMENT_SIZE = 10 * 1024 * 1024  # 10 MB


class EnquiryCreateSerializer(serializers.ModelSerializer):
    attachment = serializers.FileField(required=False, allow_null=True)
    attachment_url = serializers.CharField(required=False, allow_blank=True, default='')

    class Meta:
        model = Enquiry
        fields = [
            'id', 'full_name', 'company_name', 'email', 'phone',
            'product', 'product_name_text', 'requested_quantity',
            'message', 'attachment', 'attachment_url', 'source_page',
            'lead_source', 'landing_page', 'referrer',
        ]
        read_only_fields = ['id']
        extra_kwargs = {'email': {'required': False, 'allow_blank': True}}

    def _clip(self, value, limit):
        # Tracking values come from the browser: keep them short, single-line text.
        return re.sub(r'[\x00-\x1f<>]', '', str(value or '')).strip()[:limit]

    def validate_lead_source(self, value):
        return self._clip(value, 120)

    def validate_landing_page(self, value):
        return self._clip(value, 255)

    def validate_referrer(self, value):
        return self._clip(value, 255)

    def validate_phone(self, value):
        cleaned = value.strip()
        digits = normalize_indian_mobile(cleaned)
        # 7 to 15 digits covers Indian mobiles, landlines with STD code and E.164 international numbers.
        if not 7 <= len(digits) <= 15:
            raise serializers.ValidationError("Please provide a valid contact number.")
        if looks_fake_mobile(digits):
            raise serializers.ValidationError("Please enter your real mobile number so we can send prices.")
        return cleaned

    def validate_email(self, value):
        cleaned = (value or '').strip().lower()
        if not cleaned:
            return ''
        if not re.match(r'^[^@]+@[^@]+\.[^@]+$', cleaned):
            raise serializers.ValidationError("Please provide a valid email address.")
        return cleaned

    def validate_attachment(self, file_obj):
        if not file_obj:
            return None

        # 1. Size Validation
        if file_obj.size > MAX_ATTACHMENT_SIZE:
            raise serializers.ValidationError("Attachment exceeds maximum allowed size of 10MB.")

        # 2. Extension Validation
        filename = getattr(file_obj, 'name', '') or ''
        _, ext = os.path.splitext(filename.lower())
        if not ext or ext in DANGEROUS_ATTACHMENT_EXTENSIONS or ext not in ALLOWED_ATTACHMENT_EXTENSIONS:
            raise serializers.ValidationError(
                f"File format '{ext}' is not permitted. Supported formats: PDF, Word, Excel, JPG, PNG, WEBP, ZIP, and Vector artwork files."
            )

        # 3. Path Traversal & Name Sanitization Check
        if '..' in filename or '/' in filename or '\\' in filename:
            raise serializers.ValidationError("Invalid file name detected.")

        # 4. Content Inspection: Reject embedded scripts / PHP tags
        try:
            head = file_obj.read(512)
            file_obj.seek(0)
        except OSError:
            logger.exception('Upload content inspection failed')
            raise serializers.ValidationError("The uploaded file could not be read.")
        if any(marker in head.lower() for marker in [b'<?php', b'<script', b'<%', b'<html']):
            raise serializers.ValidationError("Unsafe content detected inside uploaded file.")

        return file_obj


class EnquiryDetailSerializer(serializers.ModelSerializer):
    product_details = ProductListSerializer(source='product', read_only=True)

    class Meta:
        model = Enquiry
        fields = [
            'id', 'full_name', 'company_name', 'email', 'phone',
            'product', 'product_name_text', 'product_details',
            'requested_quantity', 'message', 'attachment', 'attachment_url',
            'source_page', 'lead_source', 'landing_page', 'referrer',
            'status', 'admin_notes', 'created_at', 'updated_at'
        ]


class OutreachEmailSerializer(serializers.ModelSerializer):
    class Meta:
        model = OutreachEmail
        fields = ['id', 'step', 'subject', 'ok', 'error', 'sent_at']


class OutreachLeadSerializer(serializers.ModelSerializer):
    class Meta:
        model = OutreachLead
        fields = [
            'id', 'name', 'segment', 'email', 'phone', 'website', 'address', 'rating', 'review_count',
            'maps_url', 'status', 'emails_sent', 'last_sent_at', 'last_error', 'next_followup', 'notes',
            'created_at', 'updated_at',
        ]
        # Only the owner's follow-up fields are editable; contact data comes from the import.
        read_only_fields = [f for f in fields if f not in ('status', 'next_followup', 'notes')]

    def validate_status(self, value):
        if value == 'sending':
            raise serializers.ValidationError('"Sending" is set by the system only.')
        return value

    def update(self, instance, validated_data):
        if validated_data.get('status') == 'new' and instance.status != 'new':
            instance.emails_sent = 0  # moving back to "Not contacted" re-queues the intro email
            instance.last_error = ''
        return super().update(instance, validated_data)


class OutreachLeadDetailSerializer(OutreachLeadSerializer):
    emails = OutreachEmailSerializer(many=True, read_only=True)

    class Meta(OutreachLeadSerializer.Meta):
        fields = OutreachLeadSerializer.Meta.fields + ['emails']


class OutreachSettingsSerializer(serializers.ModelSerializer):
    class Meta:
        model = OutreachSettings
        fields = ['enabled', 'daily_limit', 'followup_days', 'send_followup',
                  'subject_1', 'body_1', 'subject_2', 'body_2', 'updated_at']
        read_only_fields = ['updated_at']

    def validate_daily_limit(self, value):
        if not 1 <= value <= 50:
            raise serializers.ValidationError('Keep it between 1 and 50 a day so the mailbox is not flagged as spam.')
        return value

    def validate_followup_days(self, value):
        if not 2 <= value <= 30:
            raise serializers.ValidationError('Use 2 to 30 days.')
        return value

    def validate(self, attrs):
        from .outreach import render
        for field in ('subject_1', 'body_1', 'subject_2', 'body_2'):
            if field in attrs:
                if not attrs[field].strip():
                    raise serializers.ValidationError({field: 'Cannot be empty.'})
                try:
                    render(attrs[field], 'Test School')
                except ValueError as exc:
                    raise serializers.ValidationError({field: str(exc)})
        return attrs
