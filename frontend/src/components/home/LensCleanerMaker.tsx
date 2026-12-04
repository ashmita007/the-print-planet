"use client";

import React, { useRef, useState } from "react";
import Link from "next/link";
import { ArrowRight, SprayCan } from "lucide-react";
import { gsap, useGSAP, prefersReducedMotion } from "@/lib/gsap";
import { MAKER_INPUT, MAKER_PRIMARY, MAKER_SECONDARY, MAKER_STAGE, makerChip, makerSwatch, quoteLink } from "@/components/home/makerUi";

const BOTTLES = [
  { id: "clear", label: "Clear", body: "rgba(220,235,245,0.35)", edge: "rgba(255,255,255,0.6)", liquid: "rgba(125,211,252,0.45)" },
  { id: "white", label: "White", body: "#F2F1EC", edge: "#FFFFFF", liquid: null },
  { id: "blue", label: "Blue tint", body: "rgba(59,130,246,0.45)", edge: "rgba(191,219,254,0.7)", liquid: "rgba(147,197,253,0.5)" },
  { id: "amber", label: "Amber", body: "rgba(180,83,9,0.55)", edge: "rgba(253,186,116,0.6)", liquid: "rgba(251,191,36,0.35)" },
] as const;

const LABELS = [
  { id: "navy", bg: "#1E2A4A", ink: "#FFFFFF", accent: "#7DD3FC" },
  { id: "white", bg: "#FFFFFF", ink: "#0A0A09", accent: "#1D4ED8" },
  { id: "yellow", bg: "#FFD31A", ink: "#0A0A09", accent: "#0A0A09" },
  { id: "teal", bg: "#0F766E", ink: "#FFFFFF", accent: "#FDE68A" },
  { id: "red", bg: "#B91C1C", ink: "#FFFFFF", accent: "#FFFFFF" },
  { id: "black", bg: "#161615", ink: "#F5F3EA", accent: "#FFD31A" },
] as const;

const VOLUMES = [
  { ml: 30, scale: 0.78 },
  { ml: 60, scale: 0.9 },
  { ml: 100, scale: 1 },
] as const;

type BottleId = (typeof BOTTLES)[number]["id"];
type LabelId = (typeof LABELS)[number]["id"];
type Cap = "spray" | "flip";

const MAX = 22;
const MIST = 34;

/**
 * Lens cleaner designer: a spray bottle with the visitor's label, bottle tint, volume and cap.
 * "Try a spray" presses the nozzle, throws a mist across the stage and wipes the smudges off a
 * spectacle lens. The bottle floats gently while idle.
 */
export default function LensCleanerMaker() {
  const [brand, setBrand] = useState("ClearSight");
  const [product, setProduct] = useState("Lens cleaner");
  const [bottleId, setBottleId] = useState<BottleId>("clear");
  const [labelId, setLabelId] = useState<LabelId>("navy");
  const [ml, setMl] = useState<number>(60);
  const [cap, setCap] = useState<Cap>("spray");

  const sectionRef = useRef<HTMLElement>(null);
  const bottleRef = useRef<HTMLDivElement>(null);
  const nozzleRef = useRef<HTMLDivElement>(null);
  const mistRef = useRef<HTMLDivElement>(null);
  const smudgeRef = useRef<HTMLDivElement>(null);
  const shineRef = useRef<HTMLDivElement>(null);

  const bottle = BOTTLES.find((b) => b.id === bottleId) ?? BOTTLES[0];
  const label = LABELS.find((l) => l.id === labelId) ?? LABELS[0];
  const volume = VOLUMES.find((v) => v.ml === ml) ?? VOLUMES[1];
  const shownBrand = brand.trim() || "Your brand";
  const shownProduct = product.trim() || "Lens cleaner";

  const quoteHref = quoteLink([
    `Lens cleaning solution, ${ml} ml ${bottle.label.toLowerCase()} bottle with ${cap === "spray" ? "spray pump" : "flip cap"}`,
    `Private label: ${shownBrand}, ${shownProduct}`,
  ]);

  useGSAP(
    () => {
      if (prefersReducedMotion()) return;
      const float = gsap.to(bottleRef.current, { y: -8, duration: 2.4, ease: "sine.inOut", yoyo: true, repeat: -1 });
      gsap.from(bottleRef.current, { y: 60, autoAlpha: 0, rotation: -8, duration: 1, ease: "back.out(1.6)", scrollTrigger: { trigger: sectionRef.current, start: "top 70%", once: true } });
      const onVisibility = () => (document.hidden ? float.pause() : float.resume());
      document.addEventListener("visibilitychange", onVisibility);
      return () => document.removeEventListener("visibilitychange", onVisibility);
    },
    { scope: sectionRef },
  );

  const spray = () => {
    const drops = mistRef.current ? Array.from(mistRef.current.children) : [];
    if (prefersReducedMotion()) {
      gsap.timeline().set(smudgeRef.current, { autoAlpha: 0 }).set(smudgeRef.current, { autoAlpha: 1 }, 3);
      return;
    }
    const tl = gsap.timeline();
    if (cap === "spray") tl.to(nozzleRef.current, { y: 5, duration: 0.08, yoyo: true, repeat: 1, ease: "power2.in" });
    tl.fromTo(
      drops,
      { x: 0, y: 0, scale: 0.4, autoAlpha: 0.9 },
      {
        x: () => gsap.utils.random(140, 260),
        y: () => gsap.utils.random(-50, 50),
        scale: () => gsap.utils.random(0.8, 1.8),
        autoAlpha: 0,
        duration: 0.9,
        ease: "power2.out",
        stagger: 0.01,
      },
      0.05,
    )
      .to(smudgeRef.current, { autoAlpha: 0, duration: 0.5 }, 0.45)
      .fromTo(shineRef.current, { xPercent: -120 }, { xPercent: 120, duration: 0.7, ease: "power2.inOut" }, 0.6)
      .set(smudgeRef.current, { autoAlpha: 1 }, 3);
  };

  return (
    <section ref={sectionRef} aria-labelledby="cleaner-maker-heading" className="max-w-7xl mx-auto px-4 sm:px-6 py-16 sm:py-24">
      <div className="grid lg:grid-cols-12 gap-10 lg:gap-14 items-start">
        <div className="lg:col-span-5">
          <p className="eyebrow mb-5">Try it live</p>
          <h2 id="cleaner-maker-heading" className="text-3xl sm:text-4xl font-extrabold tracking-tight text-fg text-balance">
            Your own lens cleaner label
          </h2>
          <p className="mt-3 text-fg-2 text-[15px] leading-relaxed max-w-md">
            Private-label lens cleaning spray for optical stores. Set your label and bottle, then give it a spray.
          </p>

          <div className="mt-6 grid sm:grid-cols-2 gap-4">
            <label className="block">
              <span className="text-xs font-semibold text-fg-2">Brand</span>
              <input value={brand} maxLength={MAX} onChange={(e) => setBrand(e.target.value)} className={MAKER_INPUT} placeholder="ClearSight" />
            </label>
            <label className="block">
              <span className="text-xs font-semibold text-fg-2">Product name</span>
              <input value={product} maxLength={MAX} onChange={(e) => setProduct(e.target.value)} className={MAKER_INPUT} placeholder="Lens cleaner" />
            </label>
          </div>

          <fieldset className="mt-5">
            <legend className="text-xs font-semibold text-fg-2">Label colour</legend>
            <div className="mt-2 flex flex-wrap gap-2.5">
              {LABELS.map((l) => (
                <button key={l.id} type="button" aria-pressed={labelId === l.id} aria-label={`${l.id} label`} onClick={() => setLabelId(l.id)} className={makerSwatch(labelId === l.id)} style={{ background: l.bg }} />
              ))}
            </div>
          </fieldset>

          <fieldset className="mt-5">
            <legend className="text-xs font-semibold text-fg-2">Bottle</legend>
            <div className="mt-2 flex flex-wrap gap-2">
              {BOTTLES.map((b) => (
                <button key={b.id} type="button" aria-pressed={bottleId === b.id} onClick={() => setBottleId(b.id)} className={makerChip(bottleId === b.id)}>
                  {b.label}
                </button>
              ))}
            </div>
          </fieldset>

          <div className="mt-5 grid sm:grid-cols-2 gap-5">
            <fieldset>
              <legend className="text-xs font-semibold text-fg-2">Volume</legend>
              <div className="mt-2 flex gap-2">
                {VOLUMES.map((v) => (
                  <button key={v.ml} type="button" aria-pressed={ml === v.ml} onClick={() => setMl(v.ml)} className={`${makerChip(ml === v.ml)} tabular-nums whitespace-nowrap`}>
                    {v.ml} ml
                  </button>
                ))}
              </div>
            </fieldset>
            <fieldset>
              <legend className="text-xs font-semibold text-fg-2">Cap</legend>
              <div className="mt-2 flex gap-2">
                {(["spray", "flip"] as const).map((c) => (
                  <button key={c} type="button" aria-pressed={cap === c} onClick={() => setCap(c)} className={makerChip(cap === c)}>
                    {c === "spray" ? "Spray pump" : "Flip cap"}
                  </button>
                ))}
              </div>
            </fieldset>
          </div>

          <div className="mt-8 flex flex-wrap gap-3">
            <Link href={quoteHref} prefetch={false} className={MAKER_PRIMARY}>
              Get this made <ArrowRight className="w-4 h-4" aria-hidden />
            </Link>
            <button type="button" onClick={spray} className={MAKER_SECONDARY}>
              <SprayCan className="w-4 h-4" aria-hidden /> Try a spray
            </button>
          </div>
        </div>

        <div
          className={`${MAKER_STAGE} h-[420px] sm:h-[480px] flex items-center justify-center gap-6 sm:gap-16`}
          role="img"
          aria-label={`Preview: ${ml} ml ${bottle.label.toLowerCase()} ${cap === "spray" ? "spray" : "flip-cap"} bottle labelled ${shownBrand} ${shownProduct}`}
        >
          <div aria-hidden className="page-hero-dots absolute inset-0" />
          <div aria-hidden className="absolute left-1/2 bottom-[16%] -translate-x-1/2 w-80 h-6 rounded-[50%] bg-black/45 blur-xl" />

          {/* Bottle */}
          <div ref={bottleRef} className="relative">
            {/* Volume scale lives on its own layer; GSAP owns the outer layer's transform. */}
            <div className="relative flex flex-col items-center origin-bottom transition-transform duration-500" style={{ transform: `scale(${volume.scale})` }}>
              {cap === "spray" ? (
                <>
                  <div ref={nozzleRef} className="relative w-12 h-8 rounded-t-md bg-[#2C2C29] shadow-[inset_0_1px_0_rgba(255,255,255,0.2)]">
                    <div className="absolute -right-5 top-2 w-6 h-3 rounded-r bg-[#2C2C29]" />
                  </div>
                  <div className="w-16 h-5 bg-[#3A3A36]" />
                </>
              ) : (
                <div ref={nozzleRef} className="w-14 h-10 rounded-t-xl bg-[#2C2C29] shadow-[inset_0_1px_0_rgba(255,255,255,0.2)]" />
              )}
              <div className="w-10 h-4" style={{ background: bottle.body, borderLeft: `1px solid ${bottle.edge}`, borderRight: `1px solid ${bottle.edge}` }} />
              <div
                className="relative w-32 h-56 rounded-[28px] overflow-hidden backdrop-blur-[2px]"
                style={{ background: bottle.body, border: `1px solid ${bottle.edge}` }}
              >
                {bottle.liquid && <div className="absolute inset-x-0 bottom-0 h-[70%]" style={{ background: bottle.liquid }} />}
                <div className="absolute inset-x-3 top-12 bottom-8 rounded-lg flex flex-col items-center justify-center text-center px-2 shadow-md" style={{ background: label.bg, color: label.ink }}>
                  <span className="font-heading text-base font-extrabold leading-tight break-words">{shownBrand}</span>
                  <span className="mt-1 text-[9px] font-semibold uppercase tracking-[0.14em]" style={{ color: label.accent }}>
                    {shownProduct}
                  </span>
                  <span className="mt-3 font-mono text-[10px] tabular-nums opacity-80">{ml} ml</span>
                </div>
                <div aria-hidden className="absolute left-2 top-3 bottom-3 w-3 rounded-full bg-white/35 blur-[1px]" />
              </div>
            </div>
            {/* Mist leaves from the nozzle tip. */}
            <div ref={mistRef} aria-hidden className="absolute left-[calc(50%+40px)] top-3 pointer-events-none">
              {Array.from({ length: MIST }, (_, i) => (
                <span key={i} className="absolute w-3 h-3 rounded-full bg-white/80 blur-[2px] opacity-0 shadow-[0_0_10px_rgba(186,230,253,0.9)]" />
              ))}
            </div>
          </div>

          {/* Lens being cleaned */}
          <div className="relative w-28 h-28 sm:w-36 sm:h-36 rounded-full border-[6px] border-[#2C2C29] overflow-hidden bg-[radial-gradient(circle_at_35%_30%,rgba(255,255,255,0.75),rgba(186,230,253,0.35)_40%,rgba(56,189,248,0.15)_75%)]">
            <div ref={smudgeRef} aria-hidden className="absolute inset-0 bg-[radial-gradient(circle_at_30%_60%,rgba(120,113,108,0.55)_0_14%,transparent_16%),radial-gradient(circle_at_65%_35%,rgba(120,113,108,0.45)_0_10%,transparent_12%),radial-gradient(circle_at_60%_72%,rgba(120,113,108,0.4)_0_8%,transparent_10%)] blur-[2px]" />
            <div ref={shineRef} aria-hidden className="absolute inset-0 -translate-x-[120%] bg-[linear-gradient(110deg,transparent_35%,rgba(255,255,255,0.85)_50%,transparent_65%)]" />
          </div>
        </div>
      </div>
    </section>
  );
}
