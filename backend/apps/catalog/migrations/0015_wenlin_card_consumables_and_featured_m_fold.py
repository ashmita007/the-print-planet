"""
Owner's requests of 7 Dec 2026:

1. Three card-making consumables from Wenlin's "Card Consumables" range go into PVC ID Card
   Consumables as quote-only products: smart wood card, silicone laminating pad and woolen
   laminating pad. Photos are added after deploy with replace_product_images.
2. M-fold lens envelopes are the shop's best sellers: they are marked featured so they lead the
   home hero and their category.

Rows are matched by slug: existing products are left as they are, missing ones are skipped.
"""
from django.db import migrations

CONSUMABLES_SLUG = 'pvc-id-card-consumable'
QUOTE = 'Share the quantity and size you need to get a quote.'

# slug: fields
PRODUCTS = {
    'rfid-nfc-smart-wood-cards': {
        'name': 'RFID / NFC Smart Wood Cards',
        'short_description': (
            'Wooden RFID and NFC smart cards in natural wood finishes, for eco-friendly access, '
            'hotel key, membership and digital business cards.'
        ),
        'description': (
            'Smart cards made from real wood instead of PVC, with an RFID or NFC chip inside. '
            'They work like a plastic smart card for access control, hotel keys, memberships and '
            'tap-to-share business cards, and can be laser engraved or printed with your design.\n\n'
            'Sizes\n'
            '• 85.5 x 54 mm (standard card size)\n'
            '• 40 x 25 mm (tag size)\n'
            '• Other sizes on request\n\n'
            'Wood options\n'
            'Cherry, bamboo, walnut, linden, maple, sandalwood, cork and more.\n\n' + QUOTE
        ),
        'material': 'Natural wood with RFID / NFC chip',
        'dimensions': '85.5 x 54 mm, 40 x 25 mm or custom',
        'display_order': 20,
    },
    'silicone-laminating-pad': {
        'name': 'Silicone Laminating Pad',
        'short_description': (
            '3 mm silicone pad for PVC card laminators that spreads heat and pressure evenly '
            'across the sheet for better card quality.'
        ),
        'description': (
            'A heat-resistant silicone pad used in PVC card lamination. One pad goes under and one '
            'over the sheet stack so temperature and pressure stay even across the plates, giving '
            'flat, well-bonded cards.\n\n'
            'Key features\n'
            '• Withstands high temperature and high pressure\n'
            '• Heats quickly and evenly\n'
            '• Thickness: 3 mm\n\n' + QUOTE
        ),
        'material': 'Silicone',
        'dimensions': '3 mm thick',
        'display_order': 21,
    },
    'woolen-laminating-pad': {
        'name': 'Woolen Laminating Pad',
        'short_description': (
            '3 mm woolen pad for PVC card laminators that balances heat and pressure across the '
            'sheet stack.'
        ),
        'description': (
            'A woolen cushioning pad used in PVC card lamination. One pad goes at the bottom and '
            'one at the top of the stack so heat and pressure reach the whole sheet evenly, which '
            'improves card finish and bonding.\n\n'
            'Key features\n'
            '• Withstands high temperature and high pressure\n'
            '• Heats quickly and evenly\n'
            '• Thickness: 3 mm\n\n' + QUOTE
        ),
        'material': 'Wool felt',
        'dimensions': '3 mm thick',
        'display_order': 22,
    },
}

FEATURED_SLUGS = [
    'lens-envelopes-m-fold-plain',
    'lens-envelopes-m-fold-with-glassine',
    'lens-envelopes-m-fold-customized',
]


def forwards(apps, schema_editor):
    Category = apps.get_model('catalog', 'Category')
    Product = apps.get_model('catalog', 'Product')

    consumables = Category.objects.filter(slug=CONSUMABLES_SLUG).first()
    if consumables is not None:
        for slug, fields in PRODUCTS.items():
            sku = f'TPP-{slug}'[:100]
            if Product.objects.filter(slug=slug).exists() or Product.objects.filter(sku=sku).exists():
                continue
            Product.objects.create(
                slug=slug, sku=sku, category=consumables,
                price=None, minimum_order_quantity=None, is_active=True,
                verification_status='pending', **fields,
            )

    for order, slug in enumerate(FEATURED_SLUGS):
        Product.objects.filter(slug=slug).update(is_featured=True, display_order=order)


class Migration(migrations.Migration):
    dependencies = [('catalog', '0014_reapply_owner_category_order')]
    operations = [migrations.RunPython(forwards, migrations.RunPython.noop)]
