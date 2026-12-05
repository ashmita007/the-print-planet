"""
Owner's requests of 5 Dec 2026:

1. Top-level categories show in this order everywhere on the site:
   PVC and Smart Cards, Lens Packaging Products, Lens Cleaning Solutions, ID Card Accessories,
   ID Card Printers and Consumables, PVC ID Card Consumables, Commercial Printing Solutions.
2. Card consumables (ribbons, blank printing cards, cleaning kits, lamination pouches, holographic
   overlays) move from "ID Card Printers and Consumables" to "PVC ID Card Consumables"; the printers,
   software and services stay.
3. "Lens Envelopes (M Fold) with Glassine" gets the owner's product copy.

Rows are matched by slug and missing rows are skipped, like 0007, 0011 and 0012.
"""
from django.db import migrations

TOP_LEVEL_ORDER = [
    'pvc-and-smart-cards',
    'lens-packaging-products',
    'lens-cleaning-solutions',
    'id-card-accessories',
    'id-card-printers-and-consumables',
    'pvc-id-card-consumable',
    'commercial-printing-solutions',
    'rfid-consumables',  # empty, hidden from the storefront; kept last
]
CONSUMABLES_SLUG = 'pvc-id-card-consumable'
PRINTERS_SLUG = 'id-card-printers-and-consumables'
CONSUMABLE_PRODUCT_SLUGS = [
    'card-printer-ribbons-and-consumables',
    'blank-printing-cards',
    'card-printer-cleaning-kits',
    'card-laminators-and-lamination-pouches',
    'holographic-overlays',
]

GLASSINE_SLUG = 'lens-envelopes-m-fold-with-glassine'
GLASSINE_SHORT = (
    'M-fold lens envelopes with a sturdy paper outer and a soft glassine inner layer that keeps '
    'lens surfaces safe from scratches, dust, fingerprints and moisture.'
)
GLASSINE_DESCRIPTION = """Protect your lenses with these smooth, lint-free envelopes. Each envelope has a sturdy paper outer and a soft glassine inner layer that keeps lens surfaces safe from scratches, dust, fingerprints, and moisture.

Key features
• Glassine lining is smooth, lint-free, and non-abrasive
• Resistant to grease, air, and moisture
• Sturdy outer paper for everyday handling
• Easy to write on for labelling (patient name, power, order number)
• Lightweight and cost-effective

Uses
• Storing and sorting loose lenses in optical labs
• Packing finished lenses for dispatch to optical shops
• Holding lenses during surfacing, coating, and edging
• Keeping job details together with the lens

Ideal for
Optical labs, lens manufacturers, eyewear retailers, and lens distributors."""


def forwards(apps, schema_editor):
    Category = apps.get_model('catalog', 'Category')
    Product = apps.get_model('catalog', 'Product')

    tops = {c.slug: c for c in Category.objects.filter(slug__in=TOP_LEVEL_ORDER)}
    for position, slug in enumerate(TOP_LEVEL_ORDER, start=1):
        top = tops.get(slug)
        if top is None:
            continue
        # Children keep their relative order but sit right after their parent.
        Category.objects.filter(pk=top.pk).update(display_order=position * 100)
        for offset, child in enumerate(Category.objects.filter(parent=top).order_by('display_order', 'name'), start=1):
            Category.objects.filter(pk=child.pk).update(display_order=position * 100 + offset)

    consumables = tops.get(CONSUMABLES_SLUG)
    if consumables is not None:
        Category.objects.filter(pk=consumables.pk).update(name='PVC ID CARD CONSUMABLES')
        Product.objects.filter(
            slug__in=CONSUMABLE_PRODUCT_SLUGS, category__slug=PRINTERS_SLUG
        ).update(category=consumables)

    Product.objects.filter(slug=GLASSINE_SLUG).update(
        short_description=GLASSINE_SHORT,
        description=GLASSINE_DESCRIPTION,
        material='Paper outer, glassine inner lining',
    )


class Migration(migrations.Migration):
    dependencies = [('catalog', '0012_group_id_card_accessories_like_sheet')]
    operations = [migrations.RunPython(forwards, migrations.RunPython.noop)]
