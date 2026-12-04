"use client";

import QuantityStepper from "@/components/product/QuantityStepper";
import { quantityMax, quantityStep } from "@/lib/quantity";
import React, { useState } from "react";
import Link from "next/link";
import { createPortal } from "react-dom";
import {
  X,
  ShoppingBag,
  MessageCircle,
  ExternalLink,
  ShieldCheck,
  Truck,
  Check,
} from "lucide-react";
import { Product } from "@/lib/types";
import { formatCategoryName, formatProductName, getProductImageUrl } from "@/lib/formatters";
import { useCart } from "@/lib/cart";
import { useOverlay } from "@/lib/useOverlay";
import { unitCount } from "@/lib/productCopy";
import { belowMoqMessage, isOrderable, stockBelowMoq } from "@/lib/stock";
import Image from "next/image";

interface QuickViewModalProps {
  product: Product;
  isOpen: boolean;
  onClose: () => void;
}

export default function QuickViewModal({
  product,
  isOpen,
  onClose,
}: QuickViewModalProps) {
  const { addItem } = useCart();
  const [selectedImage, setSelectedImage] = useState<string | null>(null);
  const [quantity, setQuantity] = useState<number>(
    product.minimum_order_quantity || 1
  );
  const [added, setAdded] = useState(false);
  const { mounted, ref } = useOverlay<HTMLDivElement>(isOpen, onClose, { autoAlpha: 0, y: 18, scale: 0.96 });

  if (!mounted) return null;

  const imagesList =
    product.images && product.images.length > 0
      ? product.images.map((img) => getProductImageUrl(img))
      : [getProductImageUrl(product)];

  const activeImage = selectedImage || imagesList[0] || "/placeholder-product.svg";
  const moq = product.minimum_order_quantity || 1;

  const handleAddToCart = () => {
    setAdded(true);
    addItem(product, Math.max(quantity, moq));
    setTimeout(() => {
      setAdded(false);
      onClose();
    }, 400);
  };

  const whatsappMessage = encodeURIComponent(
    `Hello The Print Planet, I need a quotation for ${formatProductName(product.name)} (SKU: ${
      product.sku
    }, MOQ: ${unitCount(moq)}).`
  );

  return createPortal(
    <div ref={ref} className="fixed inset-0 z-[90] flex items-center justify-center p-3 sm:p-4">
        {/* Backdrop */}
        <div
          data-backdrop
          onClick={onClose}
          className="fixed inset-0 bg-black/75 backdrop-blur-xs"
        />

        {/* Modal Window */}
        <div
          data-panel
          role="dialog"
          aria-modal="true"
          aria-label={formatProductName(product.name)}
          tabIndex={-1}
          className="relative w-full max-w-3xl bg-card rounded-lg shadow-2xl overflow-hidden z-10 border border-line outline-none"
        >
          {/* Close Button */}
          <button
            onClick={onClose}
            className="absolute top-3 right-3 z-20 w-8 h-8 rounded-full bg-raise hover:bg-line text-fg-2 flex items-center justify-center transition-colors"
            aria-label="Close"
          >
            <X className="w-4 h-4" />
          </button>

          <div className="grid grid-cols-1 md:grid-cols-2 max-h-[85vh] overflow-y-auto">
            {/* Image Gallery Column */}
            <div className="p-5 bg-raise flex flex-col justify-between border-b md:border-b-0 md:border-r border-line">
              <div className="relative aspect-square w-full rounded-md overflow-hidden bg-photo border border-line p-4 flex items-center justify-center">
                <Image
                  src={activeImage}
                  fill
                  sizes="(min-width: 768px) 40vw, 90vw"
                  unoptimized
                  alt={product.name}
                  onError={(e) => {
                    (e.target as HTMLImageElement).src = "/placeholder-product.svg";
                  }}
                  className="w-full h-full object-contain p-6 mix-blend-multiply"
                  loading="eager"
                  decoding="async"
                />
              </div>

              {/* Thumbnails */}
              {imagesList.length > 1 && (
                <div className="flex gap-2 mt-3 overflow-x-auto pb-1 scrollbar-none">
                  {imagesList.map((img, idx) => (
                    <button
                      key={idx}
                      type="button"
                      aria-label={`View image ${idx + 1}`}
                      onClick={() => setSelectedImage(img)}
                      className={`relative w-14 h-14 rounded-lg bg-card border overflow-hidden shrink-0 transition-all ${
                        activeImage === img ? "border-line-2 ring-2 ring-line-2/30" : "border-line opacity-70 hover:opacity-100"
                      }`}
                    >
                      <Image
                        src={img}
                        fill
                        sizes="56px"
                        unoptimized
                        alt=""
                        onError={(e) => {
                          (e.target as HTMLImageElement).src = "/placeholder-product.svg";
                        }}
                        className="w-full h-full object-contain p-1"
                        loading="lazy"
                        decoding="async"
                      />
                    </button>
                  ))}
                </div>
              )}

              {/* Quality & Delivery trust signals */}
              <div className="mt-4 pt-3 border-t border-line flex items-center justify-between text-[11px] text-fg-2">
                <span className="flex items-center gap-1 font-medium">
                  <ShieldCheck className="w-3.5 h-3.5 text-ok" /> Factory Verified
                </span>
                <span className="flex items-center gap-1 font-medium">
                  <Truck className="w-3.5 h-3.5 text-fg-2" /> PAN-India Dispatch
                </span>
              </div>
            </div>

            {/* Product Details Column */}
            <div className="p-5 sm:p-6 flex flex-col justify-between">
              <div className="space-y-3">
                {product.category && (
                  <span className="inline-block text-[10px] font-bold uppercase tracking-wider text-fg-2 bg-fg/10 px-2 py-0.5 rounded">
                    {formatCategoryName(product.category.name)}
                  </span>
                )}

                <h2 className="text-lg sm:text-xl font-bold text-fg leading-snug">
                  {formatProductName(product.name)}
                </h2>

                <div className="flex items-center gap-3 text-xs text-fg-2">
                  <span className="font-mono bg-raise border border-line px-2 py-0.5 rounded text-fg">
                    SKU: {product.sku}
                  </span>
                  {product.minimum_order_quantity && (
                    <span className="text-fg-2 font-medium font-mono">
                      MOQ: {unitCount(product.minimum_order_quantity)}
                    </span>
                  )}
                </div>

                {stockBelowMoq(product) && (
                  <p role="status" className="rounded-md bg-amber-50 border border-amber-200 px-3 py-2 text-xs text-amber-900">
                    {belowMoqMessage(product.stock_quantity as number)}
                  </p>
                )}
                <QuantityStepper
                  value={quantity}
                  onChange={setQuantity}
                  min={moq}
                  max={quantityMax(product.stock_quantity)}
                  step={quantityStep(moq)}
                />

                {/* Price */}
                <div className="pt-2 pb-1 border-y border-line">
                  {product.price_display ? (
                    <div className="text-xl sm:text-2xl font-bold font-mono text-fg">
                      {product.price_display}
                    </div>
                  ) : product.price ? (
                    <div className="text-xl sm:text-2xl font-bold font-mono text-fg">
                      ₹{Number(product.price).toLocaleString("en-IN")}{" "}
                      <span className="text-xs text-fg-2 font-normal">per unit</span>
                    </div>
                  ) : (
                    <div className="text-base font-bold text-fg-2">
                      Direct Wholesale Pricing on Request
                    </div>
                  )}
                </div>

                {/* Description excerpt */}
                <p className="text-xs text-fg-2 leading-relaxed line-clamp-3">
                  {product.short_description || product.description || "Premium industrial-grade materials engineered for custom printing, corporate identification, and high-volume merchandise."}
                </p>

                {/* Key specs pills */}
                <div className="grid grid-cols-2 gap-2 text-[11px] pt-1">
                  {product.material && (
                    <div className="p-2 rounded-lg bg-raise border border-line">
                      <span className="text-fg-2 block text-[9px] uppercase font-bold">Material</span>
                      <span className="font-semibold text-fg truncate block">{product.material}</span>
                    </div>
                  )}
                  {product.dimensions && (
                    <div className="p-2 rounded-lg bg-raise border border-line">
                      <span className="text-fg-2 block text-[9px] uppercase font-bold">Dimensions</span>
                      <span className="font-semibold text-fg truncate block">{product.dimensions}</span>
                    </div>
                  )}
                </div>
              </div>

              {/* Actions */}
              <div className="space-y-2.5 pt-5 mt-4 border-t border-line">
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={handleAddToCart}
                    disabled={!isOrderable(product)}
                    className="flex items-center justify-center gap-1.5 py-2.5 px-3 rounded-md bg-brand disabled:opacity-40 disabled:cursor-not-allowed hover:bg-brand-hover active:scale-98 text-on-brand text-xs font-semibold shadow-xs transition-all"
                  >
                    {added ? (
                      <>
                        <Check className="w-4 h-4 text-white" />
                        <span>Added to Cart</span>
                      </>
                    ) : (
                      <>
                        <ShoppingBag className="w-4 h-4" />
                        <span>Add to Cart / RFQ</span>
                      </>
                    )}
                  </button>

                  <a
                    href={`https://wa.me/919741808034?text=${whatsappMessage}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex items-center justify-center gap-1.5 py-2.5 px-3 rounded-md bg-ok-strong hover:bg-ok-hover active:scale-98 text-white text-xs font-semibold transition-all"
                  >
                    <MessageCircle className="w-4 h-4" />
                    <span>WhatsApp Quote</span>
                  </a>
                </div>

                <Link
                  href={`/products/${product.slug}`}
                  onClick={onClose}
                  className="w-full flex items-center justify-center gap-1 text-center py-2 text-xs font-semibold text-fg-2 hover:text-fg transition-colors"
                >
                  <span>View Full Product Specifications</span>
                  <ExternalLink className="w-3.5 h-3.5" />
                </Link>
              </div>
            </div>
          </div>
        </div>
    </div>,
    document.body
  );
}
