import { NextResponse } from "next/server";
import { buildMerchantFeed } from "@/lib/merchantFeed";
import { getAllActiveProducts } from "@/lib/pricingTariff";

// Read by Google Merchant Center on its fetch schedule; built from the live catalogue so feed
// prices always match the product pages. The DB is not reachable at build time.
export const dynamic = "force-dynamic";

export async function GET() {
  const products = await getAllActiveProducts().catch(() => []);
  return new NextResponse(buildMerchantFeed(products), {
    status: products.length ? 200 : 503,
    headers: {
      "Content-Type": "application/xml; charset=utf-8",
      "X-Robots-Tag": "noindex",
      "Cache-Control": "public, max-age=3600, s-maxage=3600",
    },
  });
}
