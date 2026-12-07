"""First-contact email outreach: import businesses from a Google Maps CSV and send a paced intro email."""
import csv
import datetime
import html
import io
import logging
import re
import threading
import time
from decimal import Decimal, InvalidOperation

from django.core.exceptions import ValidationError
from django.core.validators import validate_email
from django.db import IntegrityError, connections
from django.utils import timezone

from .models import OutreachLead
from .services import _send_email_via_https

logger = logging.getLogger(__name__)

MAX_BATCH = 50
SEND_GAP_SECONDS = 4  # pace sends so the mailbox does not look like a blast
SITE = 'https://theprintplanet.co.in'
WHATSAPP = '+91 97418 08034'
# Website scrapers sometimes catch image names like logo@2x.png as emails.
_FAKE_EMAIL = re.compile(r'\.(png|jpe?g|gif|webp|svg)$|example\.|domain\.com|sentry', re.I)


def clean_email(raw):
    """First usable email from a scraper field ("a@x.in, b@x.in"), lower-cased, or ''."""
    for part in re.split(r'[,;\s]+', raw or ''):
        email = part.strip().lower()
        if not email or _FAKE_EMAIL.search(email):
            continue
        try:
            validate_email(email)
        except ValidationError:
            continue
        return email
    return ''


def import_csv(file_obj, segment='school'):
    """Create leads from a google-maps-scraper CSV. Returns counts; existing emails are left untouched."""
    text = io.TextIOWrapper(file_obj, encoding='utf-8-sig', errors='replace')
    created = skipped = 0
    for row in csv.DictReader(text):
        email = clean_email(row.get('emails', ''))
        name = (row.get('title') or '').strip()
        if not email or not name:
            skipped += 1
            continue
        try:
            rating = Decimal(row.get('review_rating') or '0')
        except InvalidOperation:
            rating = None
        if rating is not None and not (rating.is_finite() and 0 < rating <= 5):
            rating = None
        try:
            reviews = int(float(row.get('review_count') or 0))
        except (ValueError, OverflowError):
            reviews = 0
        try:
            _, was_created = OutreachLead.objects.get_or_create(email=email, defaults={
                'name': name[:255],
                'segment': segment,
                'phone': (row.get('phone') or '')[:50],
                'website': (row.get('website') or '')[:500],
                'address': (row.get('address') or '')[:500],
                'rating': rating,
                'review_count': max(reviews, 0),
                'maps_url': (row.get('link') or '')[:1000],
            })
        except IntegrityError:
            was_created = False
        created += was_created
        skipped += not was_created
    return {'created': created, 'skipped': skipped}


def build_school_email(lead, unsubscribe_url):
    subject = f'Student ID cards for {lead.name} - 2027-28 early booking'
    link = f'{SITE}/?utm_source=school_outreach&utm_medium=email&utm_campaign=schools_2027'
    paragraphs = [
        f'Dear {lead.name} team,',
        'I am writing from The Print Planet, a Bengaluru supplier of student and staff ID cards. '
        'Most schools fix their ID card supplier before the new academic year, so we are taking '
        'early bookings for 2027-28 now.',
        'What we supply:\n'
        '- Printed PVC student and staff ID cards, one or both sides\n'
        '- Printed lanyards in your school colours, card holders and badge reels\n'
        '- Visitor passes and event passes for Annual Day and Sports Day',
        'If it helps, we can send free samples to the school and a price for your student count. '
        f'Just reply to this email or WhatsApp us on {WHATSAPP}.',
        f'Catalogue: {link}',
        f'Regards,\nThe Print Planet, Bengaluru\n{SITE} | {WHATSAPP}',
    ]
    footer = f'Not the right contact, or prefer no emails from us? Unsubscribe: {unsubscribe_url}'
    text = '\n\n'.join(paragraphs + [footer])
    body = ''.join(
        f'<p style="margin:0 0 14px">{html.escape(p).replace(chr(10), "<br>")}</p>' for p in paragraphs
    )
    html_body = (
        '<div style="font-family:Arial,sans-serif;font-size:15px;line-height:1.5;color:#222;max-width:600px">'
        f'{body}<p style="margin:24px 0 0;font-size:12px;color:#777">Not the right contact, or prefer no emails '
        f'from us? <a href="{html.escape(unsubscribe_url)}">Unsubscribe</a></p></div>'
    )
    return subject, text, html_body


_batch_lock = threading.Lock()  # one paced batch at a time per process


def _send_one(lead_id, unsubscribe_base):
    # Claim the lead atomically so a second click (or batch) can never email it twice.
    if not OutreachLead.objects.filter(pk=lead_id, status='new').update(status='sending'):
        return  # already taken, unsubscribed or edited by the owner while the batch ran
    lead = OutreachLead.objects.filter(pk=lead_id).first()
    if lead is None:  # deleted by the owner a moment ago
        return
    unsubscribe_url = f'{unsubscribe_base}{lead.unsubscribe_token}/'
    subject, text, html_body = build_school_email(lead, unsubscribe_url)
    # RFC 8058 one-click unsubscribe: Gmail and Yahoo show an "Unsubscribe" button instead of "Report spam".
    headers = {'List-Unsubscribe': f'<{unsubscribe_url}>', 'List-Unsubscribe-Post': 'List-Unsubscribe=One-Click'}
    try:
        ok = _send_email_via_https(lead.email, subject, text, html_body, headers=headers)
    except Exception as exc:  # one bad address must not stop the batch
        logger.exception('Outreach send crashed for lead %s', lead.pk)
        ok, error = False, str(exc)[:255]
    else:
        error = '' if ok else 'Email provider rejected the send; see server logs.'
    now = timezone.now()
    OutreachLead.objects.filter(pk=lead.pk, status='sending').update(
        status='sent' if ok else 'failed',
        emails_sent=lead.emails_sent + (1 if ok else 0),
        last_sent_at=now if ok else lead.last_sent_at,
        next_followup=(timezone.localdate() + datetime.timedelta(days=3)) if ok else None,
        last_error=error,
        updated_at=now,
    )


def send_batch(leads, unsubscribe_base):
    """Send the intro email to each lead in order, pacing the sends. Runs inside a worker thread."""
    try:
        for i, lead in enumerate(leads):
            if i:
                time.sleep(SEND_GAP_SECONDS)
            try:
                _send_one(lead.pk, unsubscribe_base)
            except Exception:
                logger.exception('Outreach batch step failed for lead %s', lead.pk)
    finally:
        connections.close_all()


def _run_locked(leads, unsubscribe_base):
    try:
        send_batch(leads, unsubscribe_base)
    finally:
        _batch_lock.release()


def start_batch(count, unsubscribe_base, segment='school'):
    """Pick the biggest not-yet-contacted leads (most Google reviews first) and send in the background.

    Returns the number queued, or None when a batch is already running in this process.
    """
    if not _batch_lock.acquire(blocking=False):
        return None
    count = max(1, min(int(count), MAX_BATCH))
    leads = list(OutreachLead.objects.filter(status='new', segment=segment).order_by('-review_count', 'id')[:count])
    if not leads:
        _batch_lock.release()
        return 0
    threading.Thread(target=_run_locked, args=(leads, unsubscribe_base), daemon=True).start()
    return len(leads)
