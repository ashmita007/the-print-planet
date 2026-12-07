"""
0007 published policy text with details the owner had not approved (dispatch and transit split,
other courier charges for bulk orders, tracking channel, refunds for unsupplied items). This keeps
only the approved terms: flat ₹100 shipping, 3 to 7 working days, no returns, and items damaged in
transit replaced if reported within 48 hours. A policy is replaced only while it still holds the
exact 0007 text, so owner edits are kept.
"""
from importlib import import_module

from django.db import migrations

previous = import_module('apps.settings_app.migrations.0007_publish_commerce_policies')

CONTACT = 'Questions: WhatsApp or call +91 97418 08034, or email theprintplanet01@gmail.com.'

SHIPPING = f"""We ship every order from Bengaluru to anywhere in India.

• Shipping charge: a flat ₹100 per order.
• Delivery time: 3 to 7 working days. Custom-printed orders ship after you approve the proof.

{CONTACT}"""

RETURNS = f"""We do not accept returns.

Damaged in transit
If any item arrives damaged, tell us within 48 hours of delivery with photos of the package and the items. We replace the damaged items.

{CONTACT}"""

REFUNDS = f"""We do not offer refunds, because we do not accept returns.

Items damaged in transit are replaced when reported within 48 hours of delivery with photos (see our return policy).

{CONTACT}"""

POLICIES = {
    'shipping_policy_text': (previous.SHIPPING, SHIPPING),
    'return_policy_text': (previous.RETURNS, RETURNS),
    'refund_policy_text': (previous.REFUNDS, REFUNDS),
}


def forwards(apps, schema_editor):
    SiteSettings = apps.get_model('settings_app', 'SiteSettings')
    settings = SiteSettings.objects.order_by('pk').first()
    if settings is None:
        return
    changed = [field for field, (old, _) in POLICIES.items() if getattr(settings, field) == old]
    for field in changed:
        setattr(settings, field, POLICIES[field][1])
    if changed:
        settings.save(update_fields=changed)


class Migration(migrations.Migration):
    dependencies = [('settings_app', '0007_publish_commerce_policies')]
    operations = [migrations.RunPython(forwards, migrations.RunPython.noop)]
