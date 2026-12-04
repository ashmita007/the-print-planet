"use client";

import React, { useState, useEffect, useMemo, useRef } from "react";
import Link from "next/link";
import { ArrowRight, ShoppingBag, Check, Pause, Play } from "lucide-react";
import { Product, SiteSettings } from "@/lib/types";
import { formatCategoryName, formatProductName, getProductImageUrl } from "@/lib/formatters";
import { useCart } from "@/lib/cart";
import { enterStep } from "@/lib/motion";
import TextReveal from "@/components/animations/TextReveal";
import { ColorBar, CropMarks } from "@/components/animations/PrintMarks";
import { gsap, prefersReducedMotion, useGSAP } from "@/lib/gsap";
import { heroCopy, heroHeadlineClass } from "@/lib/hero";

interface ProductHeroShowcaseProps {
  flagshipProducts: Product[];
  totalProductsCount: number;
  allProducts?: Product[];
  settings?: SiteSettings;
}

const HERO_CATEGORIES = [
  { id: "all", label: "Flagships" },
  { id: "lanyards", label: "Lanyards", keywords: ["lanyard", "satin", "roll", "ribbon"] },
  { id: "holders", label: "Card holders", keywords: ["holder", "pvc", "acrylic", "clear"] },
  { id: "rfid", label: "RFID cards", keywords: ["rfid", "smart", "inlay", "prelam", "mifare"] },
  { id: "hooks", label: "Hooks & clips", keywords: ["hook", "clip", "fitting", "clamp"] },
];


const DEFAULT_FLAGSHIP: Product = {
  id: 0,
  name: "CR-80 Premium PVC Cards & Sheets",
  slug: "cr80-premium-pvc-card-sheets",
  sku: "PP-PVC-CR80",
  category: {
    id: 0,
    name: "PVC Cards",
    slug: "pvc-cards",
    description: "Premium PVC Cards and Sheets",
    is_active: true,
    display_order: 0,
    products_count: 10,
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
  },
  description: "Factory direct CR-80 cards and fusing sheets.",
  specifications: {},
  material: "Super-white virgin PVC",
  price_display: "Wholesale direct",
  price: "18.50",
  currency: "INR",
  price_visibility: true,
  is_featured: true,
  display_order: 0,
  minimum_order_quantity: 100,
  is_active: true,
  verification_status: "verified",
  created_at: new Date().toISOString(),
  updated_at: new Date().toISOString(),
  images: [
    {
      id: 0,
      cloudinary_public_id: "placeholder",
      secure_url: "/placeholder-product.svg",
      alt_text: "CR-80 Premium PVC Cards & Sheets",
      display_order: 0,
      is_primary: true,
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    },
  ],
};

export default function ProductHeroShowcase({
  flagshipProducts,
  totalProductsCount,
  allProducts = [],
  settings,
}: ProductHeroShowcaseProps) {
  const { addItem } = useCart();
  const pool = allProducts.length > 0 ? allProducts : flagshipProducts;

  const [selectedHeroCategory, setSelectedHeroCategory] = useState<string>("all");
  const [activeIndex, setActiveIndex] = useState(0);
  const [heroAdded, setHeroAdded] = useState(false);

  const heroRef = useRef<HTMLElement>(null);
  const thumbScrollRef = useRef<HTMLDivElement>(null);
  const stageImageRef = useRef<HTMLDivElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const wipeRef = useRef<HTMLDivElement>(null);
  const floatRef = useRef<HTMLDivElement>(null);
  const shadowRef = useRef<HTMLDivElement>(null);
  const infoRef = useRef<HTMLDivElement>(null);
  const progressRef = useRef<HTMLDivElement>(null);
  const [autoPlay, setAutoPlay] = useState(true);
  const [hovered, setHovered] = useState(false);
  const [focused, setFocused] = useState(false);

  // All hero text comes from Owner Settings, with short defaults if a field is empty.
  const copy = heroCopy(settings);

  // Filter pool by active hero category
  const activeProducts = useMemo(() => {
    if (selectedHeroCategory === "all") {
      return flagshipProducts.slice(0, 14);
    }

    const catDef = HERO_CATEGORIES.find((c) => c.id === selectedHeroCategory);
    if (!catDef || !catDef.keywords) return flagshipProducts.slice(0, 14);

    const matches = pool.filter((p) => {
      const text = `${p.name} ${p.category?.name || ""} ${p.category?.slug || ""}`.toLowerCase();
      return catDef.keywords.some((k) => text.includes(k));
    });

    return matches.length > 0 ? matches.slice(0, 14) : flagshipProducts.slice(0, 14);
  }, [selectedHeroCategory, flagshipProducts, pool]);

  useEffect(() => {
    setActiveIndex(0);
  }, [selectedHeroCategory]);

  const activeProduct = activeProducts[activeIndex] || activeProducts[0] || DEFAULT_FLAGSHIP;

  const primaryUrl = getProductImageUrl(activeProduct);

  // Derived in render so a new slide never shows the old picture for a frame.
  const [failedUrl, setFailedUrl] = useState<string | null>(null);
  const currentHeroImg = failedUrl === primaryUrl ? "/placeholder-product.svg" : primaryUrl;

  const handleHeroAdd = () => {
    if (!activeProduct) return;
    addItem(activeProduct, activeProduct.minimum_order_quantity || 1);
    setHeroAdded(true);
    setTimeout(() => setHeroAdded(false), 1500);
  };

  // Slide change: a yellow ink panel pulls off the stage like a print coming off the press,
  // the product drops in and settles, and the name rises. The first render is skipped; comparing
  // ids (not a "first run" flag) keeps StrictMode's double mount from playing it on load.
  const activeProductId = activeProduct?.id;
  const shownSlideId = useRef<typeof activeProductId | null>(null);
  useGSAP(
    () => {
      const previous = shownSlideId.current;
      if (previous === activeProductId) return;
      shownSlideId.current = activeProductId;
      if (previous === null) return;
      if (prefersReducedMotion()) return;
      gsap
        .timeline({ defaults: { ease: "print" } })
        .set(wipeRef.current, { scaleX: 1, transformOrigin: "100% 50%" })
        .fromTo(stageImageRef.current, { scale: 1.14, rotate: -5, autoAlpha: 0 }, { scale: 1, rotate: 0, autoAlpha: 1, duration: 0.75, clearProps: "transform" }, 0.12)
        .to(wipeRef.current, { scaleX: 0, duration: 0.55, ease: "power3.inOut" }, 0.05)
        .from(infoRef.current ? Array.from(infoRef.current.children) : [], { y: 14, autoAlpha: 0, duration: 0.45, stagger: 0.06, clearProps: "transform,opacity,visibility" }, 0.25);
    },
    // revertOnUpdate stops a half-played slide when the visitor clicks through quickly.
    { dependencies: [activeProductId], scope: heroRef, revertOnUpdate: true }
  );

  // Idle float with a ground shadow that breathes against it, and a pointer parallax on fine pointers.
  useGSAP(
    () => {
      if (prefersReducedMotion()) return;
      const float = gsap.to(floatRef.current, { y: -10, duration: 2.6, ease: "sine.inOut", yoyo: true, repeat: -1 });
      const shadow = gsap.to(shadowRef.current, { scaleX: 0.82, opacity: 0.35, duration: 2.6, ease: "sine.inOut", yoyo: true, repeat: -1 });
      // Endless loops stop while the tab is in the background.
      const onVisibility = () => [float, shadow].forEach((t) => (document.hidden ? t.pause() : t.resume()));
      document.addEventListener("visibilitychange", onVisibility);
      const stage = stageRef.current;
      if (!stage || !window.matchMedia("(hover: hover) and (pointer: fine)").matches) {
        return () => document.removeEventListener("visibilitychange", onVisibility);
      }
      const x = gsap.quickTo(floatRef.current, "x", { duration: 0.6, ease: "power3.out" });
      const shadowX = gsap.quickTo(shadowRef.current, "x", { duration: 0.6, ease: "power3.out" });
      const move = (e: PointerEvent) => {
        const r = stage.getBoundingClientRect();
        const dx = (e.clientX - r.left) / r.width - 0.5;
        x(dx * 26);
        shadowX(dx * -14);
      };
      const leave = () => {
        x(0);
        shadowX(0);
      };
      stage.addEventListener("pointermove", move);
      stage.addEventListener("pointerleave", leave);
      return () => {
        stage.removeEventListener("pointermove", move);
        stage.removeEventListener("pointerleave", leave);
        document.removeEventListener("visibilitychange", onVisibility);
        float.kill();
        shadow.kill();
      };
    },
    { scope: heroRef }
  );

  // Auto-advance every 5 s with a yellow progress bar. Pauses on hover or focus, while the tab is
  // hidden, under reduced motion, and when the visitor presses pause.
  const slideCount = activeProducts.length;
  const running = autoPlay && !hovered && !focused && slideCount > 1;
  useGSAP(
    () => {
      const bar = progressRef.current;
      if (!bar) return;
      gsap.set(bar, { scaleX: 0, transformOrigin: "0 50%" });
      if (!running || prefersReducedMotion()) return;
      const tween = gsap.to(bar, {
        scaleX: 1,
        duration: 5,
        ease: "none",
        onComplete: () => setActiveIndex((i) => (i + 1) % slideCount),
      });
      const onVisibility = () => (document.hidden ? tween.pause() : tween.resume());
      document.addEventListener("visibilitychange", onVisibility);
      return () => {
        document.removeEventListener("visibilitychange", onVisibility);
        tween.kill();
      };
    },
    // revertOnUpdate kills the previous timer when paused, hovered or moved to another slide.
    { dependencies: [running, activeIndex, slideCount, selectedHeroCategory], scope: heroRef, revertOnUpdate: true }
  );

  // Keep the active thumbnail visible by scrolling the strip only, never the page.
  const thumbsMounted = useRef(false);
  useEffect(() => {
    if (!thumbsMounted.current) {
      thumbsMounted.current = true;
      return;
    }
    const strip = thumbScrollRef.current;
    const thumb = strip?.children[activeIndex] as HTMLElement | undefined;
    if (!strip || !thumb) return;
    const s = strip.getBoundingClientRect();
    const t = thumb.getBoundingClientRect();
    strip.scrollBy({ left: t.left - s.left - (s.width - t.width) / 2, behavior: prefersReducedMotion() ? "auto" : "smooth" });
  }, [activeIndex]);

  return (
    <section
      ref={heroRef}
      data-enter
      data-no-reveal
      data-spotlight
      className="relative bg-deep text-white overflow-hidden border-b border-white/10"
    >
      <div data-hero-dots aria-hidden="true" className="page-hero-dots absolute inset-0 pointer-events-none" />

      <div className="relative max-w-7xl mx-auto px-4 sm:px-6 py-10 sm:py-14 lg:py-16">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-14 items-center">
          <div className="lg:col-span-6">
            <div data-enter-item style={enterStep(0)} className="flex items-center gap-3 mb-5">
              <ColorBar />
              <span className="font-mono text-xs text-fg-2 font-medium tracking-wide">{copy.badge}</span>
            </div>

            <h1 className={`${heroHeadlineClass(copy)} font-hero font-extrabold tracking-[-0.03em] leading-[1.02] text-fg`}>
              <TextReveal text={copy.title} />
              <span className="block text-brand font-hero mt-2 sm:mt-3 text-[0.62em] leading-[1.12] font-extrabold tracking-[-0.02em]">
                <TextReveal text={copy.subtitle} offset={copy.title.split(" ").length} />
                {/* Hand-drawn marker stroke that draws in once the words have landed. */}
                <svg data-scribble aria-hidden="true" viewBox="0 0 300 14" preserveAspectRatio="none" className="block mt-1 w-[min(100%,18rem)] h-[0.32em] text-brand">
                  <path d="M3 9 C 60 3, 110 3, 160 7 S 250 12, 297 4" pathLength={1} fill="none" stroke="currentColor" strokeWidth="4" strokeLinecap="round" />
                </svg>
              </span>
            </h1>

            <h2 data-enter-item style={enterStep(1)} className="mt-4 text-sm sm:text-base font-semibold text-fg">
              The Print Planet: PVC cards, lanyards and ID card holders, Bengaluru
            </h2>

            <p data-enter-item style={enterStep(2)} className="mt-3 text-[15px] sm:text-base text-fg-2 font-normal leading-relaxed max-w-xl line-clamp-4">
              {copy.caption}
            </p>

            <div data-enter-item style={enterStep(3)} className="flex flex-col sm:flex-row sm:items-center gap-3 sm:gap-6 mt-7">
              <Link
                href="/products"
                className="inline-flex items-center justify-center gap-2 px-6 py-3.5 rounded-md bg-brand hover:bg-brand-hover text-on-brand font-bold text-sm transition-colors group"
              >
                <span>Browse {totalProductsCount}+ products</span>
                <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
              </Link>
              <Link
                href="/quote"
                className="inline-flex items-center justify-center gap-2 py-2 text-sm font-semibold text-white underline decoration-white/30 underline-offset-4 hover:decoration-brand transition-colors"
              >
                Request a custom quote
              </Link>
            </div>
          </div>

          {activeProduct && (
            <div data-enter-media className="lg:col-span-6 w-full min-w-0">
              <div className="flex gap-5 overflow-x-auto scrollbar-none border-b border-white/15 mb-6">
                {HERO_CATEGORIES.map((cat) => (
                  <button
                    key={cat.id}
                    type="button"
                    aria-pressed={selectedHeroCategory === cat.id}
                    onClick={() => setSelectedHeroCategory(cat.id)}
                    className={`pb-2.5 -mb-px text-[13px] font-semibold whitespace-nowrap border-b-2 transition-colors ${
                      selectedHeroCategory === cat.id
                        ? "text-fg border-brand"
                        : "text-fg-3 hover:text-white border-transparent"
                    }`}
                  >
                    {cat.label}
                  </button>
                ))}
              </div>

              <div
                data-hero-sheet
                className="relative mx-3"
                onPointerEnter={() => setHovered(true)}
                onPointerLeave={() => setHovered(false)}
                onFocus={() => setFocused(true)}
                onBlur={(e) => !e.currentTarget.contains(e.relatedTarget as Node | null) && setFocused(false)}
              >
                <CropMarks />
                <div className="relative bg-card text-fg">
                  <div ref={stageRef} className="relative aspect-[16/10] w-full overflow-hidden bg-photo p-6 flex items-center justify-center">
                    <div ref={wipeRef} aria-hidden="true" className="absolute inset-0 z-10 bg-brand pointer-events-none scale-x-0" />
                    {/* Load-time print pass: a yellow head sweeps down and the photo is printed behind it. */}
                    <div data-print-head aria-hidden="true" className="absolute inset-0 z-10 pointer-events-none opacity-0 border-b-4 border-brand bg-gradient-to-b from-transparent to-brand/25" />
                    <div ref={shadowRef} aria-hidden="true" className="absolute bottom-[7%] left-1/2 -translate-x-1/2 w-1/2 h-4 rounded-[50%] bg-black/25 blur-md" />
                    {/* The blend sits on the float layer so the photo multiplies against the stage and its shadow. */}
                    <div ref={floatRef} className="relative w-full h-full mix-blend-multiply">
                    <div data-print-scan className="relative w-full h-full">
                    <div ref={stageImageRef} className="relative w-full h-full flex items-center justify-center">
                      <img
                        src={currentHeroImg}
                        alt={formatProductName(activeProduct.name)}
                        onError={() => setFailedUrl(primaryUrl)}
                        className="w-full h-full object-contain"
                        loading="eager"
                        decoding="async"
                      />
                    </div>
                    </div>
                    </div>
                  </div>
                  <div className="h-1 bg-line" aria-hidden="true">
                    <div ref={progressRef} className="h-full bg-brand scale-x-0 origin-left" />
                  </div>

                  <div className="p-4 sm:p-5">
                    <div className="flex items-start justify-between gap-4">
                      <div ref={infoRef} className="min-w-0">
                        <p className="font-mono text-[11px] text-fg-2 truncate">
                          {activeProduct.sku}
                        </p>
                        <h2 className="text-base sm:text-lg font-bold text-fg leading-snug line-clamp-1 mt-0.5">
                          {formatProductName(activeProduct.name)}
                        </h2>
                        <p className="text-xs text-fg-2 line-clamp-1 mt-0.5">
                          {activeProduct.material ? `${activeProduct.material} · ` : ""}
                          {formatCategoryName(activeProduct.category?.name || "Wholesale")}
                        </p>
                      </div>
                      <div className="text-right shrink-0">
                        <div className="font-heading text-base sm:text-lg font-bold text-fg tabular-nums whitespace-nowrap">
                          {activeProduct.price_display ||
                            (activeProduct.price
                              ? `₹${Number(activeProduct.price).toLocaleString("en-IN")}`
                              : "On request")}
                        </div>
                        {activeProduct.minimum_order_quantity ? (
                          <div className="font-mono text-[11px] text-fg-2">
                            MOQ {activeProduct.minimum_order_quantity}
                          </div>
                        ) : null}
                      </div>
                    </div>

                    <div className="grid grid-cols-2 gap-2 mt-4">
                      <button
                        type="button"
                        onClick={handleHeroAdd}
                        className={`flex items-center justify-center gap-1.5 py-2.5 px-3 rounded-md font-bold text-[13px] transition-colors ${
                          heroAdded ? "bg-ok-strong text-white" : "bg-brand hover:bg-brand-hover text-on-brand"
                        }`}
                      >
                        {heroAdded ? <Check className="w-4 h-4" /> : <ShoppingBag className="w-4 h-4" />}
                        <span>{heroAdded ? "Added" : "Add to order"}</span>
                      </button>
                      <Link
                        href={`/products/${activeProduct.slug}`}
                        className="flex items-center justify-center gap-1.5 py-2.5 px-3 rounded-md border border-line-2 text-fg hover:border-fg hover:bg-solid font-semibold text-[13px] transition-colors"
                      >
                        View specifications
                      </Link>
                    </div>
                  </div>
                </div>
              </div>

              <div className="flex items-center gap-2 mt-6 mx-3">
              {slideCount > 1 && (
              <button
                type="button"
                onClick={() => setAutoPlay((v) => !v)}
                aria-label="Pause product slideshow"
                aria-pressed={!autoPlay}
                className="motion-reduce:hidden shrink-0 w-11 h-11 rounded-md border border-line-2 text-fg hover:border-brand hover:text-brand flex items-center justify-center transition-colors"
              >
                {autoPlay ? <Pause className="w-4 h-4" aria-hidden /> : <Play className="w-4 h-4" aria-hidden />}
              </button>
              )}
              <div ref={thumbScrollRef} className="flex gap-2 overflow-x-auto pb-1 scrollbar-none min-w-0">
                {activeProducts.map((p, idx) => {
                  const isSelected = idx === activeIndex;
                  return (
                    <button
                      key={p.id}
                      type="button"
                      aria-label={`Show ${formatProductName(p.name)}`}
                      aria-current={isSelected}
                      onClick={() => setActiveIndex(idx)}
                      className={`relative w-12 h-12 shrink-0 rounded-md bg-photo overflow-hidden transition-opacity ${
                        isSelected ? "outline-2 outline-offset-2 outline-brand" : "opacity-55 hover:opacity-100"
                      }`}
                    >
                      <img
                        src={getProductImageUrl(p)}
                        alt={formatProductName(p.name)}
                        onError={(e) => {
                          (e.target as HTMLImageElement).src = "/placeholder-product.svg";
                        }}
                        className="w-full h-full object-contain p-1 mix-blend-multiply"
                        loading="lazy"
                        decoding="async"
                      />
                    </button>
                  );
                })}
              </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
