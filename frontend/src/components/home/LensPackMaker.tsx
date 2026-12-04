"use client";

import React, { useRef, useState } from "react";
import Link from "next/link";
import { ArrowRight, PackageOpen } from "lucide-react";
import { gsap, useGSAP, prefersReducedMotion } from "@/lib/gsap";
import { MAKER_INPUT, makerChip } from "@/components/home/makerUi";

const COLOURS = [
  { id: "white", label: "White", bg: "#F7F6F2", ink: "#0A0A09", accent: "#1D4ED8" },
  { id: "black", label: "Black", bg: "#161615", ink: "#F5F3EA", accent: "#FFD31A" },
  { id: "navy", label: "Navy", bg: "#1E2A4A", ink: "#FFFFFF", accent: "#7DD3FC" },
  { id: "teal", label: "Teal", bg: "#0F766E", ink: "#FFFFFF", accent: "#FDE68A" },
  { id: "red", label: "Red", bg: "#B91C1C", ink: "#FFFFFF", accent: "#FFFFFF" },
  { id: "kraft", label: "Kraft", bg: "#C8A27A", ink: "#2B1D0E", accent: "#2B1D0E" },
] as const;

const FINISHES = [
  { id: "matte", label: "Matte" },
  { id: "gloss", label: "Gloss" },
] as const;

type ColourId = (typeof COLOURS)[number]["id"];
type FinishId = (typeof FINISHES)[number]["id"];
type PackType = "box" | "envelope";

const MAX = 24;

// Box size in px: width, height of the front face, and depth.
const W = 230;
const H = 120;
const D = 120;

/**
 * Lens packaging designer: a printed lens box or M-fold lens envelope in 3D. The visitor sets the
 * brand, product line, colour, finish and (for envelopes) a glassine window; the pack turns toward
 * the pointer and idles slowly. "Pack a lens" opens the box lid and lifts a lens out, or slides a
 * lens into the envelope and folds the flap shut.
 */
export default function LensPackMaker() {
  const [brand, setBrand] = useState("ClearSight Optics");
  const [line, setLine] = useState("Blue cut lenses");
  const [colourId, setColourId] = useState<ColourId>("navy");
  const [finish, setFinish] = useState<FinishId>("gloss");
  const [type, setType] = useState<PackType>("box");
  const [windowOn, setWindowOn] = useState(true);
  const [open, setOpen] = useState(false);

  const sectionRef = useRef<HTMLElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const tiltRef = useRef<HTMLDivElement>(null);
  const idleRef = useRef<HTMLDivElement>(null);
  const lidRef = useRef<HTMLDivElement>(null);
  const flapRef = useRef<HTMLDivElement>(null);
  const lensRef = useRef<HTMLDivElement>(null);
  const windowLensRef = useRef<HTMLDivElement>(null);

  const colour = COLOURS.find((c) => c.id === colourId) ?? COLOURS[0];
  const shownBrand = brand.trim() || "Your brand";
  const shownLine = line.trim() || "Lens type";
  const gloss = finish === "gloss";

  const quoteHref = `/quote?product=${encodeURIComponent(
    [
      type === "box" ? "Custom printed lens boxes" : `M-fold lens envelopes${windowOn ? " with glassine window" : ""}`,
      `${colour.label}, ${finish} finish`,
      `Brand: ${shownBrand}`,
      `Line: ${shownLine}`,
    ].join(". "),
  )}`;

  // Entrance, idle turn (paused when the tab is hidden) and pointer tilt on fine pointers.
  useGSAP(
    () => {
      if (prefersReducedMotion()) return;
      gsap.from(tiltRef.current, {
        y: 80,
        rotationX: 40,
        autoAlpha: 0,
        duration: 1.2,
        ease: "back.out(1.4)",
        scrollTrigger: { trigger: sectionRef.current, start: "top 70%", once: true },
      });
      const idle = gsap.fromTo(idleRef.current, { rotationY: -32 }, { rotationY: 32, duration: 5, ease: "sine.inOut", yoyo: true, repeat: -1 });
      const onVisibility = () => (document.hidden ? idle.pause() : idle.resume());
      document.addEventListener("visibilitychange", onVisibility);
      const stage = stageRef.current;
      if (!stage || !window.matchMedia("(hover: hover) and (pointer: fine)").matches) {
        return () => document.removeEventListener("visibilitychange", onVisibility);
      }
      const ry = gsap.quickTo(tiltRef.current, "rotationY", { duration: 0.8, ease: "power3.out" });
      const rx = gsap.quickTo(tiltRef.current, "rotationX", { duration: 0.8, ease: "power3.out" });
      const move = (e: PointerEvent) => {
        const r = stage.getBoundingClientRect();
        ry(((e.clientX - r.left) / r.width - 0.5) * 50);
        rx(((e.clientY - r.top) / r.height - 0.5) * -20);
      };
      const enter = () => idle.pause();
      const leave = () => {
        ry(0);
        rx(0);
        if (!document.hidden) idle.resume();
      };
      stage.addEventListener("pointermove", move);
      stage.addEventListener("pointerenter", enter);
      stage.addEventListener("pointerleave", leave);
      return () => {
        document.removeEventListener("visibilitychange", onVisibility);
        stage.removeEventListener("pointermove", move);
        stage.removeEventListener("pointerenter", enter);
        stage.removeEventListener("pointerleave", leave);
      };
    },
    { scope: sectionRef },
  );

  // Pack animation: box lid swings open and the lens rises; envelope takes the lens and the flap folds shut.
  useGSAP(
    () => {
      const reduced = prefersReducedMotion();
      const dur = (s: number) => (reduced ? 0 : s);
      if (type === "box") {
        if (!gsap.getProperty(lidRef.current, "z")) gsap.set(lidRef.current, { z: -D / 2, rotationX: -90 });
        const tl = gsap.timeline();
        if (open) {
          tl.to(lidRef.current, { rotationX: 25, duration: dur(0.7), ease: "back.out(1.6)" })
            .fromTo(lensRef.current, { y: 30, autoAlpha: 0, rotation: -40 }, { y: -110, autoAlpha: 1, rotation: 0, duration: dur(0.8), ease: "back.out(1.5)" }, reduced ? 0 : 0.25);
        } else {
          tl.to(lensRef.current, { y: 30, autoAlpha: 0, duration: dur(0.4), ease: "power2.in" }).to(lidRef.current, { rotationX: -90, duration: dur(0.5), ease: "power3.inOut" });
        }
      } else {
        if (!gsap.getProperty(flapRef.current, "z")) gsap.set(flapRef.current, { z: 3, rotationX: 180 });
        const tl = gsap.timeline();
        if (open) {
          tl.set(windowLensRef.current, { autoAlpha: 0 })
            .to(flapRef.current, { rotationX: 0, duration: dur(0.5), ease: "power3.out" })
            .fromTo(lensRef.current, { y: -170, autoAlpha: 1 }, { y: 0, duration: dur(0.8), ease: "power3.inOut" })
            .to(windowLensRef.current, { autoAlpha: 1, duration: dur(0.2) })
            .to(flapRef.current, { rotationX: 180, duration: dur(0.6), ease: "back.out(1.4)" });
        } else {
          tl.to(flapRef.current, { rotationX: 180, duration: dur(0.3) }).set(lensRef.current, { y: 0, autoAlpha: 1 }).set(windowLensRef.current, { autoAlpha: 1 });
        }
      }
    },
    { dependencies: [open, type, windowOn], scope: sectionRef },
  );

  const face = "absolute inset-0 overflow-hidden [backface-visibility:hidden]";
  const glossLayer = gloss && (
    <div aria-hidden className="absolute inset-0 pointer-events-none bg-[linear-gradient(120deg,transparent_30%,rgba(255,255,255,0.32)_45%,transparent_60%)]" />
  );
  const kraftGrain = colourId === "kraft" && (
    <div aria-hidden className="absolute inset-0 pointer-events-none opacity-30 bg-[repeating-linear-gradient(95deg,rgba(0,0,0,0.08)_0_1px,transparent_1px_4px)]" />
  );

  const brandBlock = (small = false) => (
    <div className="relative h-full flex flex-col justify-center px-5" style={{ color: colour.ink }}>
      <span className={`font-heading font-extrabold leading-tight tracking-tight ${small ? "text-sm" : "text-xl"}`}>{shownBrand}</span>
      {!small && (
        <>
          <span className="mt-1 text-[11px] font-semibold uppercase tracking-[0.16em]" style={{ color: colour.accent }}>
            {shownLine}
          </span>
          <span className="mt-3 h-0.5 w-10 rounded" style={{ background: colour.accent }} />
        </>
      )}
    </div>
  );

  const lens = (
    <div
      ref={lensRef}
      aria-hidden
      className="absolute left-1/2 top-1/2 -ml-[45px] -mt-[45px] w-[90px] h-[90px] rounded-full border border-white/60 shadow-[inset_0_0_18px_rgba(125,211,252,0.7),0_10px_25px_-8px_rgba(0,0,0,0.6)] bg-[radial-gradient(circle_at_35%_30%,rgba(255,255,255,0.9),rgba(186,230,253,0.55)_35%,rgba(56,189,248,0.25)_70%,rgba(255,255,255,0.15))]"
    />
  );

  const box = (
    <div className="relative" style={{ width: W, height: H, transformStyle: "preserve-3d" }}>
      {/* front, back, sides and base */}
      {[
        { t: `translateZ(${D / 2}px)`, w: W, h: H, main: true },
        { t: `rotateY(180deg) translateZ(${D / 2}px)`, w: W, h: H },
        { t: `rotateY(90deg) translateZ(${W / 2}px)`, w: D, h: H, side: true },
        { t: `rotateY(-90deg) translateZ(${W / 2}px)`, w: D, h: H, side: true },
        { t: `rotateX(-90deg) translateZ(${H / 2}px)`, w: W, h: D, base: true },
      ].map((f, i) => (
        <div
          key={i}
          // Only the front hides its back: the other walls stay visible from inside when the lid is open.
          className={f.main ? face : "absolute inset-0 overflow-hidden"}
          style={{
            width: f.w,
            height: f.h,
            left: (W - f.w) / 2,
            top: (H - f.h) / 2,
            transform: f.t,
            background: colour.bg,
            filter: f.side ? "brightness(0.82)" : f.base ? "brightness(0.6)" : undefined,
          }}
        >
          {kraftGrain}
          {f.main && brandBlock()}
          {f.side && <div className="h-full flex items-center justify-center [writing-mode:vertical-rl] rotate-180 text-xs font-extrabold" style={{ color: colour.ink }}>{shownBrand}</div>}
          {!f.base && glossLayer}
        </div>
      ))}
      {lens}
      {/* Lid: hinged on the back top edge. */}
      <div
        ref={lidRef}
        className="absolute left-0"
        // Closed pose is set by GSAP (z and rotationX): parsing a -90deg matrix back is ambiguous.
        style={{ width: W, height: D, top: -D, transformOrigin: "50% 100%", transformStyle: "preserve-3d" }}
      >
        {/* Faces down when closed, toward the viewer when open: the inside of the lid. */}
        <div className="absolute inset-0" style={{ background: colour.bg, filter: "brightness(0.55)", backfaceVisibility: "hidden" }} />
        {/* Faces up when closed: the printed top. */}
        <div className="absolute inset-0 overflow-hidden" style={{ background: colour.bg, filter: "brightness(1.08)", transform: "rotateY(180deg)", backfaceVisibility: "hidden" }}>
          {kraftGrain}
          <div className="h-full flex items-center justify-center text-sm font-extrabold" style={{ color: colour.ink }}>
            {shownBrand}
          </div>
          {glossLayer}
        </div>
      </div>
    </div>
  );

  // Envelope: back panel, lens, solid front, glassine window (shows the lens once it is inside), flap.
  const EW = 260;
  const EH = 170;
  const envelope = (
    <div className="relative" style={{ width: EW, height: EH, transformStyle: "preserve-3d" }}>
      <div className="absolute inset-0 rounded-sm" style={{ background: colour.bg, filter: "brightness(0.75)", transform: "translateZ(-2px)" }} />
      {lens}
      <div className="absolute inset-0 rounded-sm overflow-hidden shadow-[inset_0_1px_0_rgba(255,255,255,0.25)]" style={{ background: colour.bg, transform: "translateZ(2px)" }}>
        {kraftGrain}
        <div className="absolute bottom-3 left-4 right-4 flex items-end justify-between gap-3" style={{ color: colour.ink }}>
          <span className="font-heading text-base font-extrabold truncate">{shownBrand}</span>
          <span className="text-[9px] font-semibold uppercase tracking-[0.14em] shrink-0" style={{ color: colour.accent }}>
            {shownLine}
          </span>
        </div>
        {glossLayer}
      </div>
      {windowOn && (
        <div
          aria-hidden
          className="absolute left-1/2 top-[58%] -ml-[40px] -mt-[40px] w-20 h-20 rounded-full overflow-hidden border border-white/50 bg-white/10 shadow-[inset_0_0_12px_rgba(255,255,255,0.35)]"
          style={{ transform: "translateZ(3px)" }}
        >
          <div ref={windowLensRef} className="absolute inset-1 rounded-full bg-[radial-gradient(circle_at_35%_30%,rgba(255,255,255,0.9),rgba(186,230,253,0.55)_35%,rgba(56,189,248,0.25)_70%,rgba(255,255,255,0.15))]" />
        </div>
      )}
      {/* Flap: hinged on the top edge, folds down over the front. Pose is set by GSAP. */}
      <div ref={flapRef} className="absolute left-0 w-full" style={{ height: 80, top: -80, transformOrigin: "50% 100%", transformStyle: "preserve-3d" }}>
        <div className="absolute inset-0 [clip-path:polygon(0_100%,50%_6%,100%_100%)]" style={{ background: colour.bg, filter: "brightness(0.9)" }} />
      </div>
    </div>
  );

  return (
    <section ref={sectionRef} aria-labelledby="pack-maker-heading" className="max-w-7xl mx-auto px-4 sm:px-6 py-16 sm:py-24">
      <div className="grid lg:grid-cols-12 gap-10 lg:gap-14 items-start">
        <div className="lg:col-span-5">
          <p className="eyebrow mb-5">Try it live</p>
          <h2 id="pack-maker-heading" className="text-3xl sm:text-4xl font-extrabold tracking-tight text-fg text-balance">
            Design your lens packaging
          </h2>
          <p className="mt-3 text-fg-2 text-[15px] leading-relaxed max-w-md">
            Printed lens boxes and M-fold envelopes with your brand. Pick a colour and finish, then pack a lens to see it.
          </p>

          <fieldset className="mt-6">
            <legend className="text-xs font-semibold text-fg-2">Pack type</legend>
            <div className="mt-2 flex flex-wrap gap-2">
              {(["box", "envelope"] as const).map((t) => (
                <button
                  key={t}
                  type="button"
                  aria-pressed={type === t}
                  onClick={() => {
                    setOpen(false);
                    setType(t);
                  }}
                  className={makerChip(type === t)}
                >
                  {t === "box" ? "Lens box" : "M-fold envelope"}
                </button>
              ))}
            </div>
          </fieldset>

          <div className="mt-5 grid sm:grid-cols-2 gap-4">
            <label className="block">
              <span className="text-xs font-semibold text-fg-2">Brand name</span>
              <input value={brand} maxLength={MAX} onChange={(e) => setBrand(e.target.value)} className={MAKER_INPUT} placeholder="ClearSight Optics" />
            </label>
            <label className="block">
              <span className="text-xs font-semibold text-fg-2">Lens line</span>
              <input value={line} maxLength={MAX} onChange={(e) => setLine(e.target.value)} className={MAKER_INPUT} placeholder="Blue cut lenses" />
            </label>
          </div>

          <fieldset className="mt-5">
            <legend className="text-xs font-semibold text-fg-2">Colour</legend>
            <div className="mt-2 flex flex-wrap gap-2.5">
              {COLOURS.map((c) => (
                <button
                  key={c.id}
                  type="button"
                  aria-pressed={colourId === c.id}
                  aria-label={`${c.label} pack`}
                  onClick={() => setColourId(c.id)}
                  className={`w-11 h-11 rounded-full border-2 transition-transform active:scale-[0.92] shadow-[inset_0_1px_0_rgba(255,255,255,0.35)] ${
                    colourId === c.id ? "border-fg scale-110" : "border-line-2 hover:scale-105"
                  }`}
                  style={{ background: c.bg }}
                />
              ))}
            </div>
          </fieldset>

          <div className="mt-5 grid sm:grid-cols-2 gap-5">
            <fieldset>
              <legend className="text-xs font-semibold text-fg-2">Finish</legend>
              <div className="mt-2 flex gap-2">
                {FINISHES.map((f) => (
                  <button key={f.id} type="button" aria-pressed={finish === f.id} onClick={() => setFinish(f.id)} className={makerChip(finish === f.id)}>
                    {f.label}
                  </button>
                ))}
              </div>
            </fieldset>
            {type === "envelope" && (
              <fieldset>
                <legend className="text-xs font-semibold text-fg-2">Glassine window</legend>
                <div className="mt-2 flex gap-2">
                  {[true, false].map((on) => (
                    <button key={String(on)} type="button" aria-pressed={windowOn === on} onClick={() => setWindowOn(on)} className={`${makerChip(windowOn === on)} whitespace-nowrap`}>
                      {on ? "With window" : "No window"}
                    </button>
                  ))}
                </div>
              </fieldset>
            )}
          </div>

          <div className="mt-8 flex flex-wrap gap-3">
            <Link href={quoteHref} prefetch={false} className="inline-flex items-center gap-2 min-h-12 px-6 rounded-md bg-brand hover:bg-brand-hover text-on-brand font-bold text-sm active:scale-[0.97]">
              Get this printed <ArrowRight className="w-4 h-4" aria-hidden />
            </Link>
            <button type="button" onClick={() => setOpen((o) => !o)} className="inline-flex items-center gap-2 min-h-12 px-5 rounded-md border border-line-2 text-fg hover:border-fg text-sm font-semibold active:scale-[0.97]">
              <PackageOpen className="w-4 h-4" aria-hidden /> {open ? "Reset" : "Pack a lens"}
            </button>
          </div>
        </div>

        <div
          ref={stageRef}
          className="lg:col-span-7 lg:sticky lg:top-24 relative h-[480px] sm:h-[540px] rounded-2xl bg-raise border border-line overflow-hidden [perspective:1100px] flex items-center justify-center shadow-[inset_0_1px_0_rgba(255,255,255,0.06)]"
          role="img"
          aria-label={`Preview: ${type === "box" ? "lens box" : "lens envelope"} for ${shownBrand}, ${shownLine}, ${colour.label.toLowerCase()} ${finish}`}
        >
          <div aria-hidden className="page-hero-dots absolute inset-0" />
          <div aria-hidden className="absolute left-1/2 bottom-[18%] -translate-x-1/2 w-72 h-8 rounded-[50%] bg-black/50 blur-xl" />
          <div ref={tiltRef} className="relative mt-16" style={{ transformStyle: "preserve-3d" }}>
            <div ref={idleRef} style={{ transformStyle: "preserve-3d" }}>
              {/* Seen slightly from above so the lid and flap read. */}
              <div style={{ transformStyle: "preserve-3d", transform: "rotateX(-22deg)" }}>{type === "box" ? box : envelope}</div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
