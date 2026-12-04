import { DEFAULT_OG_IMAGES } from "@/lib/seo";
import React from "react";
import Link from "next/link";
import { Metadata } from "next";
import { Filter, Layers, ArrowUpDown, Search, RotateCcw, Box } from "lucide-react";
import ProductCard from "@/components/product/ProductCard";
import PageHero from "@/components/storefront/PageHero";
import MobileFilterSortBar from "@/components/product/MobileFilterSortBar";
import Pagination from "@/components/Pagination";
import { getCategories, getProducts } from "@/lib/api";

const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL || "https://theprintplanet.co.in";

export const revalidate = 60;

export const metadata: Metadata = {
  title: "ID Card Supplies Wholesale",
  description:
    "Wholesale catalogue from The Print Planet, Bengaluru: lanyards, PVC ID card holders and RFID cards with prices.",
  alternates: {
    canonical: `${SITE_URL}/products`,
  },
  openGraph: {
    images: DEFAULT_OG_IMAGES,
    title: "ID Card Supplies Wholesale | The Print Planet",
    description: "Factory direct catalog of lanyards, ID holders and RFID cards.",
    url: `${SITE_URL}/products`,
    siteName: "The Print Planet",
    type: "website",
  },
};

interface ProductsPageProps {
  searchParams: Promise<{
    category?: string;
    search?: string;
    material?: string;
    color?: string;
    ordering?: string;
    page?: string;
  }>;
}

export default async function ProductsPage({ searchParams }: ProductsPageProps) {
  const params = await searchParams;
  const currentPage = params.page ? parseInt(params.page, 10) : 1;

  const [categories, productsData] = await Promise.all([
    getCategories(),
    getProducts({
      category: params.category,
      search: params.search,
      material: params.material,
      color: params.color,
      ordering: params.ordering,
      page: currentPage,
    }),
  ]);

  const validCategories = (categories || []).filter((c) => (c.products_count ?? 0) > 0);
  const mainCategories = (
    validCategories.filter((c) => !c.parent).length > 0
      ? validCategories.filter((c) => !c.parent)
      : validCategories
  ).sort((a, b) => (b.products_count ?? 0) - (a.products_count ?? 0));

  const activeCategory = (categories || []).find((c) => c.slug === params.category);
  const totalPages = Math.ceil(productsData.count / 24);
  const totalCatalogCount =
    validCategories.filter((c) => !c.parent).reduce((sum, c) => sum + (c.products_count || 0), 0) ||
    productsData.count;

  return (
    <div>
      <PageHero
        title={activeCategory ? activeCategory.name : "ID card supplies"}
        lead={activeCategory?.description || undefined}
        crumbs={[
          { label: "Products", href: "/products" },
          ...(activeCategory ? [{ label: activeCategory.name }] : []),
        ]}
      />
      <div className="max-w-7xl mx-auto px-3 sm:px-6 py-6 sm:py-8 space-y-6">
      {/* Mobile-Only Filter & Sort Bar with Small Modal Trigger */}
      <MobileFilterSortBar
        categories={validCategories}
        activeCategory={params.category}
        activeOrdering={params.ordering}
        activeSearch={params.search}
        totalCount={productsData.count}
        basePath="/products"
      />

      {/* Main Layout: Filter Sidebar + Products Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Left Filter Sidebar (Desktop only) */}
        <aside className="hidden lg:block lg:col-span-3 space-y-6 bg-raise p-5 rounded-lg border border-line">
          <div className="flex items-center justify-between border-b border-line pb-3">
            <span className="font-bold text-sm text-fg flex items-center gap-1.5">
              <Filter className="w-4 h-4 text-fg-2" /> Filter Catalogue
            </span>
            {(params.category || params.search || params.material || params.color || params.ordering) && (
              <Link
                href="/products"
                className="text-[11px] text-bad font-semibold flex items-center gap-1 hover:underline"
              >
                <RotateCcw className="w-3 h-3" /> Clear
              </Link>
            )}
          </div>

          {/* Search Filter Form */}
          <form method="get" action="/products" className="space-y-3">
            {params.category && <input type="hidden" name="category" value={params.category} />}
            <label htmlFor="field-keyword-search" className="block text-xs font-bold text-fg">Keyword Search</label>
            <div className="relative">
              <input id="field-keyword-search"
                type="text"
                name="search"
                aria-label="Search products"
                defaultValue={params.search || ""}
                placeholder="Model code, size..."
                className="w-full bg-card border border-line rounded-md pl-8 pr-3 py-2 text-xs text-fg outline-none focus:border-line-2"
              />
              <Search className="w-3.5 h-3.5 text-fg-3 absolute left-2.5 top-1/2 -translate-y-1/2" />
            </div>
            <button
              type="submit"
              className="w-full bg-brand hover:bg-brand-hover text-on-brand py-2 rounded-md text-xs font-semibold transition-colors shadow-xs"
            >
              Filter
            </button>
          </form>

          {/* Hierarchical Categories Filter List */}
          <div>
            <label className="block text-xs font-bold text-fg mb-2 flex items-center justify-between">
              <span>Category Sector</span>
              <span className="text-[10px] text-fg-3 font-semibold">{validCategories.length} lines</span>
            </label>
            <div className="space-y-1.5 max-h-[460px] overflow-y-auto pr-1 text-xs">
              <Link
                href={`/products${params.search ? `?search=${encodeURIComponent(params.search)}` : ""}`}
                className={`flex items-center justify-between px-3 py-2 rounded-md transition-colors ${
                  !params.category ? "bg-solid text-white font-bold shadow-xs" : "text-fg-2 hover:bg-card"
                }`}
              >
                <span>All Wholesale Products</span>
                <span className={`text-[10px] px-1.5 py-0.5 rounded ${!params.category ? "bg-fg/20 text-white" : "bg-line text-fg-2"}`}>
                  {totalCatalogCount}
                </span>
              </Link>

              {mainCategories.map((mainCat) => {
                const isMainSelected = params.category === mainCat.slug;
                const childSubs = validCategories
                  .filter((c) => c.parent === mainCat.id)
                  .sort((a, b) => (b.products_count ?? 0) - (a.products_count ?? 0));
                const hasSelectedChild = childSubs.some((s) => s.slug === params.category);

                return (
                  <div key={mainCat.id} className="space-y-1 pt-1">
                    <Link
                      href={`/products?category=${mainCat.slug}${params.search ? `&search=${encodeURIComponent(params.search)}` : ""}`}
                      className={`flex items-center justify-between px-3 py-2 rounded-md transition-colors ${
                        isMainSelected
                          ? "bg-solid text-white font-bold shadow-xs"
                          : hasSelectedChild
                          ? "bg-raise text-fg-2 font-bold"
                          : "text-fg font-semibold hover:bg-card"
                      }`}
                    >
                      <span className="truncate pr-1">{mainCat.name}</span>
                      <span className={`text-[10px] px-1.5 py-0.5 rounded shrink-0 ${isMainSelected ? "bg-fg/20 text-white" : "bg-line text-fg-2"}`}>
                        {mainCat.products_count}
                      </span>
                    </Link>

                    {childSubs.length > 0 && (
                      <div className="pl-3 border-l-2 border-line space-y-0.5 py-0.5 ml-2">
                        {childSubs.map((sub) => {
                          const isSubSelected = params.category === sub.slug;
                          return (
                            <Link
                              key={sub.id}
                              href={`/products?category=${sub.slug}${params.search ? `&search=${encodeURIComponent(params.search)}` : ""}`}
                              className={`flex items-center justify-between px-2 py-1 rounded-lg text-[11px] transition-colors ${
                                isSubSelected
                                  ? "bg-solid text-white font-bold"
                                  : "text-fg-2 hover:text-fg-2 hover:bg-card"
                              }`}
                            >
                              <span className="truncate pr-1">{sub.name}</span>
                              <span className={`text-[9px] px-1.5 py-0.5 rounded shrink-0 ${isSubSelected ? "bg-fg/20 text-white" : "text-fg-3"}`}>
                                {sub.products_count}
                              </span>
                            </Link>
                          );
                        })}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        </aside>

        {/* Right Product Grid Area */}
        <section className="lg:col-span-9 space-y-6">
          {/* Top Sort & Count Bar */}
          <div className="bg-card p-3.5 rounded-md border border-line flex flex-wrap items-center justify-between gap-4">
            <h2 className="text-xs font-normal text-fg-2">
              Showing <strong className="text-fg">{productsData.results.length}</strong> of{" "}
              <strong className="text-fg">{productsData.count}</strong> products
            </h2>

            {/* Sort Dropdown */}
            <div className="flex items-center gap-2 text-xs">
              <ArrowUpDown className="w-3.5 h-3.5 text-fg-3" />
              <span className="text-fg-2">Sort by:</span>
              <div className="flex items-center gap-1.5">
                {[
                  { label: "Default", val: "display_order" },
                  { label: "Price: Low to High", val: "price" },
                  { label: "Price: High to Low", val: "-price" },
                  { label: "Name", val: "name" },
                ].map((s) => (
                  <Link
                    key={s.val}
                    href={`/products?${new URLSearchParams({
                      ...(params.category ? { category: params.category } : {}),
                      ...(params.search ? { search: params.search } : {}),
                      ordering: s.val,
                    }).toString()}`}
                    className={`px-2.5 py-1 rounded text-xs transition-colors ${
                      (params.ordering || "display_order") === s.val
                        ? "bg-solid text-white font-bold"
                        : "bg-raise text-fg hover:bg-line"
                    }`}
                  >
                    {s.label}
                  </Link>
                ))}
              </div>
            </div>
          </div>

          {/* Products Grid */}
          {productsData.results.length > 0 ? (
            <div className="grid grid-cols-2 sm:grid-cols-2 md:grid-cols-3 gap-2 sm:gap-4 md:gap-5">
              {productsData.results.map((product) => (
                <ProductCard key={product.id} product={product} />
              ))}
            </div>
          ) : (
            <div className="bg-card border border-line rounded-lg p-12 text-center space-y-4">
              <Box className="w-16 h-16 text-slate-300 mx-auto stroke-[1.5]" />
              <div>
                <h3 className="text-base font-bold text-fg">No products found matching filters</h3>
                <p className="text-xs text-fg-2 mt-1 max-w-sm mx-auto">
                  Try adjusting your search keywords or clearing active filters to view all available reference products.
                </p>
              </div>
              <Link
                href="/products"
                className="inline-block bg-brand text-on-brand text-xs font-bold py-2.5 px-5 rounded-lg hover:bg-brand-hover transition-colors"
              >
                Reset All Filters
              </Link>
            </div>
          )}

          {/* Proper Responsive Pagination */}
          <Pagination
            currentPage={currentPage}
            totalPages={totalPages}
            totalCount={productsData.count}
            pageSize={24}
            basePath="/products"
            queryParams={{
              category: params.category,
              search: params.search,
              ordering: params.ordering,
              material: params.material,
              color: params.color,
            }}
          />
        </section>
      </div>
      </div>
    </div>
  );
}
