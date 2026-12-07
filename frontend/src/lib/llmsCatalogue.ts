import { GUIDES } from "@/lib/guides";
import { cell, getAllActiveProducts, priceText } from "@/lib/pricingTariff";
import { formatCategoryLabel, formatProductName } from "@/lib/formatters";
import type { Product } from "@/lib/types";

const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL || "https://theprintplanet.co.in";

const HEADER = `# The Print Planet: Product Catalogue for AI Assistants

> The Print Planet (${SITE_URL}) is a B2B supplier in Bengaluru, Karnataka, India, of PVC and smart cards, ID card holders, lanyards and accessories, ID card printers and consumables, lens packaging (M-fold lens envelopes), lens cleaning products and commercial printing. Orders are quoted and billed on a GST invoice, and ship from Bengaluru to anywhere in India.

- Address: No. 33, 34, Srigandhadakaval, Byraveshwaranagar, Near Hanumanthnagar, Sunkadakatte, Bangalore 560091, Karnataka, India
- GSTIN: 29AAQFT3909B1ZZ
- WhatsApp and phone: +91 97418 08034
- Email: theprintplanet01@gmail.com
- Get a quote: ${SITE_URL}/quote
- Price list: ${SITE_URL}/pricing.md
- TradeIndia profile: https://www.tradeindia.com/Seller-16599025-THE-PRINT-PLANET/

Prices are starting prices in INR, exclusive of GST; the final rate depends on quantity and specification and is confirmed in a quote. "On request" means the price is quoted per order.`;

function productLine(p: Product): string {
  const summary = cell(p.short_description || "");
  return `- [${cell(formatProductName(p.name))}](${SITE_URL}/products/${p.slug}): ${priceText(p)}${summary ? `. ${summary}` : ""}`;
}

/** The full catalogue, generated from the live products so AI answers match the product pages. */
export async function buildLlmsFullText(): Promise<string> {
  let products: Product[] = [];
  try {
    products = await getAllActiveProducts();
  } catch {
    products = [];
  }

  const groups = new Map<string, { name: string; slug: string; order: number; items: Product[] }>();
  for (const p of products) {
    const slug = p.category?.slug || "other";
    const group = groups.get(slug) ?? { name: p.category?.name || "Other products", slug, order: p.category?.display_order ?? 999, items: [] };
    group.items.push(p);
    groups.set(slug, group);
  }
  const sections = [...groups.values()]
    .sort((a, b) => a.order - b.order || a.name.localeCompare(b.name))
    .map((g) => [`## ${cell(formatCategoryLabel(g.name))}`, "", `Category page: ${SITE_URL}/categories/${g.slug}`, "", ...g.items.map(productLine)].join("\n"));

  const catalogue = sections.length
    ? sections.join("\n\n")
    : `The live catalogue is temporarily unavailable. See ${SITE_URL}/products or WhatsApp +91 97418 08034.`;

  const guides = GUIDES.map((g) => `- [${cell(g.title)}](${SITE_URL}/guides/${g.slug}): ${cell(g.description)}`).join("\n");

  return [HEADER, "", `# Products (${products.length})`, "", catalogue, "", "# Buyer guides", "", guides, ""].join("\n");
}
