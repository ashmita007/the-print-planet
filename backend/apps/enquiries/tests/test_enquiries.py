from django.test import TestCase
from django.contrib.auth.models import User
from rest_framework.test import APIClient
from rest_framework import status
from apps.enquiries.models import Enquiry
from apps.catalog.models import Category, Product


class EnquiryApiTests(TestCase):
    def setUp(self):
        self.client = APIClient()
        self.owner = User.objects.create_superuser(
            username='admin_enq',
            email='admin_enq@test.com',
            password='Password123!'
        )
        self.category = Category.objects.create(name='Holders', slug='holders')
        self.product = Product.objects.create(
            name='V2 ID Card Holder',
            slug='v2-id-card-holder',
            sku='HLD-V2-CLR',
            category=self.category
        )

    def test_public_enquiry_submission(self):
        payload = {
            'full_name': 'Ramesh Kumar',
            'company_name': 'Tech Solutions Pvt Ltd',
            'email': 'ramesh@techsolutions.com',
            'phone': '+91 97418 26530',
            'product': self.product.id,
            'requested_quantity': 500,
            'message': 'Need quotation for 500 pcs urgent delivery to Mumbai.'
        }
        response = self.client.post('/api/v1/enquiries/', payload)
        self.assertEqual(response.status_code, status.HTTP_201_CREATED)
        self.assertEqual(Enquiry.objects.count(), 1)
        enq = Enquiry.objects.first()
        self.assertEqual(enq.full_name, 'Ramesh Kumar')
        self.assertEqual(enq.status, 'new')

    def test_enquiry_validation_phone_required(self):
        payload = {
            'full_name': 'Test User',
            'email': 'test@example.com',
            'phone': '123',  # too short
            'message': 'Quote please'
        }
        response = self.client.post('/api/v1/enquiries/', payload)
        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)

    def test_enquiry_rejects_fake_mobile_numbers(self):
        for fake in ['9999999999', '+91 98765 43210', '9898989898', '9000000001', '9123456789', 'abcdefgh']:
            payload = {'full_name': 'Test User', 'phone': fake, 'message': 'Callback request from website popup'}
            response = self.client.post('/api/v1/enquiries/', payload)
            self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST, fake)
            self.assertIn('phone', response.json(), fake)
        self.assertEqual(Enquiry.objects.count(), 0)

    def test_callback_enquiry_without_email(self):
        payload = {
            'full_name': 'Suresh',
            'phone': '+91 98450 12345',
            'message': 'Callback request from website popup',
            'source_page': '/products/m_chip',
        }
        response = self.client.post('/api/v1/enquiries/', payload)
        self.assertEqual(response.status_code, status.HTTP_201_CREATED)
        self.assertEqual(Enquiry.objects.get().email, '')

    def test_enquiry_rejects_invalid_email(self):
        payload = {
            'full_name': 'Test User',
            'email': 'not-an-email',
            'phone': '+91 98450 12345',
            'message': 'Quote please',
        }
        response = self.client.post('/api/v1/enquiries/', payload)
        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)

    def test_unauthorized_user_cannot_view_enquiries(self):
        response = self.client.get('/api/v1/owner/enquiries/')
        self.assertIn(response.status_code, [status.HTTP_401_UNAUTHORIZED, status.HTTP_403_FORBIDDEN])

    def test_owner_can_manage_enquiries(self):
        enq = Enquiry.objects.create(
            full_name='Buyer Alpha',
            email='alpha@test.com',
            phone='+91 99999 88888',
            message='Need 1000 lanyard rolls'
        )
        self.client.force_authenticate(user=self.owner)
        list_resp = self.client.get('/api/v1/owner/enquiries/')
        self.assertEqual(list_resp.status_code, status.HTTP_200_OK)

        # Update status and admin notes
        update_resp = self.client.patch(f'/api/v1/owner/enquiries/{enq.id}/', {
            'status': 'quoted',
            'admin_notes': 'Sent formal proforma invoice via email.'
        })
        self.assertEqual(update_resp.status_code, status.HTTP_200_OK)
        enq.refresh_from_db()
        self.assertEqual(enq.status, 'quoted')
        self.assertEqual(enq.admin_notes, 'Sent formal proforma invoice via email.')

    def test_file_upload_validation_safe_pdf(self):
        from django.core.files.uploadedfile import SimpleUploadedFile
        pdf_content = b"%PDF-1.4 sample pdf content for quote"
        upload = SimpleUploadedFile("specs.pdf", pdf_content, content_type="application/pdf")
        payload = {
            'full_name': 'Corporate Buyer',
            'email': 'buyer@corporate.com',
            'phone': '+91 98765 00000',
            'message': 'See attached specs for lanyards',
            'attachment': upload
        }
        response = self.client.post('/api/v1/enquiries/', payload, format='multipart')
        self.assertEqual(response.status_code, status.HTTP_201_CREATED)
        enq = Enquiry.objects.get(email='buyer@corporate.com')
        self.assertTrue(bool(enq.attachment))
        self.assertTrue(enq.attachment_url.startswith('/api/v1/owner/enquiries/'))

    def test_file_upload_validation_rejects_dangerous_files(self):
        from django.core.files.uploadedfile import SimpleUploadedFile
        exe_file = SimpleUploadedFile("malicious.exe", b"MZ\x90\x00executable", content_type="application/octet-stream")
        payload = {
            'full_name': 'Attacker',
            'email': 'attacker@bad.com',
            'phone': '+91 98765 00000',
            'message': 'Dangerous payload',
            'attachment': exe_file
        }
        response = self.client.post('/api/v1/enquiries/', payload, format='multipart')
        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)
        self.assertIn('attachment', response.data)

    def test_file_upload_rejects_script_content_in_allowed_extension(self):
        from django.core.files.uploadedfile import SimpleUploadedFile
        disguised = SimpleUploadedFile("specs.pdf", b"<?php system($_GET['c']); ?>", content_type="application/pdf")
        payload = {
            'full_name': 'Attacker',
            'email': 'disguised@bad.com',
            'phone': '+91 98765 00000',
            'message': 'Disguised payload',
            'attachment': disguised,
        }
        response = self.client.post('/api/v1/enquiries/', payload, format='multipart')
        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)
        self.assertIn('attachment', response.data)
        self.assertFalse(Enquiry.objects.filter(email='disguised@bad.com').exists())

    def test_direct_media_enquiry_download_blocked(self):
        response = self.client.get('/media/enquiries/2026/10/secret.pdf')
        self.assertEqual(response.status_code, status.HTTP_403_FORBIDDEN)

    def test_owner_authenticated_attachment_download(self):
        from django.core.files.uploadedfile import SimpleUploadedFile
        pdf_file = SimpleUploadedFile("artwork.pdf", b"%PDF-1.4 sample vector", content_type="application/pdf")
        enq = Enquiry.objects.create(
            full_name='Artwork Buyer',
            email='art@buyer.com',
            phone='+91 91234 56789',
            message='Vector artwork',
            attachment=pdf_file
        )

        # Unauthenticated request fails
        unauth_resp = self.client.get(f'/api/v1/owner/enquiries/{enq.id}/attachment/')
        self.assertIn(unauth_resp.status_code, [status.HTTP_401_UNAUTHORIZED, status.HTTP_403_FORBIDDEN])

        # Authenticated owner request succeeds
        self.client.force_authenticate(user=self.owner)
        auth_resp = self.client.get(f'/api/v1/owner/enquiries/{enq.id}/attachment/')
        self.assertEqual(auth_resp.status_code, status.HTTP_200_OK)
        self.assertEqual(auth_resp['X-Content-Type-Options'], 'nosniff')

    def test_brevo_https_dispatch_success(self):
        from unittest.mock import patch, MagicMock
        from apps.enquiries.services import _send_email_via_https
        import os

        # Temporarily enable BREVO_API_KEY and disable TESTING check for this unit test
        with patch.dict(os.environ, {
            'BREVO_API_KEY': 'xkeysib-mock-api-key-test',
            'BREVO_SENDER_EMAIL': 'sender@different-account.com',
            'OWNER_NOTIFICATION_EMAIL': 'theprintplanet01@gmail.com'
        }):
            with patch('apps.enquiries.services.settings') as mock_settings:
                mock_settings.TESTING = False
                mock_settings.BREVO_API_KEY = 'xkeysib-mock-api-key-test'
                mock_settings.BREVO_SENDER_EMAIL = 'sender@different-account.com'
                mock_settings.OWNER_NOTIFICATION_EMAIL = 'theprintplanet01@gmail.com'

                mock_response = MagicMock()
                mock_response.status = 201
                mock_response.__enter__.return_value = mock_response

                with patch('urllib.request.urlopen', return_value=mock_response) as mock_urlopen:
                    success = _send_email_via_https(
                        to_email='client@test.com',
                        subject='Wholesale Quote',
                        text='Quote details',
                        html='<p>Quote details</p>'
                    )
                    self.assertTrue(success)
                    self.assertTrue(mock_urlopen.called)
                    call_args = mock_urlopen.call_args[0]
                    req = call_args[0]
                    self.assertEqual(req.full_url, 'https://api.brevo.com/v3/smtp/email')
                    self.assertEqual(req.headers['Api-key'], 'xkeysib-mock-api-key-test')



    def test_resend_https_dispatch_success(self):
        from unittest.mock import patch, MagicMock
        from apps.enquiries.services import _send_email_via_https
        import json
        import os

        with patch.dict(os.environ, {
            'EMAIL_PROVIDER': 'resend',
            'RESEND_API_KEY': 're_mock_api_key',
            'RESEND_FROM_EMAIL': 'The Print Planet <onboarding@resend.dev>',
            'OWNER_NOTIFICATION_EMAIL': 'theprintplanet01@gmail.com',
        }, clear=False):
            with patch('apps.enquiries.services.settings') as mock_settings:
                mock_settings.TESTING = False
                mock_settings.RESEND_API_KEY = 're_mock_api_key'
                mock_settings.RESEND_FROM_EMAIL = 'The Print Planet <onboarding@resend.dev>'
                mock_settings.BREVO_API_KEY = ''
                mock_settings.BREVO_SENDER_EMAIL = 'theprintplanet01@gmail.com'
                mock_settings.OWNER_NOTIFICATION_EMAIL = 'theprintplanet01@gmail.com'

                mock_response = MagicMock()
                mock_response.status = 200
                mock_response.__enter__.return_value = mock_response

                with patch('urllib.request.urlopen', return_value=mock_response) as mock_urlopen:
                    success = _send_email_via_https(
                        to_email='theprintplanet01@gmail.com',
                        subject='Wholesale Quote',
                        text='Quote details',
                        html='<p>Quote details</p>'
                    )
                    self.assertTrue(success)
                    req = mock_urlopen.call_args[0][0]
                    self.assertEqual(req.full_url, 'https://api.resend.com/emails')
                    self.assertEqual(req.headers['Authorization'], 'Bearer re_mock_api_key')
                    payload = json.loads(req.data.decode('utf-8'))
                    self.assertEqual(payload['to'], ['theprintplanet01@gmail.com'])
                    self.assertIn('onboarding@resend.dev', payload['from'])
