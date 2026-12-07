from django.contrib.auth.models import User
from django.test import TestCase
from django.utils import timezone
from rest_framework.test import APIClient

from apps.bulk_orders.models import OrderRequest, QuotePayment
from apps.bulk_orders.tests.test_commerce import make_order


class OwnerListFilterTests(TestCase):
    """Owner payments and requests lists filter and search on the server, page by page."""

    def setUp(self):
        user = User.objects.create_user('buyer', 'buyer@example.com', 'pw-123456')
        self.api = APIClient()
        self.api.force_authenticate(User.objects.create_superuser('boss', 'boss@example.com', 'pw-123456'))
        self.a = make_order(user, organization_name='Green Valley School')
        self.b = make_order(user, organization_name='Acme Security')
        QuotePayment.objects.create(order=self.a, razorpay_order_id='order_A', amount_paise=100, captured_at=timezone.now(),
                                    razorpay_payment_id='pay_A')
        QuotePayment.objects.create(order=self.b, razorpay_order_id='order_B', amount_paise=200)
        OrderRequest.objects.create(order=self.a, kind='cancel', reason='Ordered twice by mistake')
        OrderRequest.objects.create(order=self.b, kind='return', status='approved')

    def ids(self, url, key='order_number'):
        return [row[key] for row in self.api.get(url).json()['results']]

    def test_payments_search_status_and_page_size(self):
        self.assertEqual(self.ids('/api/v1/owner/payments/?search=green'), [self.a.order_number])
        self.assertEqual(self.ids('/api/v1/owner/payments/?search=order_B'), [self.b.order_number])
        self.assertEqual(self.ids('/api/v1/owner/payments/?status=captured'), [self.a.order_number])
        self.assertEqual(self.ids('/api/v1/owner/payments/?status=not_paid'), [self.b.order_number])
        res = self.api.get('/api/v1/owner/payments/?page_size=1').json()
        self.assertEqual((res['count'], len(res['results'])), (2, 1))

    def test_requests_search_and_status(self):
        res = self.api.get('/api/v1/owner/requests/?search=mistake').json()
        self.assertEqual([r['kind'] for r in res['results']], ['cancel'])
        res = self.api.get('/api/v1/owner/requests/?status=approved&search=acme').json()
        self.assertEqual([r['kind'] for r in res['results']], ['return'])
        self.assertEqual(self.api.get('/api/v1/owner/requests/?search=nothing').json()['count'], 0)
