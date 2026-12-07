from django.core.management.base import BaseCommand
from django.db.models import Count

from apps.enquiries import outreach
from apps.enquiries.models import OutreachLead, OutreachSettings


class Command(BaseCommand):
    help = 'Print outreach counts by status, today\'s sends and the leads that replied (for agents and cron logs).'

    def handle(self, *args, **options):
        cfg = OutreachSettings.get_solo()
        counts = dict(OutreachLead.objects.values_list('status').annotate(n=Count('id')).order_by())
        self.stdout.write(f"enabled={cfg.enabled} daily_limit={cfg.daily_limit} sent_today={outreach.sent_today()} "
                          f"remaining_today={outreach.remaining_today(cfg)} followups_due={outreach.due_followups(cfg).count()}")
        self.stdout.write('by_status ' + ' '.join(f'{k}={v}' for k, v in sorted(counts.items())))
        for lead in OutreachLead.objects.filter(status__in=('replied', 'interested', 'quoted')).order_by('-updated_at')[:20]:
            self.stdout.write(f'{lead.status}\t{lead.name}\t{lead.email}\t{lead.phone}\t{lead.notes[:60]}')
