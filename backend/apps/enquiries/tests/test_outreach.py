from unittest import mock

from django.contrib.auth.models import User
from django.core.files.uploadedfile import SimpleUploadedFile
from django.test import TestCase
from rest_framework.test import APIClient

from apps.enquiries import outreach
from apps.enquiries.models import OutreachLead

CSV = (
    "title,category,phone,website,address,review_rating,review_count,link,emails\n"
    "Big School,School,080 1111 2222,https://big.in,Jayanagar,4.5,900,https://maps/1,\"logo@2x.png, office@big.in\"\n"
    "Small School,School,9876543210,,HSR,4.0,20,https://maps/2,info@small.in\n"
    "No Email School,School,9876543211,,HSR,4.0,20,https://maps/3,\n"
    "Dup School,School,9876543212,,HSR,4.0,5,https://maps/4,OFFICE@big.in\n"
)


class OutreachTests(TestCase):
    def setUp(self):
        self.client = APIClient()
        self.client.force_authenticate(User.objects.create_superuser('o', 'o@t.com', 'Password123!'))

    def _import(self):
        upload = SimpleUploadedFile('schools.csv', CSV.encode(), content_type='text/csv')
        return self.client.post('/api/v1/owner/outreach/import/', {'file': upload}, format='multipart')

    def test_import_cleans_and_dedupes_emails(self):
        res = self._import()
        self.assertEqual(res.status_code, 200)
        self.assertEqual(res.json(), {'created': 2, 'skipped': 2})
        self.assertEqual(OutreachLead.objects.get(name='Big School').email, 'office@big.in')

    def test_owner_only(self):
        self.assertEqual(APIClient().get('/api/v1/owner/outreach/').status_code, 401)

    def test_batch_sends_biggest_first_and_marks_sent(self):
        self._import()
        with mock.patch.object(outreach.threading, 'Thread') as thread, \
                mock.patch.object(outreach, '_send_email_via_https', return_value=True) as send:
            res = self.client.post('/api/v1/owner/outreach/send-batch/', {'count': 1}, format='json')
            self.assertEqual(res.json()['queued'], 1)
            # The lock is held until the (mocked) thread finishes, so a second click is refused.
            again = self.client.post('/api/v1/owner/outreach/send-batch/', {'count': 1}, format='json')
            self.assertEqual(again.status_code, 409)
            leads = thread.call_args.kwargs['args'][0]
            outreach._run_locked(*thread.call_args.kwargs['args'])
        self.assertEqual([l.name for l in leads], ['Big School'])
        big = OutreachLead.objects.get(name='Big School')
        self.assertEqual((big.status, big.emails_sent), ('sent', 1))
        self.assertIn(str(big.unsubscribe_token), send.call_args.args[2])
        self.assertIn(str(big.unsubscribe_token), send.call_args.kwargs['headers']['List-Unsubscribe'])
        self.assertEqual(OutreachLead.objects.get(name='Small School').status, 'new')

    def test_failed_send_is_recorded(self):
        self._import()
        lead = OutreachLead.objects.get(name='Small School')
        with mock.patch.object(outreach, '_send_email_via_https', return_value=False):
            outreach.send_batch([lead], 'https://x/u/')
        lead.refresh_from_db()
        self.assertEqual(lead.status, 'failed')
        self.assertTrue(lead.last_error)

    def test_unsubscribe_link_stops_future_sends(self):
        self._import()
        lead = OutreachLead.objects.get(name='Small School')
        url = f'/api/v1/outreach/unsubscribe/{lead.unsubscribe_token}/'
        self.assertEqual(APIClient().get(url).status_code, 200)
        lead.refresh_from_db()
        self.assertEqual(lead.status, 'new')  # a link scanner opening the page must not unsubscribe
        self.assertEqual(APIClient().post(url).status_code, 200)
        lead.refresh_from_db()
        self.assertEqual(lead.status, 'unsubscribed')
        with mock.patch.object(outreach, '_send_email_via_https') as send:
            outreach.send_batch([lead], 'https://x/u/')
        send.assert_not_called()

    def test_owner_can_only_edit_followup_fields(self):
        self._import()
        lead = OutreachLead.objects.get(name='Small School')
        res = self.client.patch(f'/api/v1/owner/outreach/{lead.pk}/',
                                {'status': 'interested', 'notes': 'Wants 800 cards', 'email': 'x@y.in'}, format='json')
        self.assertEqual(res.status_code, 200)
        lead.refresh_from_db()
        self.assertEqual((lead.status, lead.notes, lead.email), ('interested', 'Wants 800 cards', 'info@small.in'))

    def test_second_batch_does_not_resend(self):
        self._import()
        lead = OutreachLead.objects.get(name='Small School')
        with mock.patch.object(outreach, '_send_email_via_https', return_value=True) as send:
            outreach.send_batch([lead], 'https://x/u/')
            outreach.send_batch([lead], 'https://x/u/')  # stale copy from a double click
        self.assertEqual(send.call_count, 1)

    def test_excel_bom_csv_and_bad_numbers(self):
        bom = "\ufeff" + CSV.replace("4.5,900", "nan,inf")
        upload = SimpleUploadedFile('s.csv', bom.encode(), content_type='text/csv')
        res = self.client.post('/api/v1/owner/outreach/import/', {'file': upload}, format='multipart')
        self.assertEqual(res.json()['created'], 2)
        big = OutreachLead.objects.get(name='Big School')
        self.assertEqual((big.rating, big.review_count), (None, 0))

    def test_deleted_lead_does_not_stop_batch(self):
        self._import()
        big, small = OutreachLead.objects.get(name='Big School'), OutreachLead.objects.get(name='Small School')
        big.delete()
        with mock.patch.object(outreach, '_send_email_via_https', return_value=True), \
                mock.patch.object(outreach, 'SEND_GAP_SECONDS', 0):
            outreach.send_batch([big, small], 'https://x/u/')
        small.refresh_from_db()
        self.assertEqual(small.status, 'sent')

    def test_daily_command_sends_and_reports(self):
        from io import StringIO
        from django.core.management import call_command
        self._import()
        out = StringIO()
        with mock.patch.object(outreach, '_send_email_via_https', return_value=True), \
                mock.patch.object(outreach, 'SEND_GAP_SECONDS', 0):
            call_command('send_outreach', '--count', '50', stdout=out)
        self.assertIn('outreach: 2/2 sent, 0 school leads left', out.getvalue())
