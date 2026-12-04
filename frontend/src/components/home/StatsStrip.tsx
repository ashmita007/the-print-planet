import React from "react";
import { BadgeCheck, Factory, MapPinned, FileText } from "lucide-react";

const BADGES = [
  { icon: Factory, label: "Factory direct" },
  { icon: FileText, label: "GST invoice" },
  { icon: MapPinned, label: "Pan-India delivery" },
  { icon: BadgeCheck, label: "Proof before print" },
];

/** Live product count and service facts, each topped with a palette-shade bar. */
export default function StatsStrip({ productCount }: { productCount: number }) {
  const stats = [
    { value: `${productCount}+`, label: "Products in the catalogue", ink: "var(--color-brand)", count: true },
    { value: "36", label: "States and union territories served", ink: "var(--color-brand)", count: true },
    { value: "24–48h", label: "Dispatch time across India", ink: "var(--color-brand)", count: false },
    { value: "100", label: "Pieces minimum for bulk orders", ink: "var(--color-brand)", count: true },
  ];

  return (
    <section aria-label="The Print Planet in numbers" className="max-w-7xl mx-auto px-4 sm:px-6 -mt-6 sm:-mt-10 relative z-20">
      <div className="bg-card rounded-2xl border border-line shadow-[0_30px_60px_-30px_rgba(0,0,0,0.8)] overflow-hidden">
        <dl className="grid grid-cols-2 lg:grid-cols-4">
          {stats.map((stat, i) => (
            <div
              key={stat.label}
              className={`relative p-5 sm:p-7 ${i % 2 === 1 ? "border-l" : ""} ${i >= 2 ? "border-t lg:border-t-0" : ""} lg:border-l lg:first:border-l-0 border-line`}
            >
              <span aria-hidden="true" className="absolute top-0 left-5 sm:left-7 w-10 h-1 rounded-b" style={{ background: stat.ink }} />
              <dd className="font-heading text-3xl sm:text-4xl font-extrabold text-fg tabular-nums">
                {stat.count ? <span data-count>{stat.value}</span> : stat.value}
              </dd>
              <dt className="mt-1 text-sm text-fg-2">{stat.label}</dt>
            </div>
          ))}
        </dl>
        <ul className="flex flex-wrap items-center justify-center gap-x-8 gap-y-3 px-5 py-4 bg-raise border-t border-line">
          {BADGES.map((badge) => {
            const Icon = badge.icon;
            return (
              <li key={badge.label} className="flex items-center gap-2 text-sm font-semibold text-fg">
                <Icon className="w-4 h-4 text-brand" aria-hidden="true" />
                {badge.label}
              </li>
            );
          })}
        </ul>
      </div>
    </section>
  );
}
