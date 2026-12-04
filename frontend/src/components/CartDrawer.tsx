"use client";

import React from "react";
import Link from "next/link";
import {
  X,
  Trash2,
  ShoppingBag,
  ArrowRight,
  ShieldCheck,
  Truck,
  MessageCircle,
  FileText,
} from "lucide-react";
import { useCart } from "@/lib/cart";
import { quantityMax, quantityStep } from "@/lib/quantity";
import QuantityStepper from "@/components/product/QuantityStepper";
import { formatProductName } from "@/lib/formatters";
import { useOverlay } from "@/lib/useOverlay";

export default function CartDrawer() {
  const {
    items,
    isOpen,
    closeCart,
    removeItem,
    updateQuantity,
    clearCart,
    totalItems,
    subtotal,
    formattedSubtotal,
    stockNotice,
  } = useCart();

  const { mounted, ref } = useOverlay<HTMLDivElement>(isOpen, closeCart, { x: "100%" });

  const whatsappMessage = encodeURIComponent(
    `Hello The Print Planet, I have a quote enquiry for ${items.length} items:\n` +
      items
        .map(
          (i, idx) =>
            `${idx + 1}. ${i.name} (SKU: ${i.sku}) - Qty: ${i.quantity}${
              i.options?.material ? ` [Material: ${i.options.material}]` : ""
            }`
        )
        .join("\n") +
      `\n\nPlease share official wholesale pricing and turnaround time.`
  );

  return (
    <>
      {mounted && (
        <div ref={ref} className="fixed inset-0 z-[100] flex justify-end">
          {/* Backdrop */}
          <div
            data-backdrop
            onClick={closeCart}
            className="fixed inset-0 bg-black/70 backdrop-blur-xs"
          />

          {/* Drawer container */}
          <div
            data-panel
            role="dialog"
            aria-modal="true"
            aria-label="Your order and quote cart"
            tabIndex={-1}
            className="relative w-full max-w-md bg-card h-[100dvh] shadow-2xl flex flex-col z-10 border-l border-line outline-none"
          >
            {/* Header */}
            <div className="p-4 sm:p-5 border-b border-line flex items-center justify-between bg-raise">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-md bg-fg/10 text-fg-2 flex items-center justify-center font-bold">
                  <ShoppingBag className="w-5 h-5 text-fg-2" />
                </div>
                <div>
                  <h2 className="text-base sm:text-lg font-bold text-fg leading-tight">
                    Your Order &amp; Quote Cart
                  </h2>
                  <p className="text-xs text-fg-2">
                    {totalItems} item{totalItems !== 1 ? "s" : ""} selected for production
                  </p>
                </div>
              </div>
              <button
                onClick={closeCart}
                className="w-9 h-9 rounded-md flex items-center justify-center text-fg-3 hover:text-fg-2 hover:bg-line/60 transition-colors"
                aria-label="Close cart"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Proof banner */}
            <div className="px-4 py-2.5 bg-raise border-b border-line-2/20 flex items-center gap-2 text-xs text-fg font-medium">
              <ShieldCheck className="w-4 h-4 text-fg-2 shrink-0" />
              <span>Includes Free Digital Artwork Proofing on all orders</span>
            </div>

            {/* Items list */}
            <div className="flex-1 overflow-y-auto p-4 sm:p-5 space-y-4">
              <p role="status" aria-live="polite" className={stockNotice ? "rounded-md bg-amber-50 border border-amber-200 px-3 py-2 text-xs text-amber-900" : "sr-only"}>
                {stockNotice}
              </p>
              {items.length === 0 ? (
                <div className="h-full flex flex-col items-center justify-center text-center p-6 text-fg-3 space-y-4">
                  <div className="w-16 h-16 rounded-lg bg-raise flex items-center justify-center text-fg-2">
                    <ShoppingBag className="w-8 h-8 stroke-[1.5]" />
                  </div>
                  <div className="space-y-1">
                    <h3 className="font-semibold text-fg text-base">Your cart is currently empty</h3>
                    <p className="text-xs text-fg-2 max-w-xs">
                      Explore our catalogue of ID cards, lanyards, custom apparel and promotional gifts.
                    </p>
                  </div>
                  <Link
                    href="/products"
                    onClick={closeCart}
                    className="inline-flex items-center gap-2 px-5 py-2.5 rounded-md bg-brand hover:bg-brand-hover text-on-brand text-xs font-semibold shadow-md transition-colors"
                  >
                    Browse Catalogue
                    <ArrowRight className="w-4 h-4" />
                  </Link>
                </div>
              ) : (
                items.map((item) => {
                  return (
                  <div
                    key={item.id}
                    className="anim-fade-up flex gap-3.5 p-3 rounded-md border border-line bg-card hover:border-line-2/50 transition-colors relative group"
                  >
                    {/* Item Image */}
                    <div className="relative w-20 h-20 bg-raise rounded-lg overflow-hidden shrink-0 border border-line p-1 flex items-center justify-center">
                      <img
                        src={item.image || "/placeholder-product.svg"}
                        alt={item.name}
                        onError={(e) => {
                          (e.target as HTMLImageElement).src = "/placeholder-product.svg";
                        }}
                        className="w-full h-full object-contain p-1"
                        loading="lazy"
                        decoding="async"
                      />
                    </div>

                    {/* Details */}
                    <div className="flex-1 min-w-0 flex flex-col justify-between">
                      <div>
                        <div className="flex items-start justify-between gap-2">
                          <Link
                            href={`/products/${item.slug}`}
                            onClick={closeCart}
                            className="text-xs sm:text-sm font-semibold text-fg hover:text-fg line-clamp-1 transition-colors"
                          >
                            {formatProductName(item.name)}
                          </Link>
                          <button
                            onClick={() => removeItem(item.id)}
                            className="text-fg-3 hover:text-bad p-1 transition-colors"
                            aria-label={`Remove ${formatProductName(item.name)}`}
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>

                        <div className="text-[11px] font-mono text-fg-2 mt-0.5">
                          SKU: {item.sku}
                        </div>

                        {item.options?.material && (
                          <div className="text-[10px] text-fg-2 mt-0.5">
                            Material: <span className="font-medium text-fg">{item.options.material}</span>
                          </div>
                        )}
                      </div>

                      {/* Quantity & Price row */}
                      <div className="flex items-center justify-between gap-2 pt-2 mt-2 border-t border-line">
                        <QuantityStepper
                          compact
                          label={`Quantity of ${formatProductName(item.name)}`}
                          value={item.quantity}
                          onChange={(q) => updateQuantity(item.id, q)}
                          min={item.minimumOrderQuantity || 1}
                          max={quantityMax(item.stockQuantity)}
                          step={quantityStep(item.minimumOrderQuantity || 1)}
                        />

                        <div className="text-right">
                          {item.price > 0 ? (
                            <span className="text-xs sm:text-sm font-bold font-mono text-fg">
                              ₹{(item.price * item.quantity).toLocaleString("en-IN")}
                            </span>
                          ) : (
                            <span className="text-[11px] font-semibold text-fg-2">
                              Wholesale Quote
                            </span>
                          )}
                        </div>
                      </div>
                    </div>
                  </div>
                  );
                })
              )}
            </div>

            {/* Footer / Checkout Actions */}
            {items.length > 0 && (
              <div className="p-4 sm:p-5 border-t border-line bg-raise space-y-3">
                {subtotal > 0 && (
                  <div className="flex items-center justify-between text-sm">
                    <span className="text-fg-2 font-medium">Estimated Product Value:</span>
                    <span className="text-lg font-bold font-mono text-fg">{formattedSubtotal}</span>
                  </div>
                )}

                <div className="flex items-center justify-between text-[11px] text-fg-2">
                  <span className="flex items-center gap-1 font-medium">
                    <Truck className="w-3.5 h-3.5 text-fg-2" /> PAN-India Dispatch Available
                  </span>
                  <button
                    onClick={clearCart}
                    className="text-fg-2 hover:text-bad underline text-[11px]"
                  >
                    Clear Cart
                  </button>
                </div>

                <div className="grid grid-cols-2 gap-2 pt-1">
                  <Link
                    href={`/quote?cart=true`}
                    onClick={closeCart}
                    className="flex items-center justify-center gap-1.5 py-3 px-3 rounded-md bg-brand hover:bg-brand-hover text-on-brand font-semibold text-xs sm:text-sm shadow-sm hover:shadow transition-all text-center"
                  >
                    <FileText className="w-4 h-4 shrink-0" />
                    Request RFQ
                  </Link>

                  <a
                    href={`https://wa.me/919741808034?text=${whatsappMessage}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex items-center justify-center gap-1.5 py-3 px-3 rounded-md bg-ok-strong hover:bg-ok-hover text-white font-semibold text-xs sm:text-sm shadow-sm hover:shadow transition-all text-center"
                  >
                    <MessageCircle className="w-4 h-4 shrink-0" />
                    WhatsApp Order
                  </a>
                </div>

                <p className="text-[10px] text-center text-fg-2 leading-tight">
                  Official GST Invoicing &amp; Tax Input Credits available for all enterprise clients.
                </p>
              </div>
            )}
          </div>
        </div>
      )}
    </>
  );
}
