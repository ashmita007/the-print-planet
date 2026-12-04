import React from "react";
import Link from "next/link";
import Image from "next/image";
import { Phone, Mail, MapPin, MessageCircle } from "lucide-react";
import { Category, SiteSettings } from "@/lib/types";
import { LOCAL_PAGES } from "@/lib/localPages";

// Light-ink logo for the black footer (same file as the header uses).
const CDN_LOGO_URL = process.env.NEXT_PUBLIC_LOGO_DARK_URL || "/logo-dark.webp";

interface FooterProps {
  categories?: Category[];
  settings?: SiteSettings;
}

const SHOP_LINKS = [
  { href: "/categories/lanyards", label: "Lanyards" },
  { href: "/categories/id-card-holder", label: "ID card holders" },
  { href: "/categories/pvc-id-card-consumable", label: "PVC card sheets" },
  { href: "/categories/pvc-and-smart-cards", label: "RFID cards" },
  { href: "/products", label: "All products" },
];

const COMPANY_LINKS = [
  { href: "/about", label: "About" },
  { href: "/contact", label: "Contact" },
  { href: "/corporate", label: "Bulk orders" },
  { href: "/pricing", label: "Wholesale Tariff" },
  { href: "/guides", label: "Buyer guides" },
  { href: "/faq", label: "Technical FAQ & Guide" },
];

// Folded under "More links" so the column stays short; still in the HTML for crawlers.
const MORE_LINKS = [
  { href: "/pvc-card-manufacturer-bangalore", label: "PVC Cards Bangalore" },
  { href: "/lanyard-manufacturer-bangalore", label: "Lanyards Bangalore" },
  { href: "/pvc-cards-wholesale-india", label: "PVC Cards Wholesale India" },
  ...LOCAL_PAGES.map((p) => ({ href: `/${p.slug}`, label: p.crumb })),
  { href: "/services", label: "Services" },
  { href: "/industries", label: "Industries" },
  { href: "/gallery", label: "Gallery" },
];

type FooterLink = { href: string; label: string };

function FooterLinks({ title, links, more }: { title: string; links: FooterLink[]; more?: FooterLink[] }) {
  return (
    <div>
      <p className="text-xs font-bold text-white mb-3.5">{title}</p>
      <LinkList links={links} />
      {more && more.length > 0 && (
        <details className="group mt-2.5">
          <summary className="cursor-pointer list-none text-sm font-semibold text-brand hover:text-white transition-colors [&::-webkit-details-marker]:hidden">
            <span className="group-open:hidden">More links</span>
            <span className="hidden group-open:inline">Fewer links</span>
          </summary>
          <div className="mt-2.5">
            <LinkList links={more} />
          </div>
        </details>
      )}
    </div>
  );
}

function LinkList({ links }: { links: FooterLink[] }) {
  return (
    <ul className="space-y-2.5 text-sm text-slate-300">
      {links.map((link) => {
        const isFileOrExternal =
          link.href.endsWith(".md") ||
          link.href.endsWith(".txt") ||
          link.href.startsWith("http");

        return (
          <li key={link.href}>
            {isFileOrExternal ? (
              <a
                href={link.href}
                target="_blank"
                rel="noopener noreferrer"
                className="m-link hover:text-fg-3 transition-colors"
              >
                {link.label}
              </a>
            ) : (
              <Link href={link.href} className="m-link hover:text-fg-3 transition-colors">
                {link.label}
              </Link>
            )}
          </li>
        );
      })}
    </ul>
  );
}

export default function Footer({ settings }: FooterProps) {
  const businessName = settings?.business_name || "THE PRINT PLANET";
  const tagline = settings?.tagline || "Specialist in PVC Cards | Custom Lanyards | Apparel | Corporate Gifting";
  const phone = settings?.phone || "+91 97418 08034";
  const email = settings?.email || "theprintplanet01@gmail.com";
  const address = settings?.address || "No. 33, 34, Srigandhadakaval, Byraveshwaranagar, Near Hanumanthnagar, Sunkadakatte, Bangalore - 560091, Karnataka, India";
  const gst = settings?.gst_number || "29AAQFT3909B1ZZ";

  return (
    <footer className="relative bg-deep text-white overflow-hidden pt-12 sm:pt-16 pb-24 sm:pb-8">
      <div aria-hidden="true" className="page-hero-dots absolute inset-0 pointer-events-none" />
      <div className="relative max-w-7xl mx-auto px-4 sm:px-6">
        <div className="grid grid-cols-2 lg:grid-cols-12 gap-x-6 gap-y-10 pb-10 border-b border-white/10">
          <div className="col-span-2 lg:col-span-4 space-y-4">
            <div className="inline-block">
              <Image
                src={CDN_LOGO_URL}
                alt={businessName}
                width={200}
                height={55}
                className="h-9 w-auto object-contain"
                loading="lazy"
                unoptimized
              />
            </div>
            <p className="text-sm text-slate-300 leading-relaxed max-w-xs">{tagline}</p>
            <div className="flex items-center gap-3 pt-2">
              <a
                href="https://wa.me/919741808034"
                target="_blank"
                rel="noopener noreferrer"
                className="w-8 h-8 rounded-lg bg-fg/10 hover:bg-ok-hover text-slate-300 hover:text-white border border-white/10 flex items-center justify-center transition-colors"
                title="WhatsApp Support"
                aria-label="WhatsApp Support"
              >
                <MessageCircle className="w-4 h-4" />
              </a>
              <a
                href="https://www.linkedin.com/company/the-print-planet"
                target="_blank"
                rel="noopener noreferrer"
                className="w-8 h-8 rounded-lg bg-fg/10 hover:bg-line-2 text-slate-300 hover:text-fg border border-white/10 flex items-center justify-center transition-colors"
                title="LinkedIn"
                aria-label="LinkedIn"
              >
                <svg className="w-4 h-4 fill-current" viewBox="0 0 24 24">
                  <path d="M19 3a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h14m-.5 15.5v-5.3a3.26 3.26 0 0 0-3.26-3.26c-.85 0-1.84.52-2.28 1.3v-1.11h-2.79v8.37h2.79v-4.93c0-.77.62-1.4 1.39-1.4a1.4 1.4 0 0 1 1.4 1.4v4.93h2.75M6.46 8.76a1.64 1.64 0 1 0 0-3.28 1.64 1.64 0 0 0 0 3.28m1.39 9.74v-8.37H5.07v8.37h2.78z" />
                </svg>
              </a>
              <a
                href="https://www.instagram.com/theprintplanet01/"
                target="_blank"
                rel="noopener noreferrer"
                className="w-8 h-8 rounded-lg bg-fg/10 hover:bg-line-2 text-slate-300 hover:text-fg border border-white/10 flex items-center justify-center transition-colors"
                title="Instagram"
                aria-label="Instagram"
              >
                <svg className="w-4 h-4 fill-current" viewBox="0 0 24 24">
                  <path d="M12 2.163c3.204 0 3.584.012 4.85.07 3.252.148 4.771 1.691 4.919 4.919.058 1.265.069 1.645.069 4.849 0 3.205-.012 3.584-.069 4.849-.149 3.225-1.664 4.771-4.919 4.919-1.266.058-1.644.07-4.85.07-3.204 0-3.584-.012-4.849-.07-3.26-.149-4.771-1.699-4.919-4.92-.058-1.265-.07-1.644-.07-4.849 0-3.204.013-3.583.07-4.849.149-3.227 1.664-4.771 4.919-4.919 1.266-.057 1.645-.069 4.849-.069zm0-2.163c-3.259 0-3.667.014-4.947.072-4.358.2-6.78 2.618-6.98 6.98-.059 1.281-.073 1.689-.073 4.948 0 3.259.014 3.668.072 4.948.2 4.358 2.618 6.78 6.98 6.98 1.281.058 1.689.072 4.948.072 3.259 0 3.668-.014 4.948-.072 4.354-.2 6.782-2.618 6.979-6.98.059-1.28.073-1.689.073-4.948 0-3.259-.014-3.667-.072-4.947-.196-4.354-2.617-6.78-6.979-6.98-1.281-.059-1.69-.073-4.949-.073zm0 5.838c-3.403 0-6.162 2.759-6.162 6.162s2.759 6.163 6.162 6.163 6.162-2.759 6.162-6.163c0-3.403-2.759-6.162-6.162-6.162zm0 10.162c-2.209 0-4-1.79-4-4 0-2.209 1.791-4 4-4s4 1.791 4 4c0 2.21-1.791 4-4 4zm6.406-11.845c-.796 0-1.441.645-1.441 1.44s.645 1.44 1.441 1.44c.795 0 1.439-.645 1.439-1.44s-.644-1.44-1.439-1.44z" />
                </svg>
              </a>
            </div>
          </div>

          <div className="lg:col-span-2">
            <FooterLinks title="Shop" links={SHOP_LINKS} />
          </div>
          <div className="lg:col-span-2">
            <FooterLinks title="Company" links={COMPANY_LINKS} more={MORE_LINKS} />
          </div>

          <div className="col-span-2 lg:col-span-4 space-y-3 text-sm text-slate-300">
            <p className="text-xs font-bold text-white mb-3.5">Reach us</p>
            <a href={`tel:${phone.replace(/\s+/g, "")}`} className="flex items-center gap-2.5 hover:text-white">
              <Phone className="w-4 h-4 text-brand shrink-0" />
              {phone}
            </a>
            <a href={`mailto:${email}`} className="flex items-center gap-2.5 hover:text-white break-all">
              <Mail className="w-4 h-4 text-brand shrink-0" />
              {email}
            </a>
            <p className="flex items-start gap-2.5">
              <MapPin className="w-4 h-4 text-brand shrink-0 mt-0.5" />
              <span>{address}</span>
            </p>
            <Link
              href="/quote"
              className="inline-flex items-center justify-center mt-1 py-2.5 px-5 rounded-lg bg-brand hover:bg-brand-hover text-on-brand font-bold transition-colors"
            >
              Get a quote
            </Link>
          </div>
        </div>

        <div className="pt-6 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs text-fg-3">
          <div className="flex flex-col gap-1.5">
            <p suppressHydrationWarning>
              © {new Date().getFullYear()} {businessName}. GSTIN {gst}
            </p>
            <a
              href="https://kashiiupdatez.online/"
              target="_blank"
              rel="noopener"
              className="hover:text-white transition-colors underline-offset-4 hover:underline"
            >
              Designed &amp; developed by updatezbykashi
            </a>
          </div>
          <div className="flex flex-wrap items-center gap-5">
            <Link href="/pricing" className="m-link hover:text-white transition-colors">
              Pricing Tariff
            </Link>
            <a href="/pricing.md" target="_blank" rel="noopener noreferrer" className="m-link hover:text-white transition-colors">
              pricing.md
            </a>
            <a href="/llms.txt" target="_blank" rel="noopener noreferrer" className="m-link hover:text-white transition-colors">
              llms.txt
            </a>
            <a href="/okf/index.md" target="_blank" rel="noopener noreferrer" className="m-link hover:text-white transition-colors">
              OKF
            </a>
            <Link href="/privacy-policy" className="m-link hover:text-white transition-colors">
              Privacy
            </Link>
            <Link href="/terms" className="m-link hover:text-white transition-colors">
              Terms
            </Link>
            <Link href="/return-policy" className="m-link hover:text-white transition-colors">
              Returns
            </Link>
            <Link href="/refund-policy" className="m-link hover:text-white transition-colors">
              Refunds
            </Link>
            <Link href="/shipping-policy" className="m-link hover:text-white transition-colors">
              Shipping
            </Link>
          </div>
        </div>
      </div>
    </footer>
  );
}
