from django.test import TestCase
from django.contrib.auth.models import User
from rest_framework.test import APIClient
from rest_framework import status
from apps.settings_app.models import SiteSettings, HomePageSection


class SettingsApiTests(TestCase):
    def setUp(self):
        self.client = APIClient()
        self.owner = User.objects.create_superuser(
            username='admin_settings',
            email='settings@test.com',
            password='AdminPassword123!'
        )

    def test_public_site_settings(self):
        response = self.client.get('/api/v1/site-settings/')
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertEqual(response.data['business_name'], 'THE PRINT PLANET')

    def test_owner_can_update_site_settings(self):
        self.client.force_authenticate(user=self.owner)
        response = self.client.patch('/api/v1/owner/site-settings/', {
            'tagline': 'Updated Tagline For Testing',
            'phone': '+91 99999 11111'
        })
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertEqual(response.data['tagline'], 'Updated Tagline For Testing')
        self.assertEqual(response.data['phone'], '+91 99999 11111')

    def test_owner_stats_dashboard(self):
        self.client.force_authenticate(user=self.owner)
        response = self.client.get('/api/v1/owner/stats/')
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertIn('metrics', response.data)
        self.assertIn('total_products', response.data['metrics'])
        self.assertIn('total_categories', response.data['metrics'])


class PublishCommercePoliciesMigrationTests(TestCase):
    def setUp(self):
        from importlib import import_module
        from django.apps import apps as django_apps
        self.migration = import_module('apps.settings_app.migrations.0007_publish_commerce_policies')
        self.apps = django_apps

    def test_fills_blank_policies_and_keeps_owner_text(self):
        settings = SiteSettings.objects.first() or SiteSettings.objects.create()
        SiteSettings.objects.filter(pk=settings.pk).update(
            shipping_policy_text='', return_policy_text='Owner returns text', refund_policy_text='  ',
        )
        self.migration.forwards(self.apps, None)
        settings.refresh_from_db()
        self.assertIn('flat ₹100', settings.shipping_policy_text)
        self.assertEqual(settings.return_policy_text, 'Owner returns text')
        self.assertIn('do not offer refunds', settings.refund_policy_text)

    def test_no_settings_row_is_a_no_op(self):
        SiteSettings.objects.all().delete()
        self.migration.forwards(self.apps, None)
        self.assertFalse(SiteSettings.objects.exists())


class TrimPoliciesMigrationTests(TestCase):
    def test_replaces_only_unchanged_0007_text(self):
        from importlib import import_module
        from django.apps import apps as django_apps
        previous = import_module('apps.settings_app.migrations.0007_publish_commerce_policies')
        trim = import_module('apps.settings_app.migrations.0008_trim_policies_to_approved_terms')
        settings = SiteSettings.objects.first() or SiteSettings.objects.create()
        SiteSettings.objects.filter(pk=settings.pk).update(
            shipping_policy_text=previous.SHIPPING, return_policy_text='Owner text', refund_policy_text=previous.REFUNDS,
        )
        trim.forwards(django_apps, None)
        settings.refresh_from_db()
        self.assertEqual(settings.shipping_policy_text, trim.SHIPPING)
        self.assertNotIn('1 to 2 working days', settings.shipping_policy_text)
        self.assertEqual(settings.return_policy_text, 'Owner text')
        self.assertEqual(settings.refund_policy_text, trim.REFUNDS)
