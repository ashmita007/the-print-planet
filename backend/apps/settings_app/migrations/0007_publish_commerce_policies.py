"""
Shipping, return and refund policies approved by the owner on 8 Dec 2026, published for buyers and
for Google Merchant Center (which needs a public returns page). A policy is filled in only while it
is blank, so anything the owner has written in Commerce settings is kept.
"""
from django.db import migrations

SHIPPING = """We ship every order from our facility in Sunkadakatte, Bengaluru, to anywhere in India.

Shipping charge
• A flat ₹100 per order, added to your invoice.
• Bulk or heavy orders may be quoted a different courier charge; we tell you before dispatch.

Delivery time
• Orders are packed and handed to the courier within 1 to 2 working days (Monday to Saturday).
• Courier transit takes 2 to 5 working days, depending on your location.
• Most orders arrive within 3 to 7 working days. Custom-printed orders ship after you approve the proof.

Tracking
We share the courier name and tracking number on WhatsApp or email once your order is dispatched.

Questions: WhatsApp or call +91 97418 08034, or email theprintplanet01@gmail.com."""

RETURNS = """We supply in bulk and print many items to order, so we do not accept returns.

Damaged in transit
If any item arrives damaged, tell us within 48 hours of delivery with photos of the package and the items on WhatsApp (+91 97418 08034) or email (theprintplanet01@gmail.com). We replace the damaged items free of charge.

Not covered
• Custom-printed items made to your approved proof
• Change of mind or wrong quantity ordered
• Damage reported more than 48 hours after delivery"""

REFUNDS = """We do not offer refunds on delivered orders, because we do not accept returns.

Items damaged in transit are replaced free of charge when reported within 48 hours of delivery with photos (see our return policy).

If we cannot supply an item you have paid for, we refund that amount to your original payment method.

Questions: WhatsApp or call +91 97418 08034, or email theprintplanet01@gmail.com."""

POLICIES = {
    'shipping_policy_text': SHIPPING,
    'return_policy_text': RETURNS,
    'refund_policy_text': REFUNDS,
}


def forwards(apps, schema_editor):
    SiteSettings = apps.get_model('settings_app', 'SiteSettings')
    settings = SiteSettings.objects.order_by('pk').first()
    if settings is None:
        return
    changed = [field for field, text in POLICIES.items() if not getattr(settings, field).strip()]
    for field in changed:
        setattr(settings, field, POLICIES[field])
    if changed:
        settings.save(update_fields=changed)


class Migration(migrations.Migration):
    dependencies = [('settings_app', '0006_sitesettings_cancellation_allowed_until_and_more')]
    operations = [migrations.RunPython(forwards, migrations.RunPython.noop)]
