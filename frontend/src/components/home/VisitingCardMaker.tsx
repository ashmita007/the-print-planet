"use client";

import React, { useRef, useState } from "react";
import Link from "next/link";
import { ArrowRight, Layers } from "lucide-react";
import { gsap, useGSAP, prefersReducedMotion } from "@/lib/gsap";
import { MAKER_INPUT, MAKER_PRIMARY, MAKER_SECONDARY, MAKER_STAGE, makerChip, makerSwatch, quoteLink } from "@/components/home/makerUi";

const ACCENTS = ["#FFD31A", "#1D4ED8", "#D7263D", "#15803D", "#EA580C", "#6D28D9", "#0A0A09"] as const;

const TEMPLATES = [
  { id: "minimal", label: "Minimal" },
  { id: "band", label: "Colour band" },
  { id: "split", label: "Split" },
  { id: "dark", label: "Dark" },
] as const;

const PAPERS = [
  { id: "matte", label: "Matte", bg: "#FFFFFF", texture: "" },
  { id: "gloss", label: "Gloss", bg: "#FFFFFF", texture: "linear-gradient(120deg,transparent 30%,rgba(255,255,255,0.7) 45%,transparent 60%)" },
  { id: "textured", label: "Textured", bg: "#F6F3EA", texture: "repeating-linear-gradient(45deg,rgba(0,0,0,0.035) 0 2px,transparent 2px 5px)" },
  { id: "kraft", label: "Kraft", bg: "#C8A27A", texture: "repeating-linear-gradient(95deg,rgba(0,0,0,0.06) 0 1px,transparent 1px 4px)" },
] as const;

type TemplateId = (typeof TEMPLATES)[number]["id"];
type PaperId = (typeof PAPERS)[number]["id"];

const MAX = 28;
const DECK = 5;

/**
 * Visiting card designer: name, title, company and website on four layouts, four papers, square
 * or rounded corners and an accent colour. "Fan the deck" spreads the printed stack like a hand
 * of cards and gathers it back; the deck deals in when the section scrolls into view.
 */
export default function VisitingCardMaker() {
  const [name, setName] = useState("Asha Rao");
  const [title, setTitle] = useState("Founder");
  const [company, setCompany] = useState("Nimbus Studio");
  const [web, setWeb] = useState("nimbusstudio.in");
  const [accent, setAccent] = useState<string>(ACCENTS[0]);
  const [templateId, setTemplateId] = useState<TemplateId>("band");
  const [paperId, setPaperId] = useState<PaperId>("matte");
  const [rounded, setRounded] = useState(false);
  const [fanned, setFanned] = useState(false);

  const sectionRef = useRef<HTMLElement>(null);
  const deckRef = useRef<HTMLDivElement>(null);

  const paper = PAPERS.find((p) => p.id === paperId) ?? PAPERS[0];
  const dark = templateId === "dark";
  const ink = dark ? "#F5F3EA" : "#0A0A09";
  const sub = dark ? "#BDBAAE" : "#55534C";
  const bg = dark ? "#141413" : paper.bg;
  const shown = {
    name: name.trim() || "Your name",
    title: title.trim() || "Title",
    company: company.trim() || "Company",
    web: web.trim() || "yourcompany.in",
  };

  const quoteHref = quoteLink([
    `Visiting cards, ${paper.label.toLowerCase()} paper, ${rounded ? "rounded" : "square"} corners`,
    `Layout: ${TEMPLATES.find((t) => t.id === templateId)?.label}`,
    `Sample: ${shown.name}, ${shown.title}, ${shown.company}`,
  ]);

  /** Stacked (slight offsets) or fanned pose for the deck. */
  const pose = (fan: boolean, duration: number) => {
    const cards = deckRef.current ? Array.from(deckRef.current.children) : [];
    const mid = (DECK - 1) / 2;
    return gsap.to(cards, {
      rotation: (i) => (fan ? (i - mid) * 11 : (i - mid) * 1.2),
      x: (i) => (fan ? (i - mid) * 34 : (i - mid) * 2),
      y: (i) => (fan ? Math.abs(i - mid) * 14 : -(DECK - 1 - i) * 2),
      duration,
      ease: "back.out(1.4)",
      stagger: { each: 0.03, from: "center" },
      overwrite: "auto",
    });
  };

  // Deal the deck in once on scroll, then settle into the stacked pose.
  useGSAP(
    () => {
      if (prefersReducedMotion() || !deckRef.current) return;
      gsap.from(deckRef.current.children, {
        y: -220,
        rotation: () => gsap.utils.random(-25, 25),
        autoAlpha: 0,
        duration: 0.8,
        ease: "back.out(1.3)",
        stagger: 0.09,
        scrollTrigger: { trigger: sectionRef.current, start: "top 70%", once: true },
        onComplete: () => {
          pose(false, 0.4);
        },
      });
    },
    { scope: sectionRef },
  );

  useGSAP(
    () => {
      pose(fanned, prefersReducedMotion() ? 0 : 0.8);
    },
    { dependencies: [fanned], scope: sectionRef },
  );

  const radius = rounded ? "rounded-2xl" : "rounded-[3px]";

  const face = (
    <div className={`absolute inset-0 overflow-hidden ${radius} shadow-[0_20px_40px_-18px_rgba(0,0,0,0.7)]`} style={{ background: bg, color: ink }}>
      {paper.texture && !dark && <div aria-hidden className="absolute inset-0" style={{ backgroundImage: paper.texture }} />}
      {templateId === "band" && <div className="absolute inset-x-0 top-0 h-3" style={{ background: accent }} />}
      {templateId === "split" && <div className="absolute inset-y-0 right-0 w-[38%]" style={{ background: accent }} />}
      <div className={`relative h-full flex flex-col justify-between p-5 ${templateId === "split" ? "pr-[42%]" : ""}`}>
        <div className="flex items-center gap-2">
          <span className="w-6 h-6 rounded-md shrink-0" style={{ background: templateId === "split" ? ink : accent }} />
          <span className="text-xs font-extrabold truncate">{shown.company}</span>
        </div>
        <div className="min-w-0">
          <p className="font-heading text-lg font-extrabold leading-tight truncate">{shown.name}</p>
          <p className="text-[10px] font-semibold uppercase tracking-[0.14em] truncate" style={{ color: dark ? accent : sub }}>
            {shown.title}
          </p>
          <p className="mt-2 font-mono text-[10px] truncate" style={{ color: sub }}>
            {shown.web}
          </p>
        </div>
      </div>
    </div>
  );

  return (
    <section ref={sectionRef} aria-labelledby="vcard-maker-heading" className="max-w-7xl mx-auto px-4 sm:px-6 py-16 sm:py-24">
      <div className="grid lg:grid-cols-12 gap-10 lg:gap-14 items-start">
        <div className="lg:col-span-5">
          <p className="eyebrow mb-5">Try it live</p>
          <h2 id="vcard-maker-heading" className="text-3xl sm:text-4xl font-extrabold tracking-tight text-fg text-balance">
            Design your visiting cards
          </h2>
          <p className="mt-3 text-fg-2 text-[15px] leading-relaxed max-w-md">
            Offset and digital printed visiting cards. Pick a layout and paper, then fan the deck.
          </p>

          <div className="mt-6 grid sm:grid-cols-2 gap-4">
            <label className="block">
              <span className="text-xs font-semibold text-fg-2">Name</span>
              <input value={name} maxLength={MAX} onChange={(e) => setName(e.target.value)} className={MAKER_INPUT} placeholder="Asha Rao" />
            </label>
            <label className="block">
              <span className="text-xs font-semibold text-fg-2">Title</span>
              <input value={title} maxLength={MAX} onChange={(e) => setTitle(e.target.value)} className={MAKER_INPUT} placeholder="Founder" />
            </label>
            <label className="block">
              <span className="text-xs font-semibold text-fg-2">Company</span>
              <input value={company} maxLength={MAX} onChange={(e) => setCompany(e.target.value)} className={MAKER_INPUT} placeholder="Nimbus Studio" />
            </label>
            <label className="block">
              <span className="text-xs font-semibold text-fg-2">Website</span>
              <input value={web} maxLength={MAX} onChange={(e) => setWeb(e.target.value)} className={MAKER_INPUT} placeholder="yourcompany.in" />
            </label>
          </div>

          <fieldset className="mt-5">
            <legend className="text-xs font-semibold text-fg-2">Layout</legend>
            <div className="mt-2 flex flex-wrap gap-2">
              {TEMPLATES.map((t) => (
                <button key={t.id} type="button" aria-pressed={templateId === t.id} onClick={() => setTemplateId(t.id)} className={makerChip(templateId === t.id)}>
                  {t.label}
                </button>
              ))}
            </div>
          </fieldset>

          <fieldset className="mt-5">
            <legend className="text-xs font-semibold text-fg-2">Paper</legend>
            <div className="mt-2 flex flex-wrap gap-2">
              {PAPERS.map((p) => (
                <button key={p.id} type="button" aria-pressed={paperId === p.id} onClick={() => setPaperId(p.id)} className={makerChip(paperId === p.id)}>
                  {p.label}
                </button>
              ))}
            </div>
          </fieldset>

          <div className="mt-5 grid sm:grid-cols-2 gap-5">
            <fieldset>
              <legend className="text-xs font-semibold text-fg-2">Corners</legend>
              <div className="mt-2 flex gap-2">
                {[false, true].map((r) => (
                  <button key={String(r)} type="button" aria-pressed={rounded === r} onClick={() => setRounded(r)} className={makerChip(rounded === r)}>
                    {r ? "Rounded" : "Square"}
                  </button>
                ))}
              </div>
            </fieldset>
            <fieldset>
              <legend className="text-xs font-semibold text-fg-2">Accent</legend>
              <div className="mt-2 flex flex-wrap gap-2">
                {ACCENTS.map((a) => (
                  <button key={a} type="button" aria-pressed={accent === a} aria-label={`Accent ${a}`} onClick={() => setAccent(a)} className={`${makerSwatch(accent === a)} !w-9 !h-9`} style={{ background: a }} />
                ))}
              </div>
            </fieldset>
          </div>

          <div className="mt-8 flex flex-wrap gap-3">
            <Link href={quoteHref} prefetch={false} className={MAKER_PRIMARY}>
              Get these printed <ArrowRight className="w-4 h-4" aria-hidden />
            </Link>
            <button type="button" onClick={() => setFanned((f) => !f)} className={MAKER_SECONDARY}>
              <Layers className="w-4 h-4" aria-hidden /> {fanned ? "Stack the deck" : "Fan the deck"}
            </button>
          </div>
        </div>

        <div
          className={`${MAKER_STAGE} h-[380px] sm:h-[460px] flex items-center justify-center`}
          role="img"
          aria-label={`Preview: ${paper.label.toLowerCase()} visiting card for ${shown.name}, ${shown.title}, ${shown.company}`}
        >
          <div aria-hidden className="page-hero-dots absolute inset-0" />
          <div ref={deckRef} className="relative w-[260px] sm:w-[300px] aspect-[3.5/2]">
            {Array.from({ length: DECK }, (_, i) => (
              <div key={i} className="absolute inset-0 origin-bottom">
                {face}
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
