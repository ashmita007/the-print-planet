"""
Replace product photos with new images from a folder of "<product-slug>.<png|jpg|webp>" files.

A product can have several photos: "<slug>-1.png", "<slug>-2.png" and so on, shown in that
order with the first as the main photo. A file whose whole name is a product slug wins over
the numbered reading, so slugs that end in a number (a3-digital-sheets-320-80) still match.

For each product the new images are saved first (WebP plus sized copies, see local_images),
then its old image rows are deleted and their files on this server's disk removed. A product
whose new files cannot all be read keeps its old photos.
"""
import os
import re
from pathlib import Path

from django.conf import settings
from django.core.files.storage import default_storage
from django.core.management.base import BaseCommand, CommandError
from django.db import transaction
from PIL import Image

from apps.catalog.local_images import SIZES, save_product_image
from apps.catalog.models import Product, ProductImage

EXTENSIONS = ('.png', '.jpg', '.jpeg', '.webp')
NUMBERED = re.compile(r'^(.+)-(\d+)$')


def local_media_name(url):
    """The storage name for an image URL on this server, or '' for anything hosted elsewhere."""
    prefix = f'{settings.FRONTEND_URL}{settings.MEDIA_URL}'
    if settings.FRONTEND_URL and url.startswith(prefix):
        return url[len(prefix):]
    if url.startswith(settings.MEDIA_URL):
        return url[len(settings.MEDIA_URL):]
    return ''


def delete_local_files(url):
    name = local_media_name(url)
    if not name or '..' in name:
        return
    names = [name]
    if name.endswith('.webp'):
        names += [f'{name[:-5]}.w{width}.webp' for width in SIZES]
    for n in names:
        if default_storage.exists(n):
            default_storage.delete(n)


class Command(BaseCommand):
    help = 'Replace product photos with the images in a folder named by product slug.'

    def add_arguments(self, parser):
        parser.add_argument('folder')
        parser.add_argument('--dry-run', action='store_true')

    def handle(self, folder, **options):
        if not settings.FRONTEND_URL:
            raise CommandError('Set FRONTEND_URL or NEXT_PUBLIC_SITE_URL so image URLs are absolute.')
        root = Path(folder)
        if not root.is_dir():
            raise CommandError(f'{folder} is not a folder.')
        paths = [p for p in sorted(root.iterdir()) if p.suffix.lower() in EXTENSIONS]
        numbered = {p.stem: NUMBERED.match(p.stem) for p in paths}
        candidates = {p.stem for p in paths} | {m.group(1) for m in numbered.values() if m}
        known = set(Product.objects.filter(slug__in=candidates).values_list('slug', flat=True))
        files = {}
        for path in paths:
            match = numbered[path.stem]
            if path.stem in known and match and match.group(1) in known:
                self.stdout.write(self.style.WARNING(
                    f'  {path.name} goes to product {path.stem}, not photo {match.group(2)} of {match.group(1)}'))
            if path.stem in known or not match or match.group(1) not in known:
                slug, order = path.stem, 0
            else:
                slug, order = match.group(1), int(match.group(2))
            group = files.setdefault(slug, {})
            if order in group:
                raise CommandError(f'Two images for {slug} at position {order}: {group[order].name} and {path.name}.')
            group[order] = path
        products = {p.slug: p for p in Product.objects.filter(slug__in=files)}
        unknown = sorted(set(files) - set(products))
        self.stdout.write(f'{len(products)} products to update, {len(unknown)} files match no product.')
        for slug in unknown:
            self.stdout.write(self.style.WARNING(f'  no product: {slug}'))
        if options['dry_run']:
            return

        replaced = failed = 0
        for slug, product in sorted(products.items()):
            ordered = [files[slug][k] for k in sorted(files[slug])]
            urls = []
            try:
                for path in ordered:
                    urls.append(save_product_image(path.read_bytes(), f'{slug[:80]}-{os.urandom(3).hex()}'))
            except (OSError, ValueError, SyntaxError, Image.DecompressionBombError) as exc:
                failed += 1
                for url in urls:
                    delete_local_files(url)
                self.stdout.write(self.style.WARNING(f'  kept old photo for {slug}: {exc}'))
                continue
            try:
                with transaction.atomic():
                    old = list(product.images.all())
                    for position, url in enumerate(urls):
                        alt = product.name if position == 0 else f'{product.name} - photo {position + 1}'
                        ProductImage.objects.create(product=product, secure_url=url, alt_text=alt[:255],
                                                    display_order=position, is_primary=position == 0)
                    ProductImage.objects.filter(pk__in=[i.pk for i in old]).delete()
            except BaseException:
                # The rows were rolled back, so the new files are unreferenced.
                for url in urls:
                    delete_local_files(url)
                raise
            for image in old:
                try:
                    delete_local_files(image.secure_url)
                except OSError as exc:
                    self.stdout.write(self.style.WARNING(f'  could not delete old file {image.secure_url}: {exc}'))
            replaced += 1

        style = self.style.SUCCESS if not failed else self.style.WARNING
        self.stdout.write(style(f'Replaced photos for {replaced} products, {failed} kept their old photo.'))
