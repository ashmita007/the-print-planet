from django.urls import path

from .views import OwnerEnquiryViewSet, OwnerOutreachViewSet, PublicEnquiryCreateView, outreach_unsubscribe

owner_routes = [
    ('enquiries', OwnerEnquiryViewSet, 'owner-enquiries'),
    ('outreach', OwnerOutreachViewSet, 'owner-outreach'),
]

urlpatterns = [
    path('enquiries/', PublicEnquiryCreateView.as_view(), name='public-enquiry'),
    path('outreach/unsubscribe/<uuid:token>/', outreach_unsubscribe, name='outreach-unsubscribe'),
]
