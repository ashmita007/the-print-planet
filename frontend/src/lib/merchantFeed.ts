import { formatProductName } from "@/lib/formatters";
import { productSummary } from "@/lib/productCopy";
import type { Product } from "@/lib/types";

const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL || "https://theprintplanet.co.in";

// XML 1.0 forbids most control characters; one stray byte in a description would invalidate the feed.
const stripControl = (value: string) => value.replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g, "");

const plainText = (value: string) => stripControl(value.replace(/<[^>]*>/g, " ")).replace(/\s+/g, " ").trim();

const escapeXml = (value: string) =>
  stripControl(value).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/'/g, "&apos;");

const absolute = (url: string) => (/^https?:\/\//.test(url) ? url : `${SITE_URL}${url.startsWith("/") ? "" : "/"}${url}`);

/**
 * Google Merchant Center product feed (RSS 2.0, g: namespace) for free listings in India.
 * Only products with a visible price and a photo qualify: Merchant Center rejects items without either.
 */
export function buildMerchantFeed(products: Product[]): string {
  const items = products
    .filter((p) => Number(p.price) > 0 && p.price_visibility !== false && p.primary_image?.secure_url && p.is_active !== false)
    .map((p) => {
      const fields: [string, string][] = [
        ["g:id", p.sku || String(p.id)],
        ["g:title", formatProductName(p.name).slice(0, 150)],
        ["g:description", plainText(productSummary(p)).slice(0, 5000)],
        ["g:link", `${SITE_URL}/products/${p.slug}`],
        ["g:image_link", absolute(p.primary_image!.secure_url)],
        ["g:availability", "in_stock"],
        ["g:condition", "new"],
        ["g:price", `${Number(p.price).toFixed(2)} ${p.currency || "INR"}`],
        ["g:brand", "The Print Planet"],
        ["g:identifier_exists", "no"],
        ["g:product_type", p.category?.name || ""],
      ];
      const body = fields
        .filter(([, v]) => v)
        .map(([k, v]) => `      <${k}>${escapeXml(v)}</${k}>`)
        .join("\n");
      return `    <item>\n${body}\n    </item>`;
    });

  return `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:g="http://base.google.com/ns/1.0">
  <channel>
    <title>The Print Planet</title>
    <link>${SITE_URL}</link>
    <description>Wholesale ID card, lanyard, lens packaging and printing supplies from Bengaluru, India</description>
${items.join("\n")}
  </channel>
</rss>
`;
}
