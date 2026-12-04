"use client";

import React, { useState, useEffect, useRef, useCallback } from "react";
import Link from "next/link";
import {
  Search,
  ArrowRight,
  Layers,
  SlidersHorizontal,
  Package,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Loader2,
} from "lucide-react";
import { Product, Category } from "@/lib/types";
import { formatProductName } from "@/lib/formatters";
import { getProducts } from "@/lib/api";
import ProductCard from "@/components/product/ProductCard";
import { gsap, useGSAP, prefersReducedMotion } from "@/lib/gsap";
import SortModal, { SortOptionValue } from "@/components/product/SortModal";

interface DirectProductShowcaseProps {
  products?: Product[];
  initialProducts?: Product[];
  initialTotalCount?: number;
  categories: Category[];
}

const SORT_LABELS: Record<SortOptionValue, string> = {
  featured: "Featured First",
  "price-asc": "Price: Low to High",
  "price-desc": "Price: High to Low",
  name: "Name A–Z",
};

export default function DirectProductShowcase({
  products: legacyProducts = [],
  initialProducts = [],
  initialTotalCount = 0,
  categories = [],
}: DirectProductShowcaseProps) {
  const safeCategories = Array.isArray(categories) ? categories : [];
  const validCategories = safeCategories.filter((c) => (c.products_count ?? 0) > 0);
  const showcaseCategories = (
    validCategories.filter((c) => !c.parent).length > 0
      ? validCategories.filter((c) => !c.parent)
      : validCategories
  ).sort((a, b) => (b.products_count ?? 0) - (a.products_count ?? 0));
  const [selectedCategory, setSelectedCategory] = useState<string>("all");
  // The main category whose pill is active: the selected one, or the parent of a selected subcategory.
  const selectedEntry = validCategories.find((c) => c.slug === selectedCategory);
  const activeMain = selectedEntry
    ? showcaseCategories.find((c) => c.id === selectedEntry.id || c.id === selectedEntry.parent)
    : undefined;
  const activeSubs = activeMain
    ? validCategories
        .filter((c) => c.parent === activeMain.id)
        .sort((a, b) => (b.products_count ?? 0) - (a.products_count ?? 0))
    : [];
  const [searchQuery, setSearchQuery] = useState<string>("");
  const [debouncedSearch, setDebouncedSearch] = useState<string>("");
  const [sortBy, setSortBy] = useState<SortOptionValue>("featured");
  const [sortModalOpen, setSortModalOpen] = useState<boolean>(false);
  const [currentPage, setCurrentPage] = useState<number>(1);
  const pageSize = 16;

  // Active items and total count loaded from backend
  const [items, setItems] = useState<Product[]>(
    initialProducts.length > 0 ? initialProducts : legacyProducts.slice(0, pageSize)
  );
  const [totalCount, setTotalCount] = useState<number>(
    initialTotalCount || legacyProducts.length || initialProducts.length
  );
  const [loading, setLoading] = useState<boolean>(false);
  const isFirstRender = useRef<boolean>(true);

  // Category horizontal scroll controls
  const categoryScrollRef = useRef<HTMLDivElement>(null);
  const [canScrollLeft, setCanScrollLeft] = useState(false);
  const [canScrollRight, setCanScrollRight] = useState(false);

  // Drag-to-scroll state
  const isDraggingRef = useRef(false);
  const startXRef = useRef(0);
  const scrollLeftStartRef = useRef(0);

  const checkScroll = useCallback(() => {
    const el = categoryScrollRef.current;
    if (!el) return;
    const hasOverflow = el.scrollWidth > el.clientWidth;
    setCanScrollLeft(hasOverflow && el.scrollLeft > 5);
    setCanScrollRight(hasOverflow && el.scrollLeft < el.scrollWidth - el.clientWidth - 5);
  }, []);

  useEffect(() => {
    const el = categoryScrollRef.current;
    if (!el) return;

    checkScroll();
    el.addEventListener("scroll", checkScroll, { passive: true });
    window.addEventListener("resize", checkScroll, { passive: true });

    return () => {
      el.removeEventListener("scroll", checkScroll);
      window.removeEventListener("resize", checkScroll);
    };
  }, [checkScroll, categories.length]);

  const scrollCategory = (direction: "left" | "right") => {
    const el = categoryScrollRef.current;
    if (!el) return;
    const offset = direction === "left" ? -240 : 240;
    el.scrollBy({ left: offset, behavior: "smooth" });
  };

  const handleMouseDown = (e: React.MouseEvent<HTMLDivElement>) => {
    const el = categoryScrollRef.current;
    if (!el) return;
    isDraggingRef.current = true;
    startXRef.current = e.pageX - el.offsetLeft;
    scrollLeftStartRef.current = el.scrollLeft;
  };

  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    if (!isDraggingRef.current) return;
    const el = categoryScrollRef.current;
    if (!el) return;
    e.preventDefault();
    const x = e.pageX - el.offsetLeft;
    const walk = (x - startXRef.current) * 1.5;
    el.scrollLeft = scrollLeftStartRef.current - walk;
  };

  const handleMouseUpOrLeave = () => {
    isDraggingRef.current = false;
  };

  const gridRef = useRef<HTMLDivElement>(null);

  // Cards are dealt onto the table: once when the grid first scrolls in, then again on every
  // tab, page or search change so new results visibly arrive. Nothing is hidden without script.
  const firstDeal = useRef(true);
  useGSAP(
    () => {
      const grid = gridRef.current;
      if (!grid || prefersReducedMotion()) return;
      const cards = Array.from(grid.children);
      if (!cards.length) return;
      const deal: gsap.TweenVars = {
        y: 28,
        scale: 0.94,
        autoAlpha: 0,
        duration: 0.55,
        ease: "back.out(1.6)",
        stagger: { each: 0.045, grid: "auto", from: "start" },
        clearProps: "transform,opacity,visibility",
      };
      if (firstDeal.current) {
        firstDeal.current = false;
        gsap.from(cards, { ...deal, scrollTrigger: { trigger: grid, start: "top 80%", once: true } });
      } else {
        gsap.from(cards, deal);
      }
    },
    { dependencies: [items], scope: gridRef }
  );

  // Debounce search query so backend isn't spammed while typing
  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(searchQuery.trim());
    }, 300);
    return () => clearTimeout(timer);
  }, [searchQuery]);

  // Fetch paginated products from backend
  const fetchProductsFromBackend = useCallback(
    async (page: number, cat: string, search: string, sort: SortOptionValue) => {
      setLoading(true);
      try {
        const res = await getProducts({
          page,
          page_size: pageSize,
          category: cat !== "all" ? cat : undefined,
          search: search || undefined,
          ordering: sort,
        });
        setItems(res.results || []);
        setTotalCount(res.count || 0);
      } catch {
        // preserve items on error
      } finally {
        setLoading(false);
      }
    },
    [pageSize]
  );

  // Trigger backend fetch on page, category, debounced search, or sort change
  useEffect(() => {
    if (isFirstRender.current) {
      isFirstRender.current = false;
      return;
    }
    fetchProductsFromBackend(currentPage, selectedCategory, debouncedSearch, sortBy);
  }, [currentPage, selectedCategory, debouncedSearch, sortBy, fetchProductsFromBackend]);

  // Reset to page 1 whenever search, category, or sort changes
  const handleSelectCategory = (slug: string) => {
    setSelectedCategory(slug);
    setCurrentPage(1);
  };

  const handleSortChange = (newSort: SortOptionValue) => {
    setSortBy(newSort);
    setCurrentPage(1);
  };

  const totalPages = Math.max(1, Math.ceil(totalCount / pageSize));
  const startIndex = (currentPage - 1) * pageSize;
  const endIndex = Math.min(startIndex + pageSize, totalCount);

  // Generate smart page numbers with ellipsis
  const getPageNumbers = () => {
    const delta = 1;
    const range: (number | string)[] = [];
    const rangeWithDots: (number | string)[] = [];
    let l: number | undefined;

    for (let i = 1; i <= totalPages; i++) {
      if (i === 1 || i === totalPages || (i >= currentPage - delta && i <= currentPage + delta)) {
        range.push(i);
      }
    }

    for (const i of range) {
      if (typeof i === "number") {
        if (l !== undefined) {
          if (i - l === 2) {
            rangeWithDots.push(l + 1);
          } else if (i - l !== 1) {
            rangeWithDots.push("...");
          }
        }
        rangeWithDots.push(i);
        l = i;
      }
    }
    return rangeWithDots;
  };

  const handlePageChange = (newPage: number) => {
    if (newPage < 1 || newPage > totalPages) return;
    setCurrentPage(newPage);
    const catalogueEl = document.getElementById("catalogue-section");
    if (catalogueEl) {
      catalogueEl.scrollIntoView({ behavior: "smooth", block: "start" });
    }
  };

  return (
    <section id="catalogue-section" className="max-w-7xl mx-auto px-4 sm:px-6 py-12 sm:py-16 scroll-mt-20">
      {/* Header with Title and B2B Badge */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-3 sm:gap-4 mb-4 sm:mb-6">
        <div>
          <h2 className="text-3xl sm:text-4xl font-extrabold text-fg tracking-tight leading-[1.08]">
            Stock lines for ID card studios
          </h2>
        </div>

        <Link
          href="/products"
          className="group inline-flex items-center gap-1.5 text-xs font-semibold text-fg-2 hover:text-fg-2 transition-colors self-start md:self-auto py-1"
        >
          <span>View full catalogue</span>
          <span className="tabular-nums font-mono text-fg-2 font-bold">({totalCount})</span>
          <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-0.5 transition-transform" />
        </Link>
      </div>

      {/* Control Bar: Category Tabs + Quick Search + Sorting */}
      <div className="border-y border-line py-3 sm:py-4 mb-5 sm:mb-8 space-y-3">
        {/* Category Pills Header with Scroll Controls */}
        <div>
          <div className="flex items-center justify-between mb-2">
            <div className="text-[10px] sm:text-[11px] font-medium text-fg-2 uppercase tracking-[0.12em] flex items-center gap-1.5">
              <Layers className="w-3.5 h-3.5 text-fg-2" />
              <span>Category</span>
            </div>

            {/* Left / Right Arrow Buttons for Desktop & Tablet */}
            {(canScrollLeft || canScrollRight) && (
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  onClick={() => scrollCategory("left")}
                  disabled={!canScrollLeft}
                  className="p-1 rounded-lg border border-line bg-card hover:bg-raise disabled:opacity-30 disabled:pointer-events-none transition-colors shadow-2xs cursor-pointer"
                  aria-label="Scroll categories left"
                >
                  <ChevronLeft className="w-3.5 h-3.5 text-fg" />
                </button>
                <button
                  type="button"
                  onClick={() => scrollCategory("right")}
                  disabled={!canScrollRight}
                  className="p-1 rounded-lg border border-line bg-card hover:bg-raise disabled:opacity-30 disabled:pointer-events-none transition-colors shadow-2xs cursor-pointer"
                  aria-label="Scroll categories right"
                >
                  <ChevronRight className="w-3.5 h-3.5 text-fg" />
                </button>
              </div>
            )}
          </div>

          {/* Category Horizontal Track with Edge Gradients & Mouse Drag */}
          <div className="relative">
            {canScrollLeft && (
              <div className="absolute left-0 top-0 bottom-0 w-6 bg-gradient-to-r from-raise to-transparent pointer-events-none z-10" />
            )}
            {canScrollRight && (
              <div className="absolute right-0 top-0 bottom-0 w-6 bg-gradient-to-l from-raise to-transparent pointer-events-none z-10" />
            )}

            <div
              ref={categoryScrollRef}
              onMouseDown={handleMouseDown}
              onMouseMove={handleMouseMove}
              onMouseUp={handleMouseUpOrLeave}
              onMouseLeave={handleMouseUpOrLeave}
              className="flex items-center gap-1.5 sm:gap-2 overflow-x-auto pb-1.5 scrollbar-thin scroll-smooth select-none cursor-grab active:cursor-grabbing"
            >
              <button
                type="button"
                onClick={(e) => {
                  handleSelectCategory("all");
                  (e.currentTarget as HTMLElement).scrollIntoView({
                    behavior: "smooth",
                    inline: "center",
                    block: "nearest",
                  });
                }}
                className={`px-2.5 sm:px-3 py-1 sm:py-1.5 rounded-lg sm:rounded-md text-[11px] sm:text-xs font-semibold whitespace-nowrap transition-all flex items-center gap-1.5 shrink-0 cursor-pointer ${
                  selectedCategory === "all"
                    ? "bg-solid text-white shadow-xs"
                    : "bg-card text-fg-2 border border-line hover:border-fg"
                }`}
              >
                <span>All Products</span>
              </button>

              {showcaseCategories.map((cat) => (
                <button
                  key={cat.id}
                  type="button"
                  onClick={(e) => {
                    handleSelectCategory(cat.slug);
                    (e.currentTarget as HTMLElement).scrollIntoView({
                      behavior: "smooth",
                      inline: "center",
                      block: "nearest",
                    });
                  }}
                  className={`px-2.5 sm:px-3 py-1 sm:py-1.5 rounded-lg text-[11px] sm:text-xs font-medium whitespace-nowrap transition-all flex items-center gap-1.5 shrink-0 cursor-pointer ${
                    activeMain?.id === cat.id
                      ? "bg-solid text-white shadow-xs"
                      : "bg-card text-fg-2 border border-line hover:border-fg"
                  }`}
                >
                  <span>{formatProductName(cat.name)}</span>
                  {cat.products_count !== undefined && (
                    <span
                      className={`text-[9px] sm:text-[10px] px-1.5 py-0.5 rounded-full font-bold ${
                        activeMain?.id === cat.id ? "bg-fg/20 text-white" : "bg-raise text-fg-2"
                      }`}
                    >
                      {cat.products_count}
                    </span>
                  )}
                </button>
              ))}
            </div>

            {activeMain && activeSubs.length > 0 && (
              <div
                role="group"
                aria-label={`Subcategories in ${formatProductName(activeMain.name)}`}
                className="mt-2 flex items-center gap-1.5 sm:gap-2 overflow-x-auto pb-1.5 scrollbar-thin"
              >
                {[activeMain, ...activeSubs].map((sub) => {
                  const selected = selectedCategory === sub.slug;
                  return (
                    <button
                      key={sub.id}
                      type="button"
                      aria-pressed={selected}
                      onClick={() => handleSelectCategory(sub.slug)}
                      className={`px-2.5 py-1 rounded-full text-[11px] sm:text-xs font-medium whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                        selected
                          ? "bg-raise text-fg border border-fg"
                          : "bg-card text-fg-2 border border-line hover:border-fg"
                      }`}
                    >
                      {sub.id === activeMain.id ? "All" : formatProductName(sub.name)}
                      <span className="ml-1 text-[10px] text-fg-2">{sub.products_count}</span>
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        </div>

        {/* Search & Sort Row */}
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-2.5 sm:gap-3 pt-2 border-t border-line">
          {/* Quick Search Input */}
          <div className="relative w-full sm:w-80">
            <Search className="w-3.5 h-3.5 text-fg-2 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              aria-label="Search this catalogue"
              placeholder="Search products, SKU (e.g. LAN, V2, DCT)..."
              className="w-full pl-8.5 pr-8 py-1.5 sm:py-2 rounded-lg bg-card border border-line text-xs text-fg placeholder-fg-3 focus:outline-none focus:border-fg transition-colors"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery("")}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-xs text-gray-400 hover:text-fg-2 font-bold p-1"
                aria-label="Clear search query"
              >
                ✕
              </button>
            )}
          </div>

          {/* Result Count & Sorting */}
          <div className="flex items-center justify-between w-full sm:w-auto gap-3 text-[11px] sm:text-xs text-fg-2">
            <span className="font-medium whitespace-nowrap flex items-center gap-1.5">
              {loading && <Loader2 className="w-3.5 h-3.5 animate-spin text-fg-2" />}
              <span>
                Showing <strong className="text-fg font-bold">{totalCount > 0 ? startIndex + 1 : 0}</strong>–<strong className="text-fg font-bold">{endIndex}</strong> of <strong className="text-fg font-bold">{totalCount}</strong>
              </span>
            </span>

            <div className="flex items-center gap-1.5 sm:gap-2">
              <button
                type="button"
                onClick={() => setSortModalOpen(true)}
                className="inline-flex items-center gap-1.5 sm:gap-2 bg-card hover:bg-raise border border-line hover:border-fg text-[11px] sm:text-xs font-semibold text-fg hover:text-fg rounded-lg sm:rounded-md px-2.5 sm:px-3 py-1.5 shadow-2xs transition-all active:scale-95 cursor-pointer"
                aria-label="Open sort products modal"
              >
                <SlidersHorizontal className="w-3.5 h-3.5 text-fg-2" />
                <span className="font-bold">{SORT_LABELS[sortBy]}</span>
                <ChevronDown className="w-3.5 h-3.5 text-fg-2" />
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Product Cards Grid with Backend Loading State */}
      {loading ? (
        <div className="grid grid-cols-2 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-2 sm:gap-4 md:gap-5">
          {Array.from({ length: 8 }).map((_, idx) => (
            <div key={idx} className="surface-card rounded-lg p-4 space-y-3 animate-pulse border border-line">
              <div className="w-full aspect-square bg-raise rounded-md" />
              <div className="h-4 bg-raise rounded w-3/4" />
              <div className="h-3 bg-raise rounded w-1/2" />
              <div className="h-6 bg-raise rounded w-1/3" />
            </div>
          ))}
        </div>
      ) : items.length > 0 ? (
        <>
          <div ref={gridRef} className="grid grid-cols-2 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-2 sm:gap-4 md:gap-5">
            {items.map((p) => (
              <ProductCard key={p.id} product={p} />
            ))}
          </div>

          {/* Properly Aligned Backend Pagination Bar */}
          {totalPages > 1 && (
            <div className="mt-8 pt-6 border-t border-line flex flex-col sm:flex-row items-center justify-between gap-4">
              {/* Left Item Counter */}
              <div className="text-xs text-fg-2 font-medium order-2 sm:order-1 text-center sm:text-left">
                Showing <strong className="text-fg font-bold">{startIndex + 1}</strong>–<strong className="text-fg font-bold">{endIndex}</strong> of <strong className="text-fg font-bold">{totalCount}</strong> products
                <span className="text-fg-2 ml-1.5">(Page {currentPage} of {totalPages})</span>
              </div>

              {/* Right Pagination Navigation */}
              <div className="flex items-center gap-1 sm:gap-1.5 order-1 sm:order-2 flex-wrap justify-center">
                {/* Previous Page */}
                <button
                  type="button"
                  onClick={() => handlePageChange(currentPage - 1)}
                  disabled={currentPage <= 1 || loading}
                  className="inline-flex items-center gap-1 px-3 py-1.5 rounded-md border border-line bg-card text-xs font-semibold text-fg hover:bg-raise disabled:opacity-40 disabled:pointer-events-none transition-all shadow-2xs cursor-pointer"
                  aria-label="Previous page"
                >
                  <ChevronLeft className="w-3.5 h-3.5" />
                  <span className="hidden sm:inline">Prev</span>
                </button>

                {/* Page Number Pills */}
                {getPageNumbers().map((num, idx) => {
                  if (num === "...") {
                    return (
                      <span key={`dots-${idx}`} className="px-2 py-1 text-xs text-fg-2 select-none">
                        ...
                      </span>
                    );
                  }
                  const pageNum = num as number;
                  const isActive = pageNum === currentPage;
                  return (
                    <button
                      key={pageNum}
                      type="button"
                      onClick={() => handlePageChange(pageNum)}
                      disabled={loading}
                      className={`min-w-[34px] h-[34px] px-2.5 rounded-md text-xs font-bold transition-all cursor-pointer flex items-center justify-center ${
                        isActive
                          ? "bg-solid text-white shadow-xs"
                          : "bg-card text-fg border border-line hover:border-fg hover:bg-raise"
                      }`}
                      aria-label={`Page ${pageNum}`}
                      aria-current={isActive ? "page" : undefined}
                    >
                      {pageNum}
                    </button>
                  );
                })}

                {/* Next Page */}
                <button
                  type="button"
                  onClick={() => handlePageChange(currentPage + 1)}
                  disabled={currentPage >= totalPages || loading}
                  className="inline-flex items-center gap-1 px-3 py-1.5 rounded-md border border-line bg-card text-xs font-semibold text-fg hover:bg-raise disabled:opacity-40 disabled:pointer-events-none transition-all shadow-2xs cursor-pointer"
                  aria-label="Next page"
                >
                  <span className="hidden sm:inline">Next</span>
                  <ChevronRight className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          )}
        </>
      ) : (
        <div className="bg-card border border-dashed border-line rounded-lg p-12 text-center">
          <Package className="w-10 h-10 text-slate-300 mx-auto mb-3" />
          <h3 className="font-bold text-fg text-base mb-1">No products match your filter</h3>
          <p className="text-xs text-fg-2 max-w-sm mx-auto mb-4">
            Try selecting &ldquo;All Products&rdquo; or adjusting your search keywords.
          </p>
          <button
            type="button"
            onClick={() => {
              handleSelectCategory("all");
              setSearchQuery("");
            }}
            className="px-4 py-2 rounded-lg bg-brand text-on-brand text-xs font-bold hover:bg-brand-hover transition-colors cursor-pointer"
          >
            Reset Filters
          </button>
        </div>
      )}

      {/* Interactive Sort Modal (Bottom Sheet on Mobile, Centered on Desktop) */}
      <SortModal
        isOpen={sortModalOpen}
        onClose={() => setSortModalOpen(false)}
        currentSort={sortBy}
        onSelectSort={handleSortChange}
        totalProductsCount={totalCount}
      />
    </section>
  );
}
