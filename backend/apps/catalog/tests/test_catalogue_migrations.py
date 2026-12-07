import os
from importlib import import_module

from django.apps import apps
from django.test import TestCase

from apps.catalog.models import Category, Product, ProductImage

sheet = import_module('apps.catalog.migrations.0005_sheet_catalogue_products')
ai_images = import_module('apps.catalog.migrations.0006_ai_product_images')


class SheetCatalogueMigrationTests(TestCase):
    def test_creates_sheet_categories_and_quote_only_products(self):
        sheet.forwards(apps, None)

        lanyards = Category.objects.get(slug='lanyards')
        self.assertEqual(lanyards.parent.slug, 'id-card-accessories')
        self.assertEqual(lanyards.name, 'LANYARDS')

        wipes = Product.objects.get(slug='pre-moistened-lens-wipes')
        self.assertEqual(wipes.category.slug, 'lens-cleaning-solutions')
        self.assertIsNone(wipes.price)
        self.assertIsNone(wipes.minimum_order_quantity)
        self.assertIn('supplied by The Print Planet', wipes.short_description)
        self.assertIn('Spot UV by The Print Planet', Product.objects.get(slug='spot-uv').short_description)

    def test_skips_products_whose_category_is_missing(self):
        sheet.forwards(apps, None)
        # id-card-holder is not created by the migration, so its products are skipped here.
        self.assertFalse(Product.objects.filter(slug='vertical-card-holders').exists())

    def test_rerun_keeps_owner_edits_and_adds_no_duplicates(self):
        sheet.forwards(apps, None)
        Product.objects.filter(slug='business-cards').update(name='Owner Edited Name', price=500)
        count = Product.objects.count()

        sheet.forwards(apps, None)

        self.assertEqual(Product.objects.count(), count)
        edited = Product.objects.get(slug='business-cards')
        self.assertEqual(edited.name, 'Owner Edited Name')
        self.assertEqual(edited.price, 500)


class AiProductImagesMigrationTests(TestCase):
    def test_replaces_old_images_with_one_new_primary_and_is_idempotent(self):
        slug, url = next(iter(ai_images.IMAGES.items()))
        category = Category.objects.create(name='Holders', slug='holders-test')
        product = Product.objects.create(name='Holder', slug=slug, sku='SKU-AI-1', category=category)
        ProductImage.objects.create(product=product, secure_url='https://old.example/a.jpg', is_primary=True)
        ProductImage.objects.create(product=product, secure_url='https://old.example/b.jpg')

        ai_images.forwards(apps, None)
        ai_images.forwards(apps, None)

        images = list(product.images.all())
        self.assertEqual(len(images), 1)
        self.assertEqual(images[0].secure_url, url)
        self.assertTrue(images[0].is_primary)
        self.assertEqual(images[0].cloudinary_public_id, f'the_print_planet/products-ai/{slug}')


remove_unlisted = import_module('apps.catalog.migrations.0007_remove_products_not_in_sheet')
remove_old_holders = import_module('apps.catalog.migrations.0009_remove_old_holders_and_cards')
named_only = import_module('apps.catalog.migrations.0011_keep_only_named_sheet_items')


class RemoveProductsNotInSheetMigrationTests(TestCase):
    def test_removes_unlisted_products_and_their_empty_categories_only(self):
        sample = Category.objects.create(name='Sample Kit', slug='sample-kit')
        gumming = Category.objects.create(name='Gumming', slug='gumming-roll-for-sticker-card')
        holders = Category.objects.create(name='Holders', slug='aluminium-metal-holder')
        removed = Product.objects.create(name='Sample Kit Holder', slug='sample-kit-holder', sku='S-1', category=sample)
        ProductImage.objects.create(product=removed, secure_url='https://old.example/s.jpg', is_primary=True)
        Product.objects.create(name='Gpps', slug='gpps', sku='S-2', category=holders)
        Product.objects.create(name='Sensui', slug='sensui-12-inch-x-50-mitter-roll', sku='S-3', category=gumming)
        # An owner-added product keeps its category alive.
        Product.objects.create(name='New Gumming Roll', slug='new-gumming-roll', sku='S-4', category=gumming)
        kept = Product.objects.create(name='Gold Vertical', slug='gold-vertical-aluminium-holder', sku='S-5', category=holders)

        remove_unlisted.forwards(apps, None)
        remove_unlisted.forwards(apps, None)

        self.assertFalse(Product.objects.filter(slug__in=remove_unlisted.REMOVED_PRODUCT_SLUGS).exists())
        self.assertFalse(ProductImage.objects.filter(secure_url='https://old.example/s.jpg').exists())
        self.assertFalse(Category.objects.filter(slug='sample-kit').exists())
        self.assertTrue(Category.objects.filter(slug='gumming-roll-for-sticker-card').exists())
        self.assertTrue(Product.objects.filter(pk=kept.pk).exists())


class SeedReferenceDataTests(TestCase):
    def test_seed_does_not_recreate_removed_categories(self):
        from django.core.management import call_command

        call_command('seed_reference_data', stdout=open(os.devnull, 'w'))

        for migration in (remove_unlisted, remove_old_holders, named_only):
            self.assertFalse(Category.objects.filter(slug__in=migration.EMPTIED_CATEGORY_SLUGS).exists())
            self.assertFalse(Product.objects.filter(slug__in=migration.REMOVED_PRODUCT_SLUGS).exists())

    def test_seed_keeps_owner_category_name_and_order(self):
        from django.core.management import call_command

        from pathlib import Path
        from unittest import mock

        Category.objects.update_or_create(
            slug='pvc-id-card-consumable', defaults={'name': 'PVC ID CARD CONSUMABLES', 'display_order': 600}
        )
        seed_json = Path(__file__).resolve().parents[4] / 'data' / 'reference-products.json'
        with mock.patch(
            'apps.catalog.management.commands.seed_reference_data.reference_json_path', return_value=seed_json
        ):
            call_command('seed_reference_data', '--categories-only', stdout=open(os.devnull, 'w'))
        cat = Category.objects.get(slug='pvc-id-card-consumable')
        self.assertEqual((cat.name, cat.display_order), ('PVC ID CARD CONSUMABLES', 600))


class RemoveOldHoldersAndCardsMigrationTests(TestCase):
    def test_removes_old_models_and_keeps_sheet_items(self):
        parent, _ = Category.objects.get_or_create(slug='id-card-holder', defaults={'name': 'ID Card Holder'})
        executive, _ = Category.objects.update_or_create(
            slug='executive-pvc-id-card-holder', defaults={'name': 'Executive', 'parent': parent},
        )
        cards, _ = Category.objects.get_or_create(slug='pvc-and-smart-cards', defaults={'name': 'Cards'})
        Product.objects.create(name='EH-T', slug='eh-t-executive-pvc-id-card-holder', sku='H-1', category=executive)
        Product.objects.create(name='MIFARE', slug='mifare-1k-classic-rfid-iso-smart-cards', sku='H-2', category=cards)
        sheet_holder = Product.objects.create(name='Vertical', slug='vertical-card-holders', sku='H-3', category=parent)
        sheet_card = Product.objects.create(name='RFID and NFC Cards', slug='rfid-and-nfc-cards', sku='H-4', category=cards)

        remove_old_holders.forwards(apps, None)

        self.assertFalse(Product.objects.filter(slug__in=remove_old_holders.REMOVED_PRODUCT_SLUGS).exists())
        self.assertFalse(Category.objects.filter(slug='executive-pvc-id-card-holder').exists())
        self.assertTrue(Category.objects.filter(slug='id-card-holder').exists())
        self.assertEqual(Product.objects.filter(pk__in=[sheet_holder.pk, sheet_card.pk]).count(), 2)


class KeepOnlyNamedSheetItemsMigrationTests(TestCase):
    def test_removes_blanket_group_products_and_emptied_parent_categories(self):
        machines, _ = Category.objects.update_or_create(slug='machines', defaults={'name': 'Machines'})
        id_machines, _ = Category.objects.update_or_create(
            slug='id-card-manufacturing-machines', defaults={'name': 'ID Machines', 'parent': machines},
        )
        consumables, _ = Category.objects.get_or_create(slug='pvc-id-card-consumable', defaults={'name': 'Consumables'})
        core, _ = Category.objects.update_or_create(
            slug='pvc-core-sheets-for-id-card-printing', defaults={'name': 'Core sheets', 'parent': consumables},
        )
        Product.objects.create(
            name='DCT150', slug='dct150-a4-pvc-card-making-fusing-machine', sku='M-1', category=id_machines,
        )
        named_sheet = Product.objects.create(
            name='PVC Core Sheet', slug='pvc-core-sheet-483-x-305-x-032-mm', sku='M-2', category=core,
        )

        named_only.forwards(apps, None)

        self.assertFalse(Product.objects.filter(slug='dct150-a4-pvc-card-making-fusing-machine').exists())
        self.assertFalse(Category.objects.filter(slug__in=['machines', 'id-card-manufacturing-machines']).exists())
        self.assertTrue(Product.objects.filter(pk=named_sheet.pk).exists())
        self.assertEqual(Category.objects.filter(slug__in=['pvc-id-card-consumable', core.slug]).count(), 2)


group_accessories = import_module('apps.catalog.migrations.0012_group_id_card_accessories_like_sheet')


class GroupIdCardAccessoriesMigrationTests(TestCase):
    def setUp(self):
        # Migrations 0005 and 0012 already built this layout in the test database; start flat.
        Product.objects.filter(slug__in=group_accessories.ACCESSORY_PRODUCT_SLUGS).delete()
        Category.objects.filter(slug='accessories').delete()

    def test_nests_holders_and_accessories_under_id_card_accessories(self):
        parent, _ = Category.objects.update_or_create(
            slug='id-card-accessories', defaults={'name': 'ID Card Accessories', 'parent': None},
        )
        holders, _ = Category.objects.update_or_create(
            slug='id-card-holder', defaults={'name': 'ID Card Holder', 'parent': None},
        )
        lanyards, _ = Category.objects.update_or_create(
            slug='lanyards', defaults={'name': 'Lanyards', 'parent': parent},
        )
        clip = Product.objects.create(name='Badge Clips', slug='badge-clips', sku='A-1', category=parent)
        lanyard = Product.objects.create(name='Nylon', slug='nylon-lanyards', sku='A-2', category=lanyards)
        holder = Product.objects.create(name='Vertical', slug='vertical-card-holders', sku='A-3', category=holders)

        group_accessories.forwards(apps, None)
        group_accessories.forwards(apps, None)

        holders.refresh_from_db()
        accessories = Category.objects.get(slug='accessories')
        self.assertEqual(holders.parent_id, parent.pk)
        self.assertEqual(accessories.parent_id, parent.pk)
        self.assertEqual(Product.objects.get(pk=clip.pk).category_id, accessories.pk)
        self.assertEqual(Product.objects.get(pk=lanyard.pk).category_id, lanyards.pk)
        self.assertEqual(Product.objects.get(pk=holder.pk).category_id, holders.pk)
        self.assertEqual(
            set(parent.subcategories.values_list('slug', flat=True)), {'lanyards', 'id-card-holder', 'accessories'},
        )

    def test_backwards_restores_flat_layout(self):
        parent, _ = Category.objects.update_or_create(
            slug='id-card-accessories', defaults={'name': 'ID Card Accessories', 'parent': None},
        )
        holders, _ = Category.objects.update_or_create(
            slug='id-card-holder', defaults={'name': 'ID Card Holder', 'parent': None},
        )
        clip = Product.objects.create(name='Badge Clips', slug='badge-clips', sku='A-1', category=parent)

        group_accessories.forwards(apps, None)
        group_accessories.backwards(apps, None)

        holders.refresh_from_db()
        self.assertIsNone(holders.parent_id)
        self.assertFalse(Category.objects.filter(slug='accessories').exists())
        self.assertEqual(Product.objects.get(pk=clip.pk).category_id, parent.pk)


owner_order = import_module('apps.catalog.migrations.0013_owner_category_order_and_card_consumables')


class OwnerCategoryOrderMigrationTests(TestCase):
    def setUp(self):
        Product.objects.all().delete()
        Category.objects.all().delete()
        self.cards = Category.objects.create(name='Cards', slug='pvc-and-smart-cards', display_order=9)
        self.printers = Category.objects.create(name='Printers', slug='id-card-printers-and-consumables', display_order=1)
        self.consumables = Category.objects.create(name='PVC ID CARD CONSUMABLE', slug='pvc-id-card-consumable', display_order=0)
        self.sheets = Category.objects.create(name='Sheets', slug='pvc-sheets', parent=self.consumables)
        self.ribbons = Product.objects.create(name='Ribbons', slug='card-printer-ribbons-and-consumables', sku='R1', category=self.printers)
        self.printer = Product.objects.create(name='Printer', slug='direct-to-card-printers', sku='P1', category=self.printers)
        # Already moved by the owner elsewhere: must stay where it is.
        self.overlays = Product.objects.create(name='Overlays', slug='holographic-overlays', sku='H1', category=self.cards)

    def test_orders_categories_and_moves_only_consumables(self):
        owner_order.forwards(apps, None)
        owner_order.forwards(apps, None)  # rerun changes nothing

        order = list(Category.objects.filter(parent=None).order_by('display_order').values_list('slug', flat=True))
        self.assertEqual(order, ['pvc-and-smart-cards', 'id-card-printers-and-consumables', 'pvc-id-card-consumable'])
        self.sheets.refresh_from_db()
        self.assertEqual(self.sheets.display_order, 601)  # right after its parent (600)
        self.assertEqual(Category.objects.get(pk=self.consumables.pk).name, 'PVC ID CARD CONSUMABLES')
        self.assertEqual(Product.objects.get(pk=self.ribbons.pk).category_id, self.consumables.pk)
        self.assertEqual(Product.objects.get(pk=self.printer.pk).category_id, self.printers.pk)
        self.assertEqual(Product.objects.get(pk=self.overlays.pk).category_id, self.cards.pk)

    def test_skips_missing_categories_and_products(self):
        self.consumables.delete()  # cascades to its subcategory
        owner_order.forwards(apps, None)
        self.assertEqual(Product.objects.get(pk=self.ribbons.pk).category_id, self.printers.pk)
        self.assertEqual(Category.objects.get(pk=self.cards.pk).display_order, 100)


wenlin_consumables = import_module('apps.catalog.migrations.0015_wenlin_card_consumables_and_featured_m_fold')


class WenlinConsumablesMigrationTests(TestCase):
    def setUp(self):
        self.consumables, _ = Category.objects.get_or_create(
            slug='pvc-id-card-consumable', defaults={'name': 'Consumables'},
        )
        lens, _ = Category.objects.get_or_create(slug='lens-packaging-products', defaults={'name': 'Lens'})
        Product.objects.filter(slug__in=wenlin_consumables.PRODUCTS).delete()
        Product.objects.filter(slug='lens-envelopes-m-fold-plain').delete()
        self.plain = Product.objects.create(
            name='M Fold Plain', slug='lens-envelopes-m-fold-plain', sku='SKU-MF-1', category=lens,
            display_order=5,
        )

    def test_adds_quote_only_consumables_and_features_m_fold(self):
        wenlin_consumables.forwards(apps, None)

        pad = Product.objects.get(slug='silicone-laminating-pad')
        self.assertEqual(pad.category, self.consumables)
        self.assertIsNone(pad.price)
        self.assertEqual(
            Product.objects.filter(slug__in=wenlin_consumables.PRODUCTS, category=self.consumables).count(), 3,
        )
        self.plain.refresh_from_db()
        self.assertTrue(self.plain.is_featured)
        self.assertEqual(self.plain.display_order, 0)

    def test_rerun_keeps_owner_edits(self):
        wenlin_consumables.forwards(apps, None)
        Product.objects.filter(slug='woolen-laminating-pad').update(name='Owner Name', price=250)

        wenlin_consumables.forwards(apps, None)

        pad = Product.objects.get(slug='woolen-laminating-pad')
        self.assertEqual((pad.name, pad.price), ('Owner Name', 250))
        self.assertEqual(Product.objects.filter(slug='woolen-laminating-pad').count(), 1)


m_fold_copy = import_module('apps.catalog.migrations.0016_m_fold_envelope_copy')


class MFoldCopyMigrationTests(TestCase):
    def setUp(self):
        lens, _ = Category.objects.get_or_create(slug='lens-packaging-products', defaults={'name': 'Lens'})
        Product.objects.filter(slug__in=m_fold_copy.COPY).delete()
        _, imported = sheet._copy('Lens Envelopes (M Fold) - Plain', m_fold_copy.USE, False)
        self.plain = Product.objects.create(
            name='Lens Envelopes (M Fold) - Plain', slug='lens-envelopes-m-fold-plain', sku='SKU-MF-P',
            category=lens, description=imported,
        )
        self.custom = Product.objects.create(
            name='Lens Envelopes (M Fold) - Customized', slug='lens-envelopes-m-fold-customized',
            sku='SKU-MF-C', category=lens, description='Owner wrote this.',
        )

    def test_replaces_only_untouched_import_copy(self):
        m_fold_copy.forwards(apps, None)

        self.plain.refresh_from_db()
        self.custom.refresh_from_db()
        self.assertIn('Key features', self.plain.description)
        self.assertEqual(self.custom.description, 'Owner wrote this.')


market_prices = import_module('apps.catalog.migrations.0017_market_starting_prices')


class MarketPricesMigrationTests(TestCase):
    def test_fills_missing_prices_only(self):
        cat, _ = Category.objects.get_or_create(slug='accessories', defaults={'name': 'Accessories'})
        Product.objects.filter(slug__in=['badge-clips', 'metal-hooks']).delete()
        clips = Product.objects.create(name='Badge Clips', slug='badge-clips', sku='SKU-BC', category=cat)
        hooks = Product.objects.create(name='Metal Hooks', slug='metal-hooks', sku='SKU-MH', category=cat, price=9)

        market_prices.forwards(apps, None)

        clips.refresh_from_db()
        hooks.refresh_from_db()
        self.assertEqual(clips.price, 2)
        self.assertEqual(clips.price_display, 'From ₹2 / piece + GST')
        self.assertEqual(hooks.price, 9)
