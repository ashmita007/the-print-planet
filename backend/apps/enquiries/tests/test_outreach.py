import datetime
from io import StringIO
from unittest import mock

from django.contrib.auth.models import User
from django.core.files.uploadedfile import SimpleUploadedFile
from django.core.management import call_command
from django.test import TestCase
from django.utils import timezone
from rest_framework.test import APIClient

from apps.enquiries import outreach
from apps.enquiries.models import OutreachEmail, OutreachLead, OutreachSettings

CSV = (
    "title,category,phone,website,address,review_rating,review_count,link,emails\n"
    "Big School,School,080 1111 2222,https://big.in,Jayanagar,4.5,900,https://maps/1,\"logo@2x.png, office@big.in\"\n"
    "Small School,School,9876543210,,HSR,4.0,20,https://maps/2,info@small.in\n"
    "No Email School,School,9876543211,,HSR,4.0,20,https://maps/3,\n"
    "Dup School,School,9876543212,,HSR,4.0,5,https://maps/4,OFFICE@big.in\n"
)


def no_gap():
    return mock.patch.object(outreach, 'SEND_GAP_SECONDS', 0)


class OutreachTests(TestCase):
    def setUp(self):
        self.client = APIClient()
        self.client.force_authenticate(User.objects.create_superuser('o', 'o@t.com', 'Password123!'))

    def _import(self, text=CSV):
        upload = SimpleUploadedFile('schools.csv', text.encode(), content_type='text/csv')
        return self.client.post('/api/v1/owner/outreach/import/', {'file': upload}, format='multipart')

    def _send(self, items, ok=True):
        with mock.patch.object(outreach, '_send_email_via_https', return_value=ok) as send, no_gap():
            outreach.send_batch(items)
        return send

    # Import
    def test_import_cleans_and_dedupes_emails(self):
        res = self._import()
        self.assertEqual(res.json(), {'created': 2, 'skipped': 2})
        self.assertEqual(OutreachLead.objects.get(name='Big School').email, 'office@big.in')

    def test_excel_bom_csv_and_bad_numbers(self):
        self._import("﻿" + CSV.replace("4.5,900", "nan,inf"))
        big = OutreachLead.objects.get(name='Big School')
        self.assertEqual((big.rating, big.review_count), (None, 0))

    def test_owner_only(self):
        self.assertEqual(APIClient().get('/api/v1/owner/outreach/').status_code, 401)

    # Sequence
    def test_intro_then_followup_after_wait(self):
        self._import()
        big = OutreachLead.objects.get(name='Big School')
        send = self._send([(big.pk, 1)])
        big.refresh_from_db()
        self.assertEqual((big.status, big.emails_sent), ('sent', 1))
        self.assertIn(str(big.unsubscribe_token), send.call_args.kwargs['headers']['List-Unsubscribe'])
        self.assertEqual(send.call_args.args[1], 'ID cards for Big School next year')
        # Not due yet: today's plan picks new leads only.
        self.assertEqual(outreach.plan(5), [(OutreachLead.objects.get(name='Small School').pk, 1)])
        OutreachLead.objects.filter(pk=big.pk).update(last_sent_at=timezone.now() - datetime.timedelta(days=4))
        self.assertEqual(outreach.plan(5)[0], (big.pk, 2))  # due follow-ups go first
        send = self._send([(big.pk, 2)])
        self.assertTrue(send.call_args.args[1].startswith('Re: '))
        big.refresh_from_db()
        self.assertEqual(big.emails_sent, 2)
        self.assertEqual(OutreachEmail.objects.filter(lead=big, ok=True).count(), 2)
        self.assertNotIn(big.pk, [pk for pk, _ in outreach.plan(5)])  # never a third email

    def test_replied_lead_gets_no_followup(self):
        self._import()
        big = OutreachLead.objects.get(name='Big School')
        self._send([(big.pk, 1)])
        OutreachLead.objects.filter(pk=big.pk).update(status='replied', last_sent_at=timezone.now() - datetime.timedelta(days=9))
        send = self._send([(big.pk, 2)])
        send.assert_not_called()

    def test_second_run_does_not_resend(self):
        self._import()
        lead = OutreachLead.objects.get(name='Small School')
        send = self._send([(lead.pk, 1), (lead.pk, 1)])
        self.assertEqual(send.call_count, 1)

    def test_failed_send_is_recorded(self):
        self._import()
        lead = OutreachLead.objects.get(name='Small School')
        self._send([(lead.pk, 1)], ok=False)
        lead.refresh_from_db()
        self.assertEqual(lead.status, 'failed')
        self.assertFalse(OutreachEmail.objects.get(lead=lead).ok)

    def test_deleted_lead_does_not_stop_batch(self):
        self._import()
        big, small = OutreachLead.objects.get(name='Big School'), OutreachLead.objects.get(name='Small School')
        big_pk = big.pk
        big.delete()
        self._send([(big_pk, 1), (small.pk, 1)])
        small.refresh_from_db()
        self.assertEqual(small.status, 'sent')

    def test_pause_stops_sending(self):
        self._import()
        OutreachSettings.objects.update_or_create(pk=1, defaults={'enabled': False})
        send = self._send(outreach.plan(5))
        send.assert_not_called()
        res = self.client.post('/api/v1/owner/outreach/send-batch/', {}, format='json')
        self.assertEqual(res.status_code, 409)

    def test_daily_limit_counts_todays_sends(self):
        self._import()
        OutreachSettings.objects.update_or_create(pk=1, defaults={'daily_limit': 1})
        self._send([(OutreachLead.objects.get(name='Big School').pk, 1)])
        self.assertEqual(outreach.remaining_today(), 0)
        res = self.client.post('/api/v1/owner/outreach/send-batch/', {}, format='json')
        self.assertEqual(res.status_code, 409)

    def test_send_batch_endpoint_and_lock(self):
        self._import()
        with mock.patch.object(outreach.threading, 'Thread') as thread:
            res = self.client.post('/api/v1/owner/outreach/send-batch/', {'count': 1}, format='json')
            self.assertEqual(res.json()['queued'], 1)
            again = self.client.post('/api/v1/owner/outreach/send-batch/', {'count': 1}, format='json')
            self.assertEqual(again.status_code, 409)
        with mock.patch.object(outreach, '_send_email_via_https', return_value=True), no_gap():
            outreach._run_locked(*thread.call_args.kwargs['args'])
        self.assertEqual(OutreachLead.objects.get(name='Big School').status, 'sent')

    def test_daily_command(self):
        self._import()
        out = StringIO()
        with mock.patch.object(outreach, '_send_email_via_https', return_value=True), no_gap():
            call_command('send_outreach', stdout=out)
        self.assertIn('outreach: 2/2 sent, 0 new school leads left', out.getvalue())

    # Unsubscribe
    def test_unsubscribe_needs_button_press(self):
        self._import()
        lead = OutreachLead.objects.get(name='Small School')
        url = f'/api/v1/outreach/unsubscribe/{lead.unsubscribe_token}/'
        self.assertEqual(APIClient().get(url).status_code, 200)
        lead.refresh_from_db()
        self.assertEqual(lead.status, 'new')  # a link scanner opening the page must not unsubscribe
        self.assertEqual(APIClient().post(url).status_code, 200)
        lead.refresh_from_db()
        self.assertEqual(lead.status, 'unsubscribed')
        self._send([(lead.pk, 1)]).assert_not_called()

    # Owner API
    def test_owner_can_only_edit_followup_fields(self):
        self._import()
        lead = OutreachLead.objects.get(name='Small School')
        res = self.client.patch(f'/api/v1/owner/outreach/{lead.pk}/',
                                {'status': 'interested', 'notes': 'Wants 800 cards', 'email': 'x@y.in'}, format='json')
        self.assertEqual(res.status_code, 200)
        lead.refresh_from_db()
        self.assertEqual((lead.status, lead.notes, lead.email), ('interested', 'Wants 800 cards', 'info@small.in'))
        bad = self.client.patch(f'/api/v1/owner/outreach/{lead.pk}/', {'status': 'sending'}, format='json')
        self.assertEqual(bad.status_code, 400)

    def test_list_filters_search_ordering_pagination(self):
        self._import()
        res = self.client.get('/api/v1/owner/outreach/?ordering=name&page_size=1')
        self.assertEqual((res.json()['count'], res.json()['results'][0]['name']), (2, 'Big School'))
        self.assertIsNotNone(res.json()['next'])
        self.assertEqual(self.client.get('/api/v1/owner/outreach/?search=hsr').json()['count'], 1)
        self.assertEqual(self.client.get('/api/v1/owner/outreach/?status=sent').json()['count'], 0)

    def test_settings_validation_and_preview(self):
        bad = self.client.patch('/api/v1/owner/outreach/settings/', {'subject_1': 'Hi {school}'}, format='json')
        self.assertEqual(bad.status_code, 400)
        self.assertEqual(self.client.patch('/api/v1/owner/outreach/settings/', {'daily_limit': 500}, format='json').status_code, 400)
        ok = self.client.patch('/api/v1/owner/outreach/settings/', {'subject_1': 'Cards for {name}'}, format='json')
        self.assertEqual(ok.status_code, 200)
        self._import()
        prev = self.client.post('/api/v1/owner/outreach/preview/', {'step': 1, 'body_1': 'Hi {name} draft'}, format='json')
        self.assertEqual(prev.json()['subject'], 'Cards for Big School')
        self.assertIn('Hi Big School draft', prev.json()['text'])
        self.assertIn('Unsubscribe', prev.json()['text'])
        self.assertEqual(OutreachSettings.get_solo().body_1.startswith('Hello {name}'), True)  # preview never saves

    def test_bulk_and_export(self):
        self._import()
        ids = list(OutreachLead.objects.values_list('pk', flat=True))
        res = self.client.post('/api/v1/owner/outreach/bulk/', {'ids': ids, 'action': 'status', 'status': 'won'}, format='json')
        self.assertEqual(res.json()['updated'], 2)
        OutreachLead.objects.filter(name='Small School').update(notes='=HYPERLINK("x")')
        csv_text = self.client.get('/api/v1/owner/outreach/export/?status=won').content.decode()
        self.assertIn('Big School', csv_text)
        self.assertIn("'=HYPERLINK", csv_text)
        res = self.client.post('/api/v1/owner/outreach/bulk/', {'ids': ids, 'action': 'delete'}, format='json')
        self.assertEqual(res.json()['deleted'], 2)

    def test_test_send_goes_to_chosen_address(self):
        with mock.patch('apps.enquiries.views._send_email_via_https', return_value=True) as send:
            res = self.client.post('/api/v1/owner/outreach/test-send/', {'step': 2, 'to': 'me@example.in'}, format='json')
        self.assertEqual(res.json(), {'sent_to': 'me@example.in'})
        self.assertTrue(send.call_args.args[1].startswith('[TEST] Re: '))
        bad = self.client.post('/api/v1/owner/outreach/test-send/', {'to': 'nope'}, format='json')
        self.assertEqual(bad.status_code, 400)

    def test_agent_commands(self):
        import tempfile, os
        with tempfile.NamedTemporaryFile('w', suffix='.csv', delete=False) as f:
            f.write(CSV)
        out = StringIO()
        call_command('import_outreach', f.name, stdout=out)
        os.unlink(f.name)
        self.assertIn('2 new, 2 skipped', out.getvalue())
        out = StringIO()
        call_command('outreach_status', stdout=out)
        self.assertIn('new=2', out.getvalue())

    def test_bad_template_never_strands_lead(self):
        self._import()
        lead = OutreachLead.objects.get(name='Small School')
        OutreachSettings.objects.update_or_create(pk=1, defaults={'subject_1': 'Hi {school}'})  # e.g. edited in /admin
        self._send([(lead.pk, 1)]).assert_not_called()
        lead.refresh_from_db()
        self.assertEqual(lead.status, 'new')

    def test_stale_sending_claim_is_released(self):
        self._import()
        lead = OutreachLead.objects.get(name='Small School')
        OutreachLead.objects.filter(pk=lead.pk).update(status='sending', updated_at=timezone.now() - datetime.timedelta(hours=1))
        self.assertIn((lead.pk, 1), outreach.plan(5))
        lead.refresh_from_db()
        self.assertEqual(lead.status, 'new')

    def test_failed_followup_is_not_retried(self):
        self._import()
        lead = OutreachLead.objects.get(name='Small School')
        self._send([(lead.pk, 1)])
        OutreachLead.objects.filter(pk=lead.pk).update(last_sent_at=timezone.now() - datetime.timedelta(days=5))
        self._send([(lead.pk, 2)], ok=False)
        lead.refresh_from_db()
        self.assertEqual((lead.status, lead.emails_sent), ('sent', 2))
        self.assertNotIn(lead.pk, [pk for pk, _ in outreach.plan(5)])

    def test_moving_back_to_new_requeues_intro(self):
        self._import()
        lead = OutreachLead.objects.get(name='Small School')
        self._send([(lead.pk, 1)])
        self.client.patch(f'/api/v1/owner/outreach/{lead.pk}/', {'status': 'new'}, format='json')
        lead.refresh_from_db()
        self.assertEqual(lead.emails_sent, 0)
        self.assertIn((lead.pk, 1), outreach.plan(5))

    def test_export_keeps_phone_plus_and_guards_tabs(self):
        self._import()
        OutreachLead.objects.filter(name='Small School').update(phone='+91 98765 43210', notes='\t=cmd')
        text = self.client.get('/api/v1/owner/outreach/export/').content.decode()
        self.assertIn(',+91 98765 43210,', text)
        self.assertIn("'\t=cmd", text)
