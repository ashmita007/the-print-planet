from django.core.management.base import BaseCommand

from apps.enquiries import outreach
from apps.enquiries.models import OutreachEmail, OutreachLead, OutreachSettings


class Command(BaseCommand):
    help = "Send today's outreach emails (due follow-ups first, then new leads) up to the daily limit. Run from cron."

    def add_arguments(self, parser):
        parser.add_argument('--segment', default='school')

    def handle(self, *args, segment, **options):
        cfg = OutreachSettings.get_solo()
        if not cfg.enabled:
            self.stdout.write('outreach: paused in settings, nothing sent')
            return
        items = outreach.plan(outreach.remaining_today(cfg), segment, cfg)
        before = OutreachEmail.objects.filter(ok=True).count()
        outreach.send_batch(items)
        sent = OutreachEmail.objects.filter(ok=True).count() - before
        left = OutreachLead.objects.filter(status='new', segment=segment).count()
        self.stdout.write(f'outreach: {sent}/{len(items)} sent, {left} new {segment} leads left')
