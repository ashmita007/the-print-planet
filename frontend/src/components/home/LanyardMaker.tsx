"use client";

import React, { useId, useRef, useState } from "react";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { gsap, useGSAP, prefersReducedMotion } from "@/lib/gsap";
import { MAKER_INPUT, MAKER_PRIMARY, MAKER_STAGE, makerChip, makerSwatch, quoteLink } from "@/components/home/makerUi";

const STRAPS = [
  { id: "black", label: "Black", hex: "#161615" },
  { id: "navy", label: "Navy", hex: "#1E2A4A" },
  { id: "blue", label: "Royal blue", hex: "#1D4ED8" },
  { id: "red", label: "Red", hex: "#D7263D" },
  { id: "green", label: "Green", hex: "#15803D" },
  { id: "yellow", label: "Yellow", hex: "#FFD31A" },
  { id: "orange", label: "Orange", hex: "#EA580C" },
  { id: "purple", label: "Purple", hex: "#6D28D9" },
] as const;

const INKS = [
  { id: "white", label: "White", hex: "#FFFFFF" },
  { id: "black", label: "Black", hex: "#0A0A09" },
  { id: "yellow", label: "Yellow", hex: "#FFD31A" },
] as const;

const WIDTHS = [
  { mm: 12, stroke: 26 },
  { mm: 16, stroke: 34 },
  { mm: 20, stroke: 42 },
  { mm: 25, stroke: 52 },
] as const;

const HOOKS = [
  { id: "j", label: "Metal J-hook" },
  { id: "lobster", label: "Lobster clip" },
  { id: "bulldog", label: "Bulldog clip" },
  { id: "plastic", label: "Plastic hook" },
] as const;

type StrapId = (typeof STRAPS)[number]["id"];
type InkId = (typeof INKS)[number]["id"];
type HookId = (typeof HOOKS)[number]["id"];
type PrintType = "screen" | "sublimation";

// Two poses of the strap with the same path commands, so GSAP can tween between them.
const POSE_A = "M -40 120 C 120 40, 240 250, 380 170 S 560 70, 560 210";
const POSE_B = "M -40 150 C 130 230, 250 60, 390 140 S 560 120, 560 210";
const HOOK_X = 560;
const HOOK_Y = 210;
const MAX = 26;

function Hook({ id }: { id: HookId }) {
  const metal = "#B9B7AE";
  switch (id) {
    case "lobster":
      return (
        <g>
          <rect x="-9" y="0" width="18" height="12" rx="3" fill={metal} />
          <path d="M -12 14 Q -16 44, 0 50 Q 16 44, 12 14 Z" fill={metal} />
          <path d="M 4 22 Q 9 34, 2 42" stroke="#7A786F" strokeWidth="3" fill="none" />
        </g>
      );
    case "bulldog":
      return (
        <g>
          <rect x="-10" y="0" width="20" height="10" rx="2" fill={metal} />
          <rect x="-16" y="10" width="32" height="34" rx="4" fill={metal} />
          <rect x="-12" y="30" width="24" height="5" rx="2" fill="#7A786F" />
        </g>
      );
    case "plastic":
      return (
        <g>
          <rect x="-9" y="0" width="18" height="12" rx="3" fill="#222220" />
          <path d="M 0 12 L 0 30 Q 0 46, -12 44" stroke="#222220" strokeWidth="7" strokeLinecap="round" fill="none" />
        </g>
      );
    default:
      return (
        <g>
          <rect x="-9" y="0" width="18" height="12" rx="3" fill={metal} />
          <path d="M 0 12 L 0 32 Q 0 48, -14 46 Q -22 44, -20 34" stroke={metal} strokeWidth="5" strokeLinecap="round" fill="none" />
        </g>
      );
  }
}

/**
 * Lanyard designer: the visitor's text runs along a waving strap as if it were coming off the
 * press, with strap colour, ink, width, print type, hook and a safety breakaway. The hook swings
 * at the end of the strap; the text scroll and wave pause when the tab is hidden.
 */
export default function LanyardMaker() {
  const [text, setText] = useState("GREEN VALLEY SCHOOL");
  const [strapId, setStrapId] = useState<StrapId>("navy");
  const [inkId, setInkId] = useState<InkId>("white");
  const [widthMm, setWidthMm] = useState<number>(20);
  const [print, setPrint] = useState<PrintType>("screen");
  const [hookId, setHookId] = useState<HookId>("j");
  const [breakaway, setBreakaway] = useState(true);

  const sectionRef = useRef<HTMLElement>(null);
  const strapRef = useRef<SVGPathElement>(null);
  const guideRef = useRef<SVGPathElement>(null);
  const textPathRef = useRef<SVGTextPathElement>(null);
  const hookRef = useRef<SVGGElement>(null);
  const uid = useId().replace(/:/g, "");

  const strap = STRAPS.find((s) => s.id === strapId) ?? STRAPS[0];
  const ink = INKS.find((i) => i.id === inkId) ?? INKS[0];
  const width = WIDTHS.find((w) => w.mm === widthMm) ?? WIDTHS[2];
  const shown = (text.trim() || "YOUR TEXT").toUpperCase();
  const run = Array.from({ length: 14 }, () => shown).join("   •   ");

  const quoteHref = quoteLink([
    `Custom printed lanyards, ${widthMm} mm, ${strap.label.toLowerCase()} strap`,
    print === "screen" ? `Screen print in ${ink.label.toLowerCase()}` : "Full-colour sublimation print",
    `Hook: ${HOOKS.find((h) => h.id === hookId)?.label}`,
    breakaway && "With safety breakaway",
    `Text: ${shown}`,
  ]);

  useGSAP(
    () => {
      if (prefersReducedMotion()) return;
      const loops = [
        gsap.to([strapRef.current, guideRef.current], { attr: { d: POSE_B }, duration: 3.2, ease: "sine.inOut", yoyo: true, repeat: -1 }),
        gsap.fromTo(textPathRef.current, { attr: { startOffset: 0 } }, { attr: { startOffset: -600 }, duration: 14, ease: "none", repeat: -1 }),
        gsap.fromTo(hookRef.current, { rotation: -12 }, { rotation: 12, svgOrigin: `${HOOK_X} ${HOOK_Y}`, duration: 1.6, ease: "sine.inOut", yoyo: true, repeat: -1 }),
      ];
      gsap.from(strapRef.current, {
        attr: { "stroke-dasharray": "0 2000" },
        duration: 1.4,
        ease: "power3.out",
        scrollTrigger: { trigger: sectionRef.current, start: "top 70%", once: true },
      });
      const onVisibility = () => loops.forEach((t) => (document.hidden ? t.pause() : t.resume()));
      document.addEventListener("visibilitychange", onVisibility);
      return () => document.removeEventListener("visibilitychange", onVisibility);
    },
    { scope: sectionRef },
  );

  // Option changes give the hook a kick.
  const kick = () => {
    if (prefersReducedMotion() || !hookRef.current) return;
    gsap.fromTo(hookRef.current, { scale: 1.25 }, { scale: 1, svgOrigin: `${HOOK_X} ${HOOK_Y}`, duration: 0.7, ease: "elastic.out(1, 0.4)" });
  };

  const gradId = `lanyard-sub-${uid}`;
  const guideId = `lanyard-guide-${uid}`;

  return (
    <section ref={sectionRef} aria-labelledby="lanyard-maker-heading" className="max-w-7xl mx-auto px-4 sm:px-6 py-16 sm:py-24">
      <div className="grid lg:grid-cols-12 gap-10 lg:gap-14 items-start">
        <div className="lg:col-span-5">
          <p className="eyebrow mb-5">Try it live</p>
          <h2 id="lanyard-maker-heading" className="text-3xl sm:text-4xl font-extrabold tracking-tight text-fg text-balance">
            Design your printed lanyard
          </h2>
          <p className="mt-3 text-fg-2 text-[15px] leading-relaxed max-w-md">
            Type your organisation, pick the strap, ink and hook, and watch it run off the press.
          </p>

          <label className="block mt-6">
            <span className="text-xs font-semibold text-fg-2">Text on strap</span>
            <input value={text} maxLength={MAX} onChange={(e) => setText(e.target.value)} className={MAKER_INPUT} placeholder="GREEN VALLEY SCHOOL" />
          </label>

          <fieldset className="mt-5">
            <legend className="text-xs font-semibold text-fg-2">Strap colour</legend>
            <div className="mt-2 flex flex-wrap gap-2.5">
              {STRAPS.map((s) => (
                <button key={s.id} type="button" aria-pressed={strapId === s.id} aria-label={`${s.label} strap`} onClick={() => { setStrapId(s.id); kick(); }} className={makerSwatch(strapId === s.id)} style={{ background: s.hex }} />
              ))}
            </div>
          </fieldset>

          <div className="mt-5 grid sm:grid-cols-2 gap-5">
            <fieldset>
              <legend className="text-xs font-semibold text-fg-2">Print</legend>
              <div className="mt-2 flex flex-wrap gap-2">
                <button type="button" aria-pressed={print === "screen"} onClick={() => setPrint("screen")} className={makerChip(print === "screen")}>Screen print</button>
                <button type="button" aria-pressed={print === "sublimation"} onClick={() => setPrint("sublimation")} className={makerChip(print === "sublimation")}>Full colour</button>
              </div>
            </fieldset>
            {print === "screen" && (
              <fieldset>
                <legend className="text-xs font-semibold text-fg-2">Ink</legend>
                <div className="mt-2 flex gap-2.5">
                  {INKS.map((i) => (
                    <button key={i.id} type="button" aria-pressed={inkId === i.id} aria-label={`${i.label} ink`} onClick={() => setInkId(i.id)} className={makerSwatch(inkId === i.id)} style={{ background: i.hex }} />
                  ))}
                </div>
              </fieldset>
            )}
          </div>

          <fieldset className="mt-5">
            <legend className="text-xs font-semibold text-fg-2">Width</legend>
            <div className="mt-2 flex flex-wrap gap-2">
              {WIDTHS.map((w) => (
                <button key={w.mm} type="button" aria-pressed={widthMm === w.mm} onClick={() => { setWidthMm(w.mm); kick(); }} className={`${makerChip(widthMm === w.mm)} tabular-nums`}>
                  {w.mm} mm
                </button>
              ))}
            </div>
          </fieldset>

          <fieldset className="mt-5">
            <legend className="text-xs font-semibold text-fg-2">Hook</legend>
            <div className="mt-2 flex flex-wrap gap-2">
              {HOOKS.map((h) => (
                <button key={h.id} type="button" aria-pressed={hookId === h.id} onClick={() => { setHookId(h.id); kick(); }} className={makerChip(hookId === h.id)}>
                  {h.label}
                </button>
              ))}
            </div>
          </fieldset>

          <fieldset className="mt-5">
            <legend className="text-xs font-semibold text-fg-2">Safety breakaway</legend>
            <div className="mt-2 flex gap-2">
              {[true, false].map((on) => (
                <button key={String(on)} type="button" aria-pressed={breakaway === on} onClick={() => setBreakaway(on)} className={makerChip(breakaway === on)}>
                  {on ? "With breakaway" : "No breakaway"}
                </button>
              ))}
            </div>
          </fieldset>

          <div className="mt-8">
            <Link href={quoteHref} prefetch={false} className={MAKER_PRIMARY}>
              Get this printed <ArrowRight className="w-4 h-4" aria-hidden />
            </Link>
          </div>
        </div>

        <div
          className={`${MAKER_STAGE} h-[360px] sm:h-[480px] flex items-center`}
          role="img"
          aria-label={`Preview: ${widthMm} mm ${strap.label.toLowerCase()} lanyard printed "${shown}" with a ${HOOKS.find((h) => h.id === hookId)?.label.toLowerCase()}`}
        >
          <div aria-hidden className="page-hero-dots absolute inset-0" />
          <svg viewBox="0 0 620 300" className="relative w-full h-auto overflow-visible">
            <defs>
              <path id={guideId} ref={guideRef} d={POSE_A} />
              <linearGradient id={gradId} x1="0" x2="1" y1="0" y2="0">
                <stop offset="0%" stopColor="#FFD31A" />
                <stop offset="35%" stopColor="#EA580C" />
                <stop offset="70%" stopColor="#D7263D" />
                <stop offset="100%" stopColor="#6D28D9" />
              </linearGradient>
            </defs>
            {/* Shadow, strap, stitched edges, then the printed text riding the same curve. */}
            <path d={POSE_A} fill="none" stroke="rgba(0,0,0,0.35)" strokeWidth={width.stroke} strokeLinecap="round" transform="translate(6 14)" style={{ filter: "blur(6px)" }} />
            <path
              ref={strapRef}
              d={POSE_A}
              fill="none"
              stroke={print === "sublimation" ? `url(#${gradId})` : strap.hex}
              strokeWidth={width.stroke}
              strokeLinecap="round"
              strokeDasharray="2000 0"
            />
            <text fontSize={Math.round(width.stroke * 0.42)} fontWeight="800" letterSpacing="2" fill={print === "sublimation" ? "#FFFFFF" : ink.hex} dominantBaseline="middle">
              <textPath ref={textPathRef} href={`#${guideId}`} startOffset={0}>
                {run}
              </textPath>
            </text>
            {breakaway && <rect x="236" y="148" width="26" height={width.stroke * 0.9} rx="5" fill="#2C2C29" stroke="#45443E" transform="rotate(62 249 160)" />}
            <g ref={hookRef}>
              <g transform={`translate(${HOOK_X} ${HOOK_Y})`}>
                <Hook id={hookId} />
              </g>
            </g>
          </svg>
        </div>
      </div>
    </section>
  );
}
