"""
Fuller product copy for the plain and customised M-fold lens envelopes, the shop's best sellers
(owner, 7 Dec 2026). Their text was still the one-line import copy from 0005; it is replaced only
while it is unchanged, so anything the owner has written since is kept. The copy states only what
the product is and how it is used: no sizes, paper weights or prices the owner has not given.
"""
from importlib import import_module

from django.db import migrations

sheet = import_module('apps.catalog.migrations.0005_sheet_catalogue_products')
USE = 'optical stores, lens labs and opticians'

COPY = {
    'lens-envelopes-m-fold-plain': (
        'Lens Envelopes (M Fold) - Plain',
        'Plain white M-fold lens envelopes for storing, sorting and handing over spectacle lenses in '
        'optical stores and lens labs. Bulk supply from Bengaluru.',
        """Plain M-fold envelopes are the everyday way to keep a pair of spectacle lenses safe between the lab, the fitting table and the counter. The folded paper sleeve holds the lenses flat, keeps them apart from other jobs, and gives you a clean surface to write the job details on.

Key features
• Folded paper sleeve that holds lenses flat and protected
• Plain white surface, easy to write on (patient name, power, order number)
• Light, stackable and quick to file by job
• Economical for daily use in high volumes

Uses
• Storing and sorting finished lenses in optical labs
• Dispatching lenses from the lab to optical shops
• Handing lenses over at the counter
• Keeping job details together with the lens

Need extra protection for coated lenses? See Lens Envelopes (M Fold) with Glassine. Want your shop name on every envelope? See Lens Envelopes (M Fold) - Customized.

Share the quantity you need to get a quote. Every order is billed on a GST invoice and ships from Bengaluru to anywhere in India.""",
    ),
    'lens-envelopes-m-fold-customized': (
        'Lens Envelopes (M Fold) - Customized',
        'M-fold lens envelopes printed with your optical shop name, logo and contact details, so '
        'every pair of lenses goes out branded. Bulk printing from Bengaluru.',
        """Customised M-fold lens envelopes carry your optical shop's name, logo and contact details on every pair of lenses you hand over. They protect the lenses like a plain envelope and keep your brand in the customer's hands long after the sale.

What we print
• Shop or lab name and logo
• Address, phone number, WhatsApp and website
• Space for patient name, lens power and order number
• Your brand colours

Key features
• Folded paper sleeve that holds lenses flat and protected
• Writable areas for job details
• Free digital proof before printing

Uses
• Handing finished lenses to customers at the counter
• Dispatching lenses from the lab to partner optical shops
• Branding for optical chains, labs and lens distributors

Send your logo and the quantity you need on WhatsApp or by email to get a quote and a free proof. Every order is billed on a GST invoice and ships from Bengaluru to anywhere in India.""",
    ),
}


def forwards(apps, schema_editor):
    Product = apps.get_model('catalog', 'Product')
    for slug, (name, short, description) in COPY.items():
        product = Product.objects.filter(slug=slug).first()
        if product is None:
            continue
        _, imported_description = sheet._copy(name, USE, False)
        if product.description.strip() != imported_description:
            continue
        Product.objects.filter(pk=product.pk).update(short_description=short, description=description)


class Migration(migrations.Migration):
    dependencies = [('catalog', '0015_wenlin_card_consumables_and_featured_m_fold')]
    operations = [migrations.RunPython(forwards, migrations.RunPython.noop)]
