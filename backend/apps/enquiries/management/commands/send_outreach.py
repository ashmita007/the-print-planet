from django.core.management.base import BaseCommand

from apps.enquiries import outreach
from apps.enquiries.models import OutreachLead


class Command(BaseCommand):
    help = 'Email the biggest not-yet-contacted outreach leads (run daily from cron). Sends in the foreground.'

    def add_arguments(self, parser):
        parser.add_argument('--count', type=int, default=outreach.MAX_BATCH)
        parser.add_argument('--segment', default='school')

    def handle(self, *args, count, segment, **options):
        count = max(1, min(count, outreach.MAX_BATCH))
        leads = list(OutreachLead.objects.filter(status='new', segment=segment).order_by('-review_count', 'id')[:count])
        outreach.send_batch(leads, f'{outreach.SITE}/api/v1/outreach/unsubscribe/')
        sent = OutreachLead.objects.filter(pk__in=[lead.pk for lead in leads], status='sent').count()
        left = OutreachLead.objects.filter(status='new', segment=segment).count()
        self.stdout.write(f'outreach: {sent}/{len(leads)} sent, {left} {segment} leads left')
