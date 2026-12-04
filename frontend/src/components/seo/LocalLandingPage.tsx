import type { Metadata } from "next";
import Link from "next/link";
import { FileText, MapPin, MessageCircle, Phone } from "lucide-react";
import Breadcrumbs from "@/components/storefront/Breadcrumbs";
import FaqAccordion from "@/components/FaqAccordion";
import { DEFAULT_OG_IMAGES } from "@/lib/seo";
import type { LocalPage } from "@/lib/localPages";

const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL || "https://theprintplanet.co.in";

export function localPageMetadata(page: LocalPage): Metadata {
  const url = `${SITE_URL}/${page.slug}`;
  return {
    title: page.title,
    description: page.description,
    alternates: { canonical: url },
    openGraph: {
      images: DEFAULT_OG_IMAGES,
      title: `${page.title} | The Print Planet`,
      description: page.description,
      url,
      siteName: "The Print Planet",
      type: "website",
    },
  };
}

export default function LocalLandingPage({ page }: { page: LocalPage }) {
  const url = `${SITE_URL}/${page.slug}`;
  // The business itself (address, GSTIN, hours) is described once in the root layout as #organization.
  const jsonLd = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "Service",
        "@id": `${url}#service`,
        name: page.h1,
        serviceType: page.serviceType,
        description: page.description,
        url,
        provider: { "@id": `${SITE_URL}/#organization` },
        areaServed: [
          { "@type": "City", name: "Bangalore" },
          { "@type": "Country", name: "India" },
        ],
      },
      {
        "@type": "FAQPage",
        "@id": `${url}#faq`,
        mainEntity: page.faqs.map((f) => ({
          "@type": "Question",
          name: f.question,
          acceptedAnswer: { "@type": "Answer", text: f.answer },
        })),
      },
      {
        "@type": "BreadcrumbList",
        "@id": `${url}#breadcrumb`,
        itemListElement: [
          { "@type": "ListItem", position: 1, name: "Home", item: SITE_URL },
          { "@type": "ListItem", position: 2, name: page.crumb, item: url },
        ],
      },
    ],
  };

  return (
    <div>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />

      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-3">
        <Breadcrumbs items={[{ label: page.crumb }]} />
      </div>

      <section className="bg-solid text-white py-14 sm:py-20 border-b border-white/10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6">
          <div className="max-w-3xl space-y-6">
            <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-fg/10 border border-white/15 text-xs font-semibold text-slate-200">
              <MapPin className="w-3.5 h-3.5 text-brand" />
              <span>Sunkadakatte, Bangalore • Pan-India dispatch</span>
            </div>
            <h1 className="text-3xl sm:text-5xl font-extrabold tracking-tight leading-tight">{page.h1}</h1>
            <p className="text-base sm:text-lg text-slate-300 leading-relaxed">{page.lead}</p>
            <div className="flex flex-wrap items-center gap-3 pt-2">
              <Link
                href="/quote"
                className="inline-flex items-center gap-2 bg-brand hover:bg-brand-hover text-on-brand font-bold px-5 py-3 rounded-md text-sm transition-all shadow-md active:scale-95"
              >
                <FileText className="w-4 h-4" />
                <span>Get a wholesale quote</span>
              </Link>
              <a
                href={`https://wa.me/919741808034?text=${encodeURIComponent(page.whatsappText)}`}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 bg-fg/10 hover:bg-fg/15 text-white font-semibold px-5 py-3 rounded-md text-sm border border-white/20 transition-all"
              >
                <MessageCircle className="w-4 h-4 text-emerald-400" />
                <span>WhatsApp us</span>
              </a>
            </div>
          </div>
        </div>
      </section>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-12 space-y-16">
        <section className="space-y-6">
          <h2 className="text-2xl sm:text-3xl font-extrabold text-fg tracking-tight">{page.productsHeading}</h2>
          <ul className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {page.products.map((p) => (
              <li key={p.slug}>
                <Link
                  href={`/products/${p.slug}`}
                  className="flex h-full items-center justify-between gap-3 bg-card border border-line rounded-lg px-4 py-3 text-sm font-semibold text-fg hover:border-brand transition-colors"
                >
                  <span>{p.name}</span>
                  <span aria-hidden="true" className="text-brand">&rarr;</span>
                </Link>
              </li>
            ))}
          </ul>
          <div className="flex flex-wrap gap-3">
            {page.categories.map((c) => (
              <Link key={c.href} href={c.href} className="text-sm font-bold text-fg underline decoration-brand underline-offset-4 hover:text-brand">
                {c.label}
              </Link>
            ))}
          </div>
        </section>

        <section className="space-y-6">
          <h2 className="text-2xl sm:text-3xl font-extrabold text-fg tracking-tight">{page.guideHeading}</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {page.guide.map((g) => (
              <div key={g.heading} className="bg-card border border-line rounded-lg p-6 space-y-2">
                <h3 className="text-lg font-bold text-fg">{g.heading}</h3>
                <p className="text-sm text-fg-2 leading-relaxed">{g.text}</p>
              </div>
            ))}
          </div>
        </section>

        <section className="space-y-6">
          <h2 className="text-2xl sm:text-3xl font-extrabold text-fg tracking-tight">Frequently asked questions</h2>
          <FaqAccordion items={page.faqs} />
        </section>

        <section className="space-y-4">
          <h2 className="text-xl font-bold text-fg">Related</h2>
          <ul className="flex flex-wrap gap-3">
            {page.related.map((r) => (
              <li key={r.href}>
                <Link href={r.href} className="inline-block bg-raise border border-line rounded-md px-3 py-2 text-sm font-medium text-fg hover:border-brand">
                  {r.label}
                </Link>
              </li>
            ))}
          </ul>
        </section>

        <section className="bg-solid text-white rounded-xl p-8 sm:p-12 flex flex-col md:flex-row items-center justify-between gap-6">
          <div className="space-y-2 max-w-xl">
            <h2 className="text-2xl sm:text-3xl font-bold tracking-tight">Send your list, get one quote</h2>
            <p className="text-sm text-slate-300">
              Tell us the items and quantities. We reply with a price and a GST invoice on confirmation.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-3 shrink-0">
            <Link href="/quote" className="bg-brand hover:bg-brand-hover text-on-brand font-bold px-6 py-3 rounded-md text-sm transition-all">
              Get a quote
            </Link>
            <a
              href="tel:+919741808034"
              className="bg-fg/10 hover:bg-fg/15 text-white font-semibold px-5 py-3 rounded-md text-sm border border-white/20 transition-all flex items-center gap-2"
            >
              <Phone className="w-4 h-4" />
              <span>Call +91 97418 08034</span>
            </a>
          </div>
        </section>
      </div>
    </div>
  );
}
