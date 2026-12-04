"use client";

import React, { useEffect, useRef, useState } from "react";
import { ScrollTrigger } from "@/lib/gsap";
import { BadgeCheck, CreditCard, Package, SprayCan, Tag } from "lucide-react";
import IdCardMaker from "@/components/home/IdCardMaker";
import LanyardMaker from "@/components/home/LanyardMaker";
import LensCleanerMaker from "@/components/home/LensCleanerMaker";
import LensPackMaker from "@/components/home/LensPackMaker";
import VisitingCardMaker from "@/components/home/VisitingCardMaker";

const TABS = [
  { id: "card", label: "ID card", icon: BadgeCheck, Maker: IdCardMaker },
  { id: "lanyard", label: "Lanyard", icon: Tag, Maker: LanyardMaker },
  { id: "lens", label: "Lens packaging", icon: Package, Maker: LensPackMaker },
  { id: "cleaner", label: "Lens cleaner", icon: SprayCan, Maker: LensCleanerMaker },
  { id: "vcard", label: "Visiting cards", icon: CreditCard, Maker: VisitingCardMaker },
] as const;

type TabId = (typeof TABS)[number]["id"];

/** Live designers for the products people customise: ID cards, lanyards, lens packaging, lens cleaner and visiting cards. */
export default function ProductMaker() {
  const [tab, setTab] = useState<TabId>("card");
  const tabRefs = useRef<(HTMLButtonElement | null)[]>([]);
  const ActiveMaker = (TABS.find((t) => t.id === tab) ?? TABS[0]).Maker;

  // Makers have different heights, so scroll-triggered sections below need fresh positions.
  useEffect(() => {
    const id = requestAnimationFrame(() => ScrollTrigger.refresh());
    return () => cancelAnimationFrame(id);
  }, [tab]);

  // Arrow keys move between tabs (WAI-ARIA tabs pattern).
  const onKeyDown = (e: React.KeyboardEvent, index: number) => {
    if (e.key !== "ArrowRight" && e.key !== "ArrowLeft") return;
    e.preventDefault();
    const next = (index + (e.key === "ArrowRight" ? 1 : TABS.length - 1)) % TABS.length;
    setTab(TABS[next].id);
    tabRefs.current[next]?.focus();
  };

  return (
    <div className="border-y border-line">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 pt-12 sm:pt-16 -mb-8 sm:-mb-12">
        <div role="tablist" aria-label="Choose what to design" className="flex w-fit max-w-full overflow-x-auto scrollbar-none gap-1 p-1 rounded-xl bg-raise border border-line shadow-[inset_0_1px_0_rgba(255,255,255,0.06)]">
          {TABS.map((t, i) => {
            const Icon = t.icon;
            const on = tab === t.id;
            return (
              <button
                key={t.id}
                ref={(el) => {
                  tabRefs.current[i] = el;
                }}
                role="tab"
                id={`maker-tab-${t.id}`}
                aria-selected={on}
                aria-controls={`maker-panel-${t.id}`}
                tabIndex={on ? 0 : -1}
                onClick={() => setTab(t.id)}
                onKeyDown={(e) => onKeyDown(e, i)}
                className={`shrink-0 inline-flex items-center gap-2 min-h-11 px-4 rounded-lg text-sm font-bold transition-[background-color,color,transform] active:scale-[0.97] ${
                  on ? "bg-brand text-on-brand" : "text-fg-2 hover:text-fg"
                }`}
              >
                <Icon className="w-4 h-4" aria-hidden /> {t.label}
              </button>
            );
          })}
        </div>
      </div>
      <div role="tabpanel" id={`maker-panel-${tab}`} aria-labelledby={`maker-tab-${tab}`}>
        <ActiveMaker />
      </div>
    </div>
  );
}
