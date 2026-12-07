"use client";

import { belowMoqMessage, isOrderable, isOutOfStock, stockBelowMoq } from "@/lib/stock";
import { quantityMax, quantityStep } from "@/lib/quantity";
import { enterStep } from "@/lib/motion";
import QuantityStepper from "@/components/product/QuantityStepper";
import React, { useEffect, useRef, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import {
  MessageSquare,
  Shield,
  Layers,
  Box,
  Truck,
  MessageCircle,
  Mail,
  ZoomIn,
  Check,
  Copy,
  Clock,
  FileCheck2,
  Printer,
  ChevronRight,
  Info,
  ShoppingBag,
  UploadCloud,
  FileText,
  Sliders,
  Sparkles,
  Paperclip,
} from "lucide-react";
import { Product } from "@/lib/types";
import { formatCategoryName, formatProductName, getProductImageUrl, sizedImage } from "@/lib/formatters";
import { useCart } from "@/lib/cart";
import EnquiryModal from "@/components/EnquiryModal";
import ImageLightboxModal from "./ImageLightboxModal";
import { trackUserCheckedProduct } from "@/lib/api";
import { formatSpecValue, productDetails, productSummary, unitCount } from "@/lib/productCopy";

interface ProductDetailClientProps {
  product: Product;
}

export default function ProductDetailClient({ product }: ProductDetailClientProps) {
  const { addItem } = useCart();
  const outOfStock = isOutOfStock(product);
  const belowMoq = stockBelowMoq(product);
  const cannotOrder = !isOrderable(product);
  const [modalOpen, setModalOpen] = useState(false);
  const [lightboxOpen, setLightboxOpen] = useState(false);
  const [copiedSku, setCopiedSku] = useState(false);

  // Customization & Ordering options
  // No stored MOQ means the owner has not set one: order from 1, but never advertise "1 unit MOQ".
  const hasMoq = Boolean(product.minimum_order_quantity);
  const moq = product.minimum_order_quantity || 1;
  const [quantity, setQuantity] = useState<number>(moq);
  const [selectedMaterial, setSelectedMaterial] = useState<string>(product.material || "");
  const [selectedDimensions, setSelectedDimensions] = useState<string>(product.dimensions || "Standard");
  const [customText, setCustomText] = useState<string>("");
  const [artworkFile, setArtworkFile] = useState<File | null>(null);
  const [addedSuccess, setAddedSuccess] = useState<boolean>(false);

  const initialImage = getProductImageUrl(product);

  const [selectedImage, setSelectedImage] = useState<string>(initialImage);
  const [imgError, setImgError] = useState(false);
  const [imgLoaded, setImgLoaded] = useState(false);
  const mainImageRef = useRef<HTMLImageElement | null>(null);

  useEffect(() => {
    setSelectedImage(initialImage);
    setImgError(false);
    setImgLoaded(false);
  }, [initialImage]);

  useEffect(() => {
    setImgLoaded(false);
    const img = mainImageRef.current;
    if (img?.complete && img.naturalWidth > 0) {
      setImgLoaded(true);
    }
  }, [selectedImage]);

  useEffect(() => {
    if (product?.id) {
      trackUserCheckedProduct(product.id);
    }
  }, [product?.id]);

  // Image rows carry their own secure_url; getProductImageUrl expects a product, not an image row.
  const galleryUrls = (product.images ?? [])
    .map((img) => img.secure_url?.trim())
    .filter((url): url is string => Boolean(url));
  const imagesList = galleryUrls.length > 0 ? galleryUrls : [getProductImageUrl(product)];

  const whatsappMessage = encodeURIComponent(
    `Hello The Print Planet, I want to order ${formatProductName(product.name)} (SKU: ${product.sku}, Qty: ${quantity}${
      selectedMaterial ? `, Material: ${selectedMaterial}` : ""
    }${customText ? `, Custom Text: "${customText}"` : ""}). Please share price quote and dispatch time.`
  );

  const handleCopySku = () => {
    if (product.sku) {
      navigator.clipboard.writeText(product.sku);
      setCopiedSku(true);
      setTimeout(() => setCopiedSku(false), 2000);
    }
  };

  const handleAddToCart = () => {
    addItem(product, quantity, {
      material: selectedMaterial || undefined,
      size: selectedDimensions,
      customText: customText || undefined,
      artworkName: artworkFile?.name || undefined,
    });
    setAddedSuccess(true);
    setTimeout(() => setAddedSuccess(false), 2000);
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      setArtworkFile(e.target.files[0]);
    }
  };

  // Material alternatives
  // Only offer the material this product is actually made in; a generic list showed PVC and satin on machines.
  const availableMaterials = product.material ? [product.material] : [];

  return (
    <>
      <div data-enter className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-start">
        {/* ========================================================= */}
        {/* LEFT COLUMN: Gallery & Trust Highlights (5 Cols)          */}
        {/* ========================================================= */}
        <div className="lg:col-span-5 space-y-4 lg:sticky lg:top-24 lg:self-start">
          {/* Main Hero Image */}
          <div
            data-enter-media
            onClick={() => setLightboxOpen(true)}
            className="relative w-full pt-[90%] sm:pt-[100%] bg-photo rounded-lg border border-line overflow-hidden cursor-zoom-in group select-none shadow-xs"
            title="Click to zoom high-resolution preview"
          >
            {!imgLoaded && !imgError && (
              <div className="absolute inset-0 skeleton pointer-events-none z-10" />
            )}

            {!imgError && selectedImage ? (
              <img
                ref={mainImageRef}
                src={sizedImage(selectedImage, 900)}
                fetchPriority="high"
                alt={formatProductName(product.name)}
                onLoad={() => setImgLoaded(true)}
                onError={() => {
                  if (selectedImage !== "/placeholder-product.svg") {
                    setSelectedImage("/placeholder-product.svg");
                  } else {
                    setImgError(true);
                  }
                }}
                className={`absolute inset-0 w-full h-full object-contain p-4 sm:p-8 mix-blend-multiply group-hover:scale-[1.03] transition-[transform,opacity] duration-500 ease-out ${
                  imgLoaded ? "opacity-100" : "opacity-0"
                }`}
                decoding="async"
              />
            ) : (
              <div className="absolute inset-0 flex flex-col items-center justify-center p-6 text-fg-3">
                <Box className="w-16 h-16 stroke-[1.5] mb-2 text-slate-300" />
                <span className="text-xs font-semibold text-fg-3">Manufactured Product Spec</span>
              </div>
            )}

            {/* In stock badge */}
            <div className="absolute bottom-3 left-3 flex items-center gap-1.5 text-[10px] font-semibold text-fg-2 bg-card/90 backdrop-blur-xs px-2.5 py-1 rounded-md border border-line shadow-2xs">
              <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
              <span>In Stock • Ready to Dispatch in 24–48h</span>
            </div>

            <div className="absolute top-3 right-3 text-fg-3 group-hover:text-fg-2 transition-colors">
              <ZoomIn className="w-4 h-4" />
            </div>
          </div>

          {/* Thumbnail Gallery */}
          {imagesList.length > 1 && (
            <div className="flex gap-2 overflow-x-auto pb-1 scrollbar-thin">
              {imagesList.map((imgUrl, idx) => (
                <button
                  key={idx}
                  type="button"
                  onClick={() => setSelectedImage(imgUrl)}
                  className={`w-16 h-16 rounded-md bg-photo border p-1 shrink-0 overflow-hidden transition-all ${
                    selectedImage === imgUrl
                      ? "border-brand ring-2 ring-brand/30"
                      : "border-line hover:border-slate-400 opacity-75 hover:opacity-100"
                  }`}
                  aria-label={`Select product image ${idx + 1}`}
                >
                  <img
                    src={sizedImage(imgUrl, 160)}
                    loading="lazy"
                    alt={`${formatProductName(product.name)} view ${idx + 1}`}
                    className="w-full h-full object-contain mix-blend-multiply"
                  />
                </button>
              ))}
            </div>
          )}

          <ul className="flex flex-wrap gap-x-5 gap-y-1.5 text-sm text-fg-2">
            <li className="flex items-center gap-1.5">
              <FileCheck2 className="w-4 h-4 text-fg-2" aria-hidden="true" /> GST invoice
            </li>
            <li className="flex items-center gap-1.5">
              <Truck className="w-4 h-4 text-fg-2" aria-hidden="true" /> Delivery across India
            </li>
          </ul>
        </div>

        {/* ========================================================= */}
        {/* RIGHT COLUMN: Customization, Pricing & Ordering (7 Cols)   */}
        {/* ========================================================= */}
        <div className="lg:col-span-7 space-y-6">
          {/* Header & Title */}
          <div className="space-y-2">
            <div data-enter-item style={enterStep(0)} className="flex flex-wrap items-center gap-2 text-xs">
              <Link
                href={`/categories/${product.category.slug}`}
                className="text-[11px] font-bold uppercase tracking-wider text-fg-2 hover:underline"
              >
                {formatCategoryName(product.category.name)}
              </Link>

              {/* SKU Pill with Copy */}
              <button
                type="button"
                onClick={handleCopySku}
                className="flex items-center gap-1 bg-raise hover:bg-line text-fg-2 px-2.5 py-0.5 rounded-md border border-line font-mono text-[11px] font-semibold transition-colors"
                title="Click to copy SKU"
              >
                <span>SKU: {product.sku}</span>
                {copiedSku ? (
                  <Check className="w-3 h-3 text-ok" />
                ) : (
                  <Copy className="w-3 h-3 text-fg-3" />
                )}
              </button>
            </div>

            <h1 data-enter-item style={enterStep(1)} className="text-2xl sm:text-3xl font-extrabold text-fg tracking-tight leading-snug">
              {formatProductName(product.name)}
            </h1>
            {belowMoq && (
              <p role="status" className="rounded-md bg-amber-50 border border-amber-200 px-3 py-2 text-sm text-amber-900">
                {belowMoqMessage(product.stock_quantity as number)}
              </p>
            )}
            {outOfStock && (
              <p role="status" className="inline-block rounded-full bg-solid px-3 py-1 text-xs font-bold uppercase tracking-wide text-white">
                Out of stock
              </p>
            )}

            <p className="text-xs sm:text-sm text-fg-2 leading-relaxed">
              {productSummary(product)}
            </p>
          </div>

          {/* Pricing Banner */}
          <div className="p-4 sm:p-5 bg-raise rounded-lg border border-line space-y-2">
            <div className="flex flex-wrap items-baseline justify-between gap-3">
              <div>
                <span className="text-[10px] font-bold uppercase tracking-wider text-fg-3 block">
                  Wholesale Factory Price
                </span>
                {product.price_display ? (
                  <div className="text-2xl sm:text-3xl font-extrabold text-fg tracking-tight tabular-nums">
                    {product.price_display}
                  </div>
                ) : product.price ? (
                  <div className="text-2xl sm:text-3xl font-extrabold text-fg tracking-tight">
                    ₹{Number(product.price).toLocaleString("en-IN")}{" "}
                    <span className="text-xs font-semibold text-fg-3">/ unit</span>
                  </div>
                ) : (
                  <div className="text-xl font-bold text-fg-2">
                    Direct Wholesale Quote
                  </div>
                )}
                <span className="text-[10px] text-fg-3 block mt-0.5">
                  Ex-factory Bengaluru • Tiered wholesale volume pricing available
                </span>
              </div>

              <div className="text-left sm:text-right">
                <span className="text-[10px] font-bold uppercase tracking-wider text-fg-3 block">
                  Minimum Order
                </span>
                <span className="text-sm sm:text-base font-bold text-fg block">
                  {hasMoq ? `${unitCount(moq)} MOQ` : "Ask for MOQ"}
                </span>
                <span className="text-[10px] text-ok font-semibold block">
                  Volume discounts apply
                </span>
              </div>
            </div>
            <a
              href={`https://wa.me/919741808034?text=${whatsappMessage}`}
              target="_blank"
              rel="noopener noreferrer"
              className="mt-1 h-11 w-full bg-ok-strong hover:bg-ok-hover text-white rounded-md font-bold text-sm transition motion-reduce:transition-none flex items-center justify-center gap-2"
            >
              <MessageCircle className="w-4 h-4" aria-hidden="true" />
              <span>Get today&apos;s price on WhatsApp</span>
            </a>
          </div>

          {/* Customization Options Box */}
          <div className="p-5 bg-card rounded-lg border border-line shadow-xs space-y-4">
            <div className="flex items-center gap-2 border-b border-line pb-3">
              <Sliders className="w-4 h-4 text-fg-2" />
              <h2 className="text-sm font-bold text-fg">Configure &amp; Customize</h2>
            </div>

            {/* Material & Size Selector */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {availableMaterials.length > 0 && (
              <div>
                <label htmlFor="field-material-finish" className="block text-xs font-semibold text-fg-2 mb-1.5">
                  Material / Finish
                </label>
                <select id="field-material-finish" aria-label="Material / Finish"
                  value={selectedMaterial}
                  onChange={(e) => setSelectedMaterial(e.target.value)}
                  className="w-full bg-raise border border-line rounded-md px-3 py-2 text-xs font-medium text-fg outline-none focus:border-line-2"
                >
                  {availableMaterials.map((mat) => (
                    <option key={mat} value={mat}>
                      {mat}
                    </option>
                  ))}
                </select>
              </div>
              )}

              <div>
                <label htmlFor="field-dimensions-format" className="block text-xs font-semibold text-fg-2 mb-1.5">
                  Dimensions / Format
                </label>
                <input id="field-dimensions-format" aria-label="Dimensions / Format"
                  type="text"
                  value={selectedDimensions}
                  onChange={(e) => setSelectedDimensions(e.target.value)}
                  className="w-full bg-raise border border-line rounded-md px-3 py-2 text-xs font-medium text-fg outline-none focus:border-line-2"
                />
              </div>
            </div>

            {/* Custom Branding Text Field */}
            <div>
              <label htmlFor="field-custom-branding-text-organization" className="block text-xs font-semibold text-fg-2 mb-1">
                Custom Branding Text / Organization Name (Optional)
              </label>
              <input id="field-custom-branding-text-organization" aria-label="Custom Branding Text / Organization Name (Optional)"
                type="text"
                placeholder="e.g. Acme Corp 2026, Bangalore Tech Summit..."
                value={customText}
                onChange={(e) => setCustomText(e.target.value)}
                className="w-full bg-raise border border-line rounded-md px-3 py-2 text-xs text-fg placeholder-slate-400 outline-none focus:border-line-2"
              />
            </div>

            {/* Artwork / Logo Upload Dropzone */}
            <div>
              <label className="block text-xs font-semibold text-fg-2 mb-1">
                Upload Artwork or Logo (PDF, AI, CDR, PNG, JPG under 10MB)
              </label>
              <label className="border-2 border-dashed border-line hover:border-line-2/60 rounded-md p-3 flex items-center justify-between gap-3 cursor-pointer bg-raise/50 hover:bg-raise/40 transition-colors">
                <div className="flex items-center gap-2.5">
                  <div className="w-8 h-8 rounded-lg bg-fg/10 text-fg-2 flex items-center justify-center shrink-0">
                    <UploadCloud className="w-4 h-4" />
                  </div>
                  <div className="text-left">
                    <span className="text-xs font-semibold text-fg block truncate">
                      {artworkFile ? artworkFile.name : "Choose or drag logo/artwork file"}
                    </span>
                    <span className="text-[10px] text-fg-3 block">
                      Free digital proofing included with your order
                    </span>
                  </div>
                </div>
                <input
                  type="file"
                  onChange={handleFileChange}
                  accept=".pdf,.ai,.cdr,.png,.jpg,.jpeg,.zip"
                  className="hidden"
                />
                <span className="text-[11px] font-bold text-fg-2 px-3 py-1 bg-card border border-line rounded-lg shadow-2xs">
                  Browse
                </span>
              </label>
            </div>

            {/* Quantity Selector & Tier Pricing */}
            <div className="pt-2 border-t border-line flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <span className="text-xs font-semibold text-fg-2 block">Order Quantity</span>
                {hasMoq && <span className="text-[10px] text-fg-3 block">MOQ: {unitCount(moq)}</span>}
              </div>

              <QuantityStepper
                value={quantity}
                onChange={setQuantity}
                min={moq}
                max={quantityMax(product.stock_quantity)}
                step={quantityStep(moq)}
              />
            </div>

            {/* Action Buttons */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 pt-2">
              {/* One primary action; the other two are outlines so the order is clear. */}
              <button
                type="button"
                onClick={handleAddToCart}
                disabled={cannotOrder}
                className="sm:col-span-3 h-12 bg-brand hover:bg-brand-hover active:scale-[0.98] text-on-brand px-4 rounded-md font-bold text-sm transition motion-reduce:transition-none motion-reduce:active:scale-100 flex items-center justify-center gap-2 disabled:cursor-not-allowed disabled:opacity-40"
              >
                {addedSuccess ? (
                  <>
                    <Check className="w-4 h-4" aria-hidden="true" />
                    <span>Added to quote list</span>
                  </>
                ) : (
                  <>
                    <ShoppingBag className="w-4 h-4" aria-hidden="true" />
                    <span>{outOfStock ? "Out of stock" : belowMoq ? "Contact us to order" : "Add to quote"}</span>
                  </>
                )}
              </button>

              <button
                type="button"
                onClick={() => setModalOpen(true)}
                className="sm:col-span-2 h-12 border border-fg text-fg hover:bg-solid hover:text-white active:scale-[0.98] px-4 rounded-md font-bold text-sm transition motion-reduce:transition-none motion-reduce:active:scale-100 flex items-center justify-center gap-2"
              >
                <FileText className="w-4 h-4" aria-hidden="true" />
                <span>Formal quotation</span>
              </button>

              <a
                href={`https://wa.me/919741808034?text=${whatsappMessage}`}
                target="_blank"
                rel="noopener noreferrer"
                className="h-12 border border-ok-strong text-ok hover:bg-ok-hover hover:text-white active:scale-[0.98] px-4 rounded-md font-bold text-sm transition motion-reduce:transition-none motion-reduce:active:scale-100 flex items-center justify-center gap-2"
              >
                <MessageCircle className="w-4 h-4" aria-hidden="true" />
                <span>WhatsApp</span>
              </a>
            </div>

            {/* CR-80 Standard Compliance Note */}
            {(product.category?.slug === "pvc-id-card-consumable" ||
              product.category?.slug === "id-card-holder" ||
              product.name?.toLowerCase().includes("pvc") ||
              product.name?.toLowerCase().includes("cr80") ||
              product.name?.toLowerCase().includes("cr-80")) && (
              <div className="p-3 rounded-lg bg-raise border border-line text-fg-2 text-xs flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <Shield className="w-4 h-4 text-brand shrink-0" />
                  <span className="font-semibold text-fg">ISO/IEC 7810 Standard:</span>
                  <span className="text-[11px] text-fg-2">85.60 × 53.98 mm • 0.76 mm (30 mil) • 3.18mm corners</span>
                </div>
                <span className="text-[10px] font-mono font-bold text-ok bg-ok/15/80 px-2 py-0.5 rounded">
                  ATM Size
                </span>
              </div>
            )}
          </div>

          {/* Description and specifications stay in the page, so buyers and search engines both get them. */}
          <div className="pt-4 border-t border-line space-y-6">
            <section aria-labelledby="product-details">
              <h2 id="product-details" className="text-lg font-bold text-fg">
                Product details
              </h2>
              <p className="mt-2 whitespace-pre-line leading-relaxed text-sm text-fg-2">
                {productDetails(product)}
              </p>
            </section>

            <section aria-labelledby="product-specs" className="space-y-2">
              <h2 id="product-specs" className="text-lg font-bold text-fg">
                Specifications
              </h2>
            {/* Specs Table */}
              <div className="border border-line rounded-md overflow-hidden shadow-2xs">
                <table className="w-full text-xs text-left">
                  <tbody>
                    <tr className="bg-raise">
                      <td className="py-2.5 px-4 font-semibold text-fg-3 border-b border-line w-2/5">
                        SKU
                      </td>
                      <td className="py-2.5 px-4 font-bold text-fg font-mono border-b border-line w-3/5">
                        {product.sku}
                      </td>
                    </tr>
                    <tr className="bg-card">
                      <td className="py-2.5 px-4 font-semibold text-fg-3 border-b border-line">
                        Category
                      </td>
                      <td className="py-2.5 px-4 font-bold text-fg border-b border-line uppercase">
                        {formatCategoryName(product.category?.name || "General Catalog")}
                      </td>
                    </tr>
                    {product.material && (
                      <tr className="bg-raise">
                        <td className="py-2.5 px-4 font-semibold text-fg-3 border-b border-line">
                          Material
                        </td>
                        <td className="py-2.5 px-4 font-bold text-fg border-b border-line">
                          {product.material}
                        </td>
                      </tr>
                    )}
                    {product.dimensions && (
                      <tr className="bg-card">
                        <td className="py-2.5 px-4 font-semibold text-fg-3 border-b border-line">
                          Size
                        </td>
                        <td className="py-2.5 px-4 font-bold text-fg border-b border-line">
                          {formatSpecValue(product.dimensions)}
                        </td>
                      </tr>
                    )}
                    {product.color && (
                      <tr className="bg-raise">
                        <td className="py-2.5 px-4 font-semibold text-fg-3 border-b border-line">
                          Finish
                        </td>
                        <td className="py-2.5 px-4 font-bold text-fg border-b border-line">
                          {product.color}
                        </td>
                      </tr>
                    )}
                    {product.specifications &&
                      Object.entries(product.specifications).map(([key, val], idx) => (
                        <tr
                          key={key}
                          className={idx % 2 === 0 ? "bg-raise" : "bg-card"}
                        >
                          <td className="py-2.5 px-4 font-semibold text-fg-3 border-b border-line">
                            {key}
                          </td>
                          <td className="py-2.5 px-4 font-bold text-fg border-b border-line">
                            {formatSpecValue(val)}
                          </td>
                        </tr>
                      ))}
                  </tbody>
                </table>
              </div>
            </section>
          </div>
        </div>
      </div>

      {/* Mobile Sticky Bottom Action Bar */}
      <div className="sm:hidden fixed bottom-0 left-0 right-0 z-40 bg-card/95 backdrop-blur-md border-t border-line p-2.5 px-3 flex items-center justify-between gap-2 shadow-xl">
        <div className="min-w-0 pr-1">
          <div className="text-base font-extrabold text-fg truncate leading-none">
            {product.price_display || (product.price ? `₹${product.price}` : "Wholesale Quote")}
          </div>
          <span className="text-[9px] font-mono text-fg-3 truncate block mt-0.5">
            SKU: {product.sku}
          </span>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            onClick={handleAddToCart}
            disabled={cannotOrder}
            className="bg-solid text-white py-2 px-3.5 rounded-md font-bold text-xs flex items-center gap-1 shadow-xs disabled:cursor-not-allowed disabled:opacity-40"
          >
            <ShoppingBag className="w-3.5 h-3.5" />
            <span>Add to Cart</span>
          </button>

          <button
            type="button"
            onClick={() => setModalOpen(true)}
            className="bg-solid text-white py-2 px-3 rounded-md font-bold text-xs flex items-center gap-1 shadow-xs"
          >
            <span>Quote</span>
          </button>
        </div>
      </div>

      {/* Spacing safeguard */}
      <div className="sm:hidden h-12" />

      {/* Modal windows */}
      {modalOpen && (
        <EnquiryModal
          product={product}
          isOpen={modalOpen}
          onClose={() => setModalOpen(false)}
        />
      )}

      <ImageLightboxModal
        isOpen={lightboxOpen}
        onClose={() => setLightboxOpen(false)}
        images={imagesList.length > 0 ? imagesList : [selectedImage]}
        initialIndex={Math.max(0, imagesList.indexOf(selectedImage))}
        productName={formatProductName(product.name)}
      />
    </>
  );
}
