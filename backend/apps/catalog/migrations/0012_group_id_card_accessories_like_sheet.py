"""
Group ID card accessories the way the owner's product sheet (Shrikanth.xlsx) does: under
"ID Card Accessories" sit three subcategories, Lanyards, Card Holders and Accessories.

Before this, only Lanyards was a subcategory: the card holders were a separate top-level category
and the clips, hooks, sleeves, reels and straps sat directly on the main category, so the
storefront listed one subcategory instead of three.

- `id-card-holder` moves under `id-card-accessories` (slug and URL unchanged).
- A new `accessories` subcategory takes the ten sheet items listed under "Accessories".

Rows are matched by slug and missing rows are skipped, like 0007 and 0011.
"""
from django.db import migrations

PARENT_SLUG = 'id-card-accessories'
HOLDER_SLUG = 'id-card-holder'
ACCESSORIES_SLUG = 'accessories'
ACCESSORIES_DESCRIPTION = (
    'ID card sleeves, badge clips, metal and plastic hooks, snap and swivel hooks, card reels, '
    'neck and wrist straps, and custom-printed ID card accessories, supplied in bulk by The Print '
    'Planet, Bengaluru, with PAN-India dispatch.'
)
ACCESSORY_PRODUCT_SLUGS = [
    'id-card-sleeves',
    'badge-clips',
    'metal-hooks',
    'plastic-clips',
    'snap-hooks',
    'swivel-hooks',
    'card-reels',
    'neck-straps',
    'wrist-straps',
    'custom-printed-id-card-accessories',
]


def forwards(apps, schema_editor):
    Category = apps.get_model('catalog', 'Category')
    Product = apps.get_model('catalog', 'Product')

    parent = Category.objects.filter(slug=PARENT_SLUG).first()
    if parent is None:
        return

    Category.objects.filter(slug=HOLDER_SLUG).update(parent=parent)

    accessories, _ = Category.objects.update_or_create(
        slug=ACCESSORIES_SLUG,
        defaults={
            'name': 'ACCESSORIES',
            'parent': parent,
            'description': ACCESSORIES_DESCRIPTION,
            'display_order': parent.display_order + 2,
            'is_active': True,
        },
    )
    Product.objects.filter(slug__in=ACCESSORY_PRODUCT_SLUGS, category=parent).update(category=accessories)


def backwards(apps, schema_editor):
    Category = apps.get_model('catalog', 'Category')
    Product = apps.get_model('catalog', 'Product')

    parent = Category.objects.filter(slug=PARENT_SLUG).first()
    accessories = Category.objects.filter(slug=ACCESSORIES_SLUG).first()
    if parent and accessories:
        Product.objects.filter(category=accessories).update(category=parent)
        accessories.delete()
    Category.objects.filter(slug=HOLDER_SLUG).update(parent=None)


class Migration(migrations.Migration):
    dependencies = [
        ('catalog', '0011_keep_only_named_sheet_items'),
    ]

    operations = [
        migrations.RunPython(forwards, backwards),
    ]
