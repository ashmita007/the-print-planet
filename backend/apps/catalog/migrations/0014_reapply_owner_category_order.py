"""
Re-run 0013: on the first deploy the boot-time seed_reference_data overwrote the PVC ID card
consumables category's name and order straight after 0013 ran. The seed is now create-only, so
running 0013's (idempotent) forwards again sticks.
"""
from importlib import import_module

from django.db import migrations

owner_order = import_module('apps.catalog.migrations.0013_owner_category_order_and_card_consumables')


class Migration(migrations.Migration):
    dependencies = [('catalog', '0013_owner_category_order_and_card_consumables')]
    operations = [migrations.RunPython(owner_order.forwards, migrations.RunPython.noop)]
