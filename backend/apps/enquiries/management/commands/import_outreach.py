from django.core.management.base import BaseCommand, CommandError

from apps.enquiries import outreach


class Command(BaseCommand):
    help = 'Import outreach leads from a google-maps-scraper CSV (rows without a usable email are skipped).'

    def add_arguments(self, parser):
        parser.add_argument('csv_path')
        parser.add_argument('--segment', default='school')

    def handle(self, *args, csv_path, segment, **options):
        try:
            with open(csv_path, 'rb') as f:
                result = outreach.import_csv(f, segment=segment)
        except OSError as exc:
            raise CommandError(f'Cannot read {csv_path}: {exc}') from exc
        self.stdout.write(f"outreach import: {result['created']} new, {result['skipped']} skipped")
