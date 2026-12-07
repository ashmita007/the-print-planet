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
    created_at = models.DateTimeField(auto_now_add=True)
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
    last_sent_at = models.DateTimeField(null=True, blank=True)
    last_error = models.CharField(max_length=255, blank=True, default='')
    next_followup = models.DateField(null=True, blank=True)
    notes = models.TextField(blank=True, default='')
    unsubscribe_token = models.UUIDField(default=uuid.uuid4, unique=True, editable=False)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ['-review_count', 'name']

    def __str__(self):
        return f"{self.name} <{self.email}>"
