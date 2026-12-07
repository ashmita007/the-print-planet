import { NextResponse } from "next/server";
import { buildLlmsFullText } from "@/lib/llmsCatalogue";

// Generated from the live catalogue on each request (cached by the CDN), so AI assistants see every
// product with its current price. The DB is not reachable at build time.
export const dynamic = "force-dynamic";

export async function GET() {
  const content = await buildLlmsFullText();
  return new NextResponse(content, {
    status: 200,
    headers: {
      "Content-Type": "text/plain; charset=utf-8",
      "X-Robots-Tag": "all",
      "Cache-Control": "public, max-age=3600, s-maxage=3600, stale-while-revalidate=86400",
    },
  });
}
