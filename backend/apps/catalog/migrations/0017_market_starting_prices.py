"""
Starting prices for products with a clear Indian market rate (owner approved, 7 Dec 2026).

Each price is the low end of current IndiaMART / TradeIndia / Bengaluru printer listings for the
basic version at bulk quantity, shown as "From ₹X / unit + GST" so Google can show it and buyers
see a starting point; the final rate is still quoted. Products whose rate depends on the owner's
supplier cost stay "price on request". A product that already has a price is left as it is.
"""
from decimal import Decimal

from django.db import migrations

# slug: (price in INR, label shown on the site)
PRICES = {
    'badge-clips': ('2', 'From ₹2 / piece + GST'),
    'badge-reels-and-retractable-holders': ('12', 'From ₹12 / piece + GST'),
    'blank-and-pre-printed-pvc-cards': ('3.5', 'From ₹3.50 / card + GST'),
    'blank-printing-cards': ('3.5', 'From ₹3.50 / card + GST'),
    'breakaway-safety-lanyards': ('16', 'From ₹16 / piece + GST'),
    'brochures-and-catalogues': ('9', 'From ₹9 / piece + GST'),
    'business-cards': ('1.5', 'From ₹1.50 / card + GST'),
    'business-cards-and-stationery': ('1.5', 'From ₹1.50 / card + GST'),
    'card-clips-and-badge-clips': ('2', 'From ₹2 / piece + GST'),
    'card-printer-ribbons-and-consumables': ('2550', 'From ₹2,550 / ribbon + GST'),
    'card-reels': ('12', 'From ₹12 / piece + GST'),
    'colour-and-monochrome-card-printers': ('38000', 'From ₹38,000 / printer + GST'),
    'custom-branded-pre-printed-pvc-cards': ('10', 'From ₹10 / card + GST'),
    'custom-designed-smart-cards': ('17', 'From ₹17 / card + GST'),
    'direct-to-card-printers': ('38000', 'From ₹38,000 / printer + GST'),
    'employee-and-student-id-cards': ('10', 'From ₹10 / card + GST'),
    'flyers-and-leaflets': ('1.2', 'From ₹1.20 / piece + GST'),
    'gift-and-promotional-cards': ('10', 'From ₹10 / card + GST'),
    'horizontal-card-holders': ('3', 'From ₹3 / piece + GST'),
    'id-card-sleeves': ('2.6', 'From ₹2.60 / piece + GST'),
    'lanyards-with-metal-clips-hooks-or-buckles': ('21', 'From ₹21 / piece + GST'),
    'lens-storage-and-protection-pouches': ('10', 'From ₹10 / piece + GST'),
    'membership-and-loyalty-cards': ('10', 'From ₹10 / card + GST'),
    'metal-hooks': ('2.05', 'From ₹2.05 / piece + GST'),
    'neck-straps': ('4', 'From ₹4 / piece + GST'),
    'nylon-lanyards': ('10', 'From ₹10 / piece + GST'),
    'plain-pvc-cards-for-all-card-printers': ('3.5', 'From ₹3.50 / card + GST'),
    'plastic-clips': ('2', 'From ₹2 / piece + GST'),
    'polyester-lanyards': ('4', 'From ₹4 / piece + GST'),
    'printed-and-customised-lanyards': ('10', 'From ₹10 / piece + GST'),
    'proximity-and-access-control-cards': ('8', 'From ₹8 / card + GST'),
    'pvc-plastic-cards': ('3.5', 'From ₹3.50 / card + GST'),
    'rfid-and-nfc-cards': ('9', 'From ₹9 / card + GST'),
    'rfid-blocking-card-holders': ('8', 'From ₹8 / piece + GST'),
    'rigid-plastic-card-holders': ('8', 'From ₹8 / piece + GST'),
    'satin-lanyards': ('12', 'From ₹12 / piece + GST'),
    'short-run-brochures-and-flyers': ('4', 'From ₹4 / piece + GST'),
    'single-card-holders': ('3', 'From ₹3 / piece + GST'),
    'single-sided-and-dual-sided-id-card-printers': ('38000', 'From ₹38,000 / printer + GST'),
    'snap-hooks': ('3.5', 'From ₹3.50 / piece + GST'),
    'soft-vinyl-card-holders': ('3', 'From ₹3 / piece + GST'),
    'transparent-pvc-card-holders': ('2.6', 'From ₹2.60 / piece + GST'),
    'vertical-card-holders': ('3', 'From ₹3 / piece + GST'),
    'warranty-and-authenticity-cards': ('10', 'From ₹10 / card + GST'),
    'wristband-and-event-card-holders': ('1.5', 'From ₹1.50 / piece + GST'),
}


def forwards(apps, schema_editor):
    Product = apps.get_model('catalog', 'Product')
    for slug, (price, label) in PRICES.items():
        Product.objects.filter(slug=slug, price__isnull=True).update(
            price=Decimal(price), price_display=label, price_visibility=True,
        )


class Migration(migrations.Migration):
    dependencies = [('catalog', '0016_m_fold_envelope_copy')]
    operations = [migrations.RunPython(forwards, migrations.RunPython.noop)]
