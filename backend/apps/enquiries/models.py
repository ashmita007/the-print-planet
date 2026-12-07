import uuid

from django.db import models
from django.contrib.auth.models import User


class Enquiry(models.Model):
    STATUS_CHOICES = [
        ('new', 'New'),
        ('in_progress', 'In Progress'),
        ('quoted', 'Quoted'),
        ('closed', 'Closed'),
        ('spam', 'Spam'),
    ]

    user = models.ForeignKey(
        User,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name='enquiries'
    )
    full_name = models.CharField(max_length=255)
    company_name = models.CharField(max_length=255, blank=True, default='')
    # Optional: the quick callback popup collects only a name and mobile number.
    email = models.EmailField(blank=True, default='')
    phone = models.CharField(max_length=50)
    product = models.ForeignKey(
        'catalog.Product',
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name='enquiries'
    )
    product_name_text = models.CharField(max_length=255, blank=True, default='')
    requested_quantity = models.PositiveIntegerField(blank=True, null=True)
    message = models.TextField()
    attachment = models.FileField(upload_to='enquiries/%Y/%m/', blank=True, null=True)
    attachment_url = models.CharField(max_length=1000, blank=True, default='')
    source_page = models.CharField(max_length=255, blank=True, default='')
    # Where the buyer came from on their first visit (UTM tags, or the referring site).
    lead_source = models.CharField(max_length=120, blank=True, default='', db_index=True)
    landing_page = models.CharField(max_length=255, blank=True, default='')
    referrer = models.CharField(max_length=255, blank=True, default='')
    status = models.CharField(max_length=50, default='new', choices=STATUS_CHOICES, db_index=True)
    admin_notes = models.TextField(blank=True, default='')
    created_at = models.DateTimeField(auto_now_add=True, db_index=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ['-created_at']
        verbose_name_plural = 'Enquiries'

    def __str__(self):
        return f"Enquiry #{self.id} from {self.full_name} ({self.company_name or 'Individual'})"


class OutreachLead(models.Model):
    """A business we contact first (e.g. a school found on Google Maps), tracked until it buys or opts out."""

    STATUS_CHOICES = [
        ('new', 'Not contacted'),
        ('sending', 'Sending'),
        ('sent', 'Email sent'),
        ('failed', 'Send failed'),
        ('replied', 'Replied'),
        ('interested', 'Interested'),
        ('quoted', 'Quoted'),
        ('won', 'Won'),
        ('not_interested', 'Not interested'),
        ('unsubscribed', 'Unsubscribed'),
    ]

    name = models.CharField(max_length=255)
    segment = models.CharField(max_length=50, default='school', db_index=True)
    email = models.EmailField(unique=True)
    phone = models.CharField(max_length=50, blank=True, default='')
    website = models.CharField(max_length=500, blank=True, default='')
    address = models.CharField(max_length=500, blank=True, default='')
    rating = models.DecimalField(max_digits=2, decimal_places=1, null=True, blank=True)
    review_count = models.PositiveIntegerField(default=0, db_index=True)
    maps_url = models.CharField(max_length=1000, blank=True, default='')
    status = models.CharField(max_length=20, choices=STATUS_CHOICES, default='new', db_index=True)
    emails_sent = models.PositiveSmallIntegerField(default=0)
    last_sent_at = models.DateTimeField(null=True, blank=True, db_index=True)
    last_error = models.CharField(max_length=255, blank=True, default='')
    next_followup = models.DateField(null=True, blank=True, db_index=True)
    notes = models.TextField(blank=True, default='')
    unsubscribe_token = models.UUIDField(default=uuid.uuid4, unique=True, editable=False)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ['-review_count', 'name']

    def __str__(self):
        return f"{self.name} <{self.email}>"


DEFAULT_SUBJECT_1 = 'ID cards for {name} next year'
DEFAULT_BODY_1 = """Hello {name} team,

Do you already have a supplier for student and staff ID cards for the 2027-28 academic year?

We are The Print Planet, an ID card supplier in Bengaluru. We print PVC ID cards, lanyards in school colours, card holders and visitor passes, and deliver to the school.

If it is useful, I can send a sample card and a price for your student count. Who is the right person to talk to about this?

Regards,
The Print Planet team
+91 97418 08034 (WhatsApp)
theprintplanet.co.in"""
DEFAULT_SUBJECT_2 = 'Re: ID cards for {name} next year'
DEFAULT_BODY_2 = """Hello again,

Just checking that my note about ID cards for 2027-28 reached the right person. If you share your approximate student count, I will reply with a price and send a sample card.

If you already have a supplier, a one-line reply is fine and I will not follow up again.

Regards,
The Print Planet team
+91 97418 08034 (WhatsApp)"""


class OutreachSettings(models.Model):
    """Single row: the email sequence and sending limits the owner edits in /owner/outreach."""

    enabled = models.BooleanField(default=True, help_text='Off pauses all outreach sending, including the daily cron.')
    daily_limit = models.PositiveSmallIntegerField(default=50)
    followup_days = models.PositiveSmallIntegerField(default=4)
    send_followup = models.BooleanField(default=True)
    subject_1 = models.CharField(max_length=200, default=DEFAULT_SUBJECT_1)
    body_1 = models.TextField(default=DEFAULT_BODY_1)
    subject_2 = models.CharField(max_length=200, default=DEFAULT_SUBJECT_2)
    body_2 = models.TextField(default=DEFAULT_BODY_2)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        verbose_name_plural = 'Outreach settings'

    def __str__(self):
        return 'Outreach settings'

    @classmethod
    def get_solo(cls):
        obj, _ = cls.objects.get_or_create(pk=1)
        return obj


class OutreachEmail(models.Model):
    """One send attempt to an outreach lead, so the owner sees the history and today's count."""

    lead = models.ForeignKey(OutreachLead, on_delete=models.CASCADE, related_name='emails')
    step = models.PositiveSmallIntegerField()
    subject = models.CharField(max_length=255)
    ok = models.BooleanField()
    error = models.CharField(max_length=255, blank=True, default='')
    sent_at = models.DateTimeField(auto_now_add=True, db_index=True)

    class Meta:
        ordering = ['-sent_at']
