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

from .models import OutreachEmail, OutreachLead, OutreachSettings
from .services import _send_email_via_https

logger = logging.getLogger(__name__)

MAX_BATCH = 50
SEND_GAP_SECONDS = 4  # pace sends so the mailbox does not look like a blast
SITE = 'https://theprintplanet.co.in'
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


class _Placeholders(dict):
    def __missing__(self, key):
        raise KeyError(key)


def render(template, lead_name):
    """Fill {name} in an owner-written template. Raises ValueError on any other placeholder or bad braces."""
    try:
        return template.format_map(_Placeholders(name=lead_name))
    except (KeyError, IndexError, ValueError) as exc:
        raise ValueError('Only the {name} placeholder is allowed. Use {{ and }} for literal braces.') from exc


def build_email(lead_name, step, unsubscribe_url, settings_row=None):
    """Return (subject, text, html) for step 1 (intro) or 2 (follow-up). The unsubscribe footer is always added."""
    cfg = settings_row or OutreachSettings.get_solo()
    subject = render(cfg.subject_1 if step == 1 else cfg.subject_2, lead_name)
    body = render(cfg.body_1 if step == 1 else cfg.body_2, lead_name).strip()
    footer = f'Not the right contact, or prefer no emails from us? Unsubscribe: {unsubscribe_url}'
    text = f'{body}\n\n{footer}'
    paragraphs = ''.join(
        f'<p style="margin:0 0 14px">{html.escape(p).replace(chr(10), "<br>")}</p>' for p in body.split('\n\n')
    )
    html_body = (
        '<div style="font-family:Arial,sans-serif;font-size:15px;line-height:1.5;color:#222;max-width:600px">'
        f'{paragraphs}<p style="margin:24px 0 0;font-size:12px;color:#777">Not the right contact, or prefer no '
        f'emails from us? <a href="{html.escape(unsubscribe_url)}">Unsubscribe</a></p></div>'
    )
    return subject, text, html_body


def unsubscribe_url(lead):
    return f'{SITE}/api/v1/outreach/unsubscribe/{lead.unsubscribe_token}/'


def sent_today():
    start = timezone.localtime().replace(hour=0, minute=0, second=0, microsecond=0)
    return OutreachEmail.objects.filter(ok=True, sent_at__gte=start).count()


def remaining_today(cfg=None):
    cfg = cfg or OutreachSettings.get_solo()
    return max(0, min(cfg.daily_limit, MAX_BATCH) - sent_today())


def due_followups(cfg=None):
    cfg = cfg or OutreachSettings.get_solo()
    if not cfg.send_followup:
        return OutreachLead.objects.none()
    cutoff = timezone.now() - datetime.timedelta(days=cfg.followup_days)
    return OutreachLead.objects.filter(status='sent', emails_sent=1, last_sent_at__lte=cutoff).order_by('last_sent_at')


def plan(count, segment='school', cfg=None):
    """Today's sends: follow-ups that are due first (they reply most), then the biggest new leads."""
    cfg = cfg or OutreachSettings.get_solo()
    release_stale_claims()
    items = [(lead.pk, 2) for lead in due_followups(cfg).filter(segment=segment)[:count]]
    if len(items) < count:
        new = OutreachLead.objects.filter(status='new', segment=segment).order_by('-review_count', 'id')
        items += [(lead.pk, 1) for lead in new[:count - len(items)]]
    return items


_batch_lock = threading.Lock()  # one paced batch at a time per process


STALE_SENDING = datetime.timedelta(minutes=15)


def release_stale_claims():
    """Put back leads left in 'sending' by a crashed worker or restart, so they are not stuck forever."""
    cutoff = timezone.now() - STALE_SENDING
    stale = OutreachLead.objects.filter(status='sending', updated_at__lt=cutoff)
    stale.filter(emails_sent=0).update(status='new')
    stale.filter(emails_sent__gte=1).update(status='sent')


def _send_one(lead_id, step, cfg):
    lead = OutreachLead.objects.filter(pk=lead_id).first()
    if lead is None:  # deleted by the owner a moment ago
        return
    url = unsubscribe_url(lead)
    # Build first: a bad template must fail before the lead is claimed, never leave it stuck in 'sending'.
    subject, text, html_body = build_email(lead.name, step, url, cfg)
    # Claim the lead atomically so a second click, batch or cron run can never send the same step twice.
    expected = {'status': 'new', 'emails_sent': 0} if step == 1 else {'status': 'sent', 'emails_sent': 1}
    if not OutreachLead.objects.filter(pk=lead_id, **expected).update(status='sending', updated_at=timezone.now()):
        return  # already taken, unsubscribed, replied or edited by the owner while the batch ran
    ok, error, finished = False, '', False
    try:
        # RFC 8058 one-click unsubscribe: Gmail and Yahoo show an "Unsubscribe" button instead of "Report spam".
        headers = {'List-Unsubscribe': f'<{url}>', 'List-Unsubscribe-Post': 'List-Unsubscribe=One-Click'}
        try:
            ok = _send_email_via_https(lead.email, subject, text, html_body, headers=headers)
        except Exception as exc:  # one bad address must not stop the batch
            logger.exception('Outreach send crashed for lead %s', lead.pk)
            error = str(exc)[:255]
        else:
            error = '' if ok else 'Email provider rejected the send; see server logs.'
        OutreachEmail.objects.create(lead=lead, step=step, subject=subject[:255], ok=ok, error=error)
        now = timezone.now()
        today = timezone.localdate()
        if ok:
            # After the intro, wait for the follow-up; after the last email, remind the owner to call or WhatsApp.
            wait = cfg.followup_days if (step == 1 and cfg.send_followup) else 3
            changes = {'status': 'sent', 'emails_sent': step, 'last_sent_at': now,
                       'next_followup': today + datetime.timedelta(days=wait), 'last_error': ''}
        elif step == 1:
            changes = {'status': 'failed', 'last_error': error}
        else:
            # A failed follow-up is not retried: count the step as done and ask the owner to call instead.
            changes = {'status': 'sent', 'emails_sent': 2, 'last_error': error,
                       'next_followup': today}
        OutreachLead.objects.filter(pk=lead.pk, status='sending').update(updated_at=now, **changes)
        finished = True
    finally:
        if not finished:  # unexpected error after the claim: release it so the lead is not stranded
            OutreachLead.objects.filter(pk=lead.pk, status='sending').update(
                status=expected['status'], updated_at=timezone.now())


def send_batch(items):
    """Send each (lead_id, step) in order, pacing the sends. Runs in the cron or in a worker thread."""
    cfg = OutreachSettings.get_solo()
    try:
        for i, (lead_id, step) in enumerate(items):
            if i:
                time.sleep(SEND_GAP_SECONDS)
            if not OutreachSettings.objects.filter(pk=cfg.pk, enabled=True).exists():
                logger.info('Outreach paused by the owner mid-batch; stopping.')
                break
            try:
                _send_one(lead_id, step, cfg)
            except Exception:
                logger.exception('Outreach batch step failed for lead %s', lead_id)
    finally:
        connections.close_all()


def _run_locked(items):
    try:
        send_batch(items)
    finally:
        _batch_lock.release()


class BatchError(Exception):
    pass


def start_batch(count=None, segment='school'):
    """Queue today's remaining sends in the background. Returns the number queued; raises BatchError with a reason."""
    cfg = OutreachSettings.get_solo()
    if not cfg.enabled:
        raise BatchError('Outreach is paused. Turn sending on first.')
    allowed = remaining_today(cfg)
    if allowed <= 0:
        raise BatchError(f'Daily limit of {cfg.daily_limit} emails already reached. More go out tomorrow.')
    count = allowed if count is None else max(1, min(int(count), allowed))
    if not _batch_lock.acquire(blocking=False):
        raise BatchError('A batch is already sending. Wait for it to finish.')
    items = plan(count, segment, cfg)
    if not items:
        _batch_lock.release()
        return 0
    threading.Thread(target=_run_locked, args=(items,), daemon=True).start()
    return len(items)
