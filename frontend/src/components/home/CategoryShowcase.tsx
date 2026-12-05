import React from "react";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { getProducts } from "@/lib/api";
import { formatProductName, getProductImageUrl } from "@/lib/formatters";

// The owner's seven product families, in the order they want them shown everywhere.
const FAMILIES = [
  {
    slug: "pvc-and-smart-cards",
    title: "PVC and smart cards",
    blurb: "CR-80 PVC cards and RFID, NFC and proximity cards for ID, access and membership.",
  },
  {
    slug: "lens-packaging-products",
    title: "Lens packaging",
    blurb: "M-fold lens envelopes, plain, printed or with glassine, plus optical bags and pouches.",
  },
  {
    slug: "lens-cleaning-solutions",
    title: "Lens cleaning",
    blurb: "Lens wipes, cleaning sprays, anti-fog solutions, microfiber cloths and cleaning kits.",
  },
  {
    slug: "id-card-accessories",
    title: "ID card accessories",
    blurb: "Lanyards, ID card holders, clips, hooks, reels and straps for staff, schools and events.",
  },
  {
    slug: "id-card-printers-and-consumables",
    title: "ID card printers",
    blurb: "Direct-to-card and retransfer card printers, encoders, software and support.",
  },
  {
    slug: "pvc-id-card-consumable",
    title: "PVC ID card consumables",
    blurb: "Overlays, PVC core sheets, printer ribbons, blank cards, cleaning kits and pouches.",
  },
  {
    slug: "commercial-printing-solutions",
    title: "Commercial printing",
    blurb: "Offset and digital printing with lamination, foiling, die-cutting and binding.",
  },
];

/** The product families as a static grid: real photo, count, three products and a shop link. */
export default async function CategoryShowcase() {
  const families = await Promise.all(
    FAMILIES.map(async (family) => {
      const data = await getProducts({ category: family.slug, page: 1, page_size: 6 });
      const results = data?.results ?? [];
      return {
        ...family,
        count: data?.count ?? results.length,
        image: getProductImageUrl(results[0]),
        products: results.slice(0, 3),
      };
    })
  );

  return (
    <section aria-labelledby="families-heading" className="max-w-7xl mx-auto px-4 sm:px-6 mt-12 sm:mt-16">
      <h2 id="families-heading" className="text-3xl sm:text-4xl font-extrabold text-fg tracking-tight">
        Shop by product family
      </h2>
      <p className="mt-2 text-sm sm:text-base text-fg-2 max-w-2xl">
        Everything an ID card desk runs on, factory direct from Bengaluru.
      </p>

      <ul className="mt-8 grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4 sm:gap-5">
        {families.map((family) => (
          <li
            key={family.slug}
            className="m-card group relative flex flex-col bg-card border border-line rounded-lg overflow-hidden"
          >
            <div className="relative aspect-[4/3] bg-photo overflow-hidden">
              {family.image && (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={family.image}
                  alt={`${family.title} from The Print Planet, Bengaluru`}
                  loading="lazy"
                  className="m-zoom-img absolute inset-0 w-full h-full object-contain p-5 mix-blend-multiply"
                />
              )}
            </div>

            <div className="flex flex-col flex-1 p-4 sm:p-5">
              <div className="flex items-baseline justify-between gap-3">
                <h3 className="text-lg font-bold text-fg">{family.title}</h3>
                <span className="text-xs font-semibold text-fg-2 tabular-nums shrink-0">{family.count} products</span>
              </div>
              <p className="mt-2 text-sm text-fg-2 leading-relaxed">{family.blurb}</p>

              {family.products.length > 0 && (
                <ul className="mt-4 border-t border-line">
                  {family.products.map((product) => (
                    <li key={product.slug} className="border-b border-line">
                      <Link
                        href={`/products/${product.slug}`}
                        className="relative z-10 flex items-center min-h-11 text-[13px] font-semibold text-fg hover:text-brand transition-colors"
                      >
                        <span className="line-clamp-1">{formatProductName(product.name)}</span>
                      </Link>
                    </li>
                  ))}
                </ul>
              )}

              {/* This link stretches over the whole card; the product links sit above it. */}
              <Link
                href={`/categories/${family.slug}`}
                className="mt-auto pt-4 inline-flex items-center gap-1.5 text-sm font-bold text-fg group-hover:text-brand transition-colors after:absolute after:inset-0 after:content-[''] focus-visible:outline-none focus-visible:after:ring-2 focus-visible:after:ring-fg/50 focus-visible:after:rounded-lg"
              >
                Shop {family.title.toLowerCase()}
                <ArrowRight className="w-4 h-4" aria-hidden="true" />
              </Link>
            </div>
          </li>
        ))}
      </ul>
    </section>
  );
}
