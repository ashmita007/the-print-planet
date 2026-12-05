"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import { flushSync } from "react-dom";
import { useRouter } from "next/navigation";
import { ArrowRight, Download, ImagePlus, Loader2, RotateCw, User, X } from "lucide-react";
import { gsap, useGSAP, prefersReducedMotion } from "@/lib/gsap";
import { DESIGN_PROOF_KEY, MAKER_CHIP_BASE, MAKER_INPUT, makerChip } from "@/components/home/makerUi";
import { renderProof } from "@/components/home/idCardProof";
import { jpegToPdf } from "@/lib/jpegPdf";

const LANYARDS = [
  { id: "yellow", label: "Yellow", strap: "#FFD31A", ink: "#0A0A09" },
  { id: "black", label: "Black", strap: "#161615", ink: "#F5F3EA" },
  { id: "red", label: "Red", strap: "#D7263D", ink: "#FFFFFF" },
  { id: "blue", label: "Royal blue", strap: "#1D4ED8", ink: "#FFFFFF" },
  { id: "navy", label: "Navy", strap: "#1E2A4A", ink: "#FFFFFF" },
  { id: "green", label: "Green", strap: "#15803D", ink: "#FFFFFF" },
  { id: "orange", label: "Orange", strap: "#EA580C", ink: "#FFFFFF" },
  { id: "purple", label: "Purple", strap: "#6D28D9", ink: "#FFFFFF" },
] as const;

const TEMPLATES = [
  { id: "band", label: "Colour band" },
  { id: "header", label: "Bold header" },
  { id: "side", label: "Side stripe" },
  { id: "wave", label: "Wave" },
  { id: "clean", label: "Clean white" },
  { id: "dark", label: "Dark" },
] as const;

const HOLDERS = [
  { id: "none", label: "No holder" },
  { id: "sleeve", label: "Clear sleeve" },
  { id: "rigid", label: "Rigid holder" },
  { id: "waterproof", label: "Waterproof pouch" },
  { id: "lock", label: "Secure lock" },
] as const;

const CARD_TYPES = [
  { id: "pvc", label: "PVC", order: "Printed PVC ID cards", back: "CR-80 PVC · 85.6 × 54 mm" },
  { id: "rfid", label: "RFID 125 kHz", order: "RFID 125 kHz ID cards", back: "CR-80 RFID · 125 kHz" },
  { id: "hf", label: "13.56 MHz (Mifare)", order: "13.56 MHz (Mifare) smart ID cards", back: "CR-80 smart card · 13.56 MHz" },
] as const;

const FINISHES = [
  { id: "glossy", label: "Glossy" },
  { id: "matte", label: "Matte" },
] as const;

const SIDES = [
  { id: "both", label: "Front and back" },
  { id: "front", label: "Front only" },
] as const;

/** Strap widths and how thick each is drawn in the preview. */
const WIDTHS = [
  { id: "12", label: "12 mm", stroke: 15 },
  { id: "16", label: "16 mm", stroke: 19 },
  { id: "20", label: "20 mm", stroke: 24 },
  { id: "25", label: "25 mm", stroke: 29 },
] as const;

const STRAP_PRINTS = [
  { id: "printed", label: "Name printed" },
  { id: "plain", label: "Plain" },
] as const;

const HOOKS = [
  { id: "trigger", label: "Trigger hook" },
  { id: "jhook", label: "J-hook" },
  { id: "lobster", label: "Lobster clasp" },
  { id: "swivel", label: "Swivel hook" },
  { id: "reel", label: "Badge reel" },
] as const;

const ITEMS = [
  { id: "cards", label: "ID cards" },
  { id: "lanyards", label: "Lanyards" },
  { id: "holders", label: "Holders" },
] as const;

const TABS = [
  { id: "card", label: "1. Card" },
  { id: "lanyard", label: "2. Strap and hook" },
  { id: "order", label: "3. Holder and quantity" },
] as const;

const BLOOD = ["", "A+", "A-", "B+", "B-", "O+", "O-", "AB+", "AB-"] as const;

type LanyardId = (typeof LANYARDS)[number]["id"];
type TemplateId = (typeof TEMPLATES)[number]["id"];
type HolderId = (typeof HOLDERS)[number]["id"];
type Orientation = "vertical" | "horizontal";
type ItemId = (typeof ITEMS)[number]["id"];
type TabId = (typeof TABS)[number]["id"];

/** Order options that stay as they are when the visitor switches preset. */
interface Options {
  cardType: (typeof CARD_TYPES)[number]["id"];
  finish: (typeof FINISHES)[number]["id"];
  sides: (typeof SIDES)[number]["id"];
  width: (typeof WIDTHS)[number]["id"];
  strapPrint: (typeof STRAP_PRINTS)[number]["id"];
  hook: (typeof HOOKS)[number]["id"];
  breakaway: boolean;
  items: ItemId[];
  qty: string;
}

const DEFAULT_OPTIONS: Options = {
  cardType: "pvc",
  finish: "glossy",
  sides: "both",
  width: "20",
  strapPrint: "printed",
  hook: "trigger",
  breakaway: false,
  items: ["cards", "lanyards", "holders"],
  qty: "500",
};

const QTY_PRESETS = ["100", "250", "500", "1000"] as const;

const labelOf = <T extends { id: string; label: string }>(list: readonly T[], id: string) => list.find((x) => x.id === id)?.label ?? "";

interface Design {
  name: string;
  role: string;
  org: string;
  blood: string;
  lanyardId: LanyardId;
  templateId: TemplateId;
  orientation: Orientation;
  holderId: HolderId;
}

const PRESETS: { id: string; label: string; design: Design }[] = [
  {
    id: "school",
    label: "School",
    design: { name: "Asha Rao", role: "Class 8 · Section B", org: "Green Valley School", blood: "B+", lanyardId: "blue", templateId: "header", orientation: "vertical", holderId: "sleeve" },
  },
  {
    id: "office",
    label: "Office",
    design: { name: "Rahul Mehta", role: "Senior Engineer", org: "Nimbus Tech", blood: "", lanyardId: "black", templateId: "side", orientation: "vertical", holderId: "rigid" },
  },
  {
    id: "event",
    label: "Event pass",
    design: { name: "Priya Nair", role: "Speaker", org: "Startup Summit", blood: "", lanyardId: "red", templateId: "wave", orientation: "horizontal", holderId: "none" },
  },
  {
    id: "hospital",
    label: "Hospital",
    design: { name: "Dr. Kiran S", role: "Cardiology", org: "City Care Hospital", blood: "O+", lanyardId: "green", templateId: "clean", orientation: "vertical", holderId: "sleeve" },
  },
];

const MAX = 28;
const MAX_UPLOAD_BYTES = 5 * 1024 * 1024;

/** Stable 4-digit number from the text, so the mock ID does not change on every render. */
function idNumber(seed: string): string {
  let h = 7;
  for (const ch of seed) h = (h * 31 + ch.charCodeAt(0)) % 9000;
  return String(1000 + h);
}

/** A 9x9 pattern that looks like a QR code (three solid corner blocks), derived from the text. Decorative only. */
function codeCells(seed: string): boolean[] {
  let h = 2166136261;
  return Array.from({ length: 81 }, (_, i) => {
    const row = Math.floor(i / 9);
    const col = i % 9;
    if ((row < 3 && col < 3) || (row < 3 && col > 5) || (row > 5 && col < 3)) return true;
    h ^= seed.charCodeAt(i % Math.max(seed.length, 1)) || 0;
    h = Math.imul(h, 16777619) >>> 0;
    return (h & 3) === 0;
  });
}

/** Object URL for a picked image, revoked when it is replaced or the component unmounts. Never uploaded. */
function useLocalImage() {
  const [url, setUrl] = useState<string | null>(null);
  const [error, setError] = useState("");
  useEffect(() => () => {
    if (url) URL.revokeObjectURL(url);
  }, [url]);
  const pick = (file: File | undefined) => {
    if (!file) return;
    if (!file.type.startsWith("image/")) return setError("Please choose an image file.");
    if (file.size > MAX_UPLOAD_BYTES) return setError("Please choose an image under 5 MB.");
    setError("");
    setUrl(URL.createObjectURL(file));
  };
  return { url, error, pick, clear: () => setUrl(null) };
}

/**
 * Live ID card maker: presets, six card templates, portrait or landscape, eight lanyard colours,
 * holders, blood group, and the visitor's own photo and logo (kept in the browser). The card
 * swings in on its lanyard, turns toward the pointer with a moving gloss, spins edge-on to
 * "reprint" when the design changes, and flips to its back. "Get this printed" opens the quote
 * form with the design written out.
 */
export default function IdCardMaker() {
  const [design, setDesign] = useState<Design>(PRESETS[0].design);
  const [presetId, setPresetId] = useState<string | null>(PRESETS[0].id);
  const [flipped, setFlipped] = useState(false);
  const [opts, setOpts] = useState<Options>(DEFAULT_OPTIONS);
  const [tab, setTab] = useState<TabId>("card");
  const [sending, setSending] = useState(false);
  const [downloading, setDownloading] = useState(false);
  const router = useRouter();
  const photo = useLocalImage();
  const logo = useLocalImage();

  const sectionRef = useRef<HTMLElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const swayRef = useRef<HTMLDivElement>(null);
  const swingRef = useRef<HTMLDivElement>(null);
  const tiltRef = useRef<HTMLDivElement>(null);
  const spinRef = useRef<HTMLDivElement>(null);
  const flipRef = useRef<HTMLDivElement>(null);
  const glossRef = useRef<HTMLDivElement>(null);

  const { name, role, org, blood, lanyardId, templateId, orientation, holderId } = design;
  const lanyard = LANYARDS.find((l) => l.id === lanyardId) ?? LANYARDS[0];
  const shownName = name.trim() || "Your name";
  const shownRole = role.trim() || "Role";
  const shownOrg = org.trim() || "Your organisation";
  const cardNo = idNumber(shownName + shownOrg);
  const cells = useMemo(() => codeCells(shownOrg + shownName), [shownOrg, shownName]);
  const strapText = Array.from({ length: 6 }, () => shownOrg.toUpperCase()).join("  •  ");
  const horizontal = orientation === "horizontal";

  const cardType = CARD_TYPES.find((c) => c.id === opts.cardType) ?? CARD_TYPES[0];
  const strap = WIDTHS.find((w) => w.id === opts.width) ?? WIDTHS[2];
  const printedStrap = opts.strapPrint === "printed";
  const wants = (item: ItemId) => opts.items.includes(item);
  const qty = /^\d{1,6}$/.test(opts.qty) && Number(opts.qty) > 0 ? opts.qty : "";

  // One source for the quote notes and the proof sheet, so the owner reads the same thing in both.
  const specs: [string, string][] = [
    ["Order", ITEMS.filter((i) => wants(i.id)).map((i) => i.label).join(" + ")],
    ...(qty ? ([["Quantity", `${qty} pieces`]] as [string, string][]) : []),
  ];
  if (wants("cards")) {
    specs.push(
      ["Card", `${cardType.order}, CR-80 ${horizontal ? "landscape" : "portrait"}`],
      ["Design and finish", `${labelOf(TEMPLATES, templateId)}, ${labelOf(FINISHES, opts.finish).toLowerCase()}, ${opts.sides === "both" ? "printed both sides" : "front only"}`],
      ["On the card", [blood ? `blood group ${blood}` : "", photo.url ? "own photo" : "photo", logo.url ? "own logo" : ""].filter(Boolean).join(", ")],
    );
  }
  if (wants("lanyards")) {
    specs.push([
      "Lanyard",
      `${lanyard.label}, ${strap.label}, ${printedStrap ? `"${shownOrg}" printed` : "plain"}, ${labelOf(HOOKS, opts.hook).toLowerCase()}${opts.breakaway ? ", breakaway safety buckle" : ""}`,
    ]);
  }
  if (wants("holders") && holderId !== "none") specs.push(["Holder", labelOf(HOLDERS, holderId)]);
  specs.push(["Sample text", `${shownName}, ${shownRole}, ${shownOrg}`]);

  const quoteHref =
    `/quote?product=${encodeURIComponent(specs.map(([k, v]) => `${k}: ${v}`).join(". "))}` + (qty ? `&qty=${qty}` : "");

  function toggleItem(item: ItemId) {
    setOpts((o) => {
      const items = o.items.includes(item) ? o.items.filter((i) => i !== item) : [...o.items, item];
      return items.length ? { ...o, items } : o;
    });
  }

  /** The proof sheet as a one-page PDF, ready to print. */
  async function proofPdf(): Promise<Blob> {
    const jpeg = await renderProof({
      name: shownName,
      role: shownRole,
      org: shownOrg,
      blood,
      orientation,
      templateId,
      strap: lanyard.strap,
      strapInk: lanyard.ink,
      photoUrl: photo.url,
      logoUrl: logo.url,
      cardNo,
      cells,
      backLine: cardType.back,
      printBack: opts.sides === "both",
      cardsOrdered: wants("cards"),
      strapText: wants("lanyards") ? (printedStrap ? shownOrg : "") : null,
      specs,
    });
    return new Blob([jpegToPdf(new Uint8Array(await jpeg.arrayBuffer()))], { type: "application/pdf" });
  }

  async function downloadPdf() {
    if (downloading) return;
    setDownloading(true);
    try {
      const url = URL.createObjectURL(await proofPdf());
      const a = document.createElement("a");
      a.href = url;
      a.download = "id-card-design.pdf";
      a.click();
      setTimeout(() => URL.revokeObjectURL(url), 10_000);
    } catch {
      // No canvas available: the quote button still sends the written-out design.
    } finally {
      setDownloading(false);
    }
  }

  /** Draws the proof sheet as a PDF, hands it to the quote form through sessionStorage, then opens the form. */
  async function getPrinted(e: React.MouseEvent<HTMLAnchorElement>) {
    // New-tab and other modified clicks follow the plain link (written-out design, no image).
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return;
    e.preventDefault();
    if (sending) return;
    setSending(true);
    let href = quoteHref;
    try {
      const blob = await proofPdf();
      const dataUrl = await new Promise<string>((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(String(reader.result));
        reader.onerror = () => reject(reader.error);
        reader.readAsDataURL(blob);
      });
      sessionStorage.setItem(DESIGN_PROOF_KEY, dataUrl);
      href += "&design=1";
    } catch {
      // No canvas or storage full: the quote form still gets the written-out design.
    }
    // Stays "sending" until the quote page replaces this one, so a second click cannot push twice.
    router.push(href);
  }

  useGSAP(
    () => {
      if (prefersReducedMotion()) return;
      // Entrance: the card drops in on its lanyard when the section scrolls in.
      gsap.from(swingRef.current, {
        y: -160,
        rotation: 14,
        duration: 1.8,
        ease: "elastic.out(1, 0.35)",
        scrollTrigger: { trigger: sectionRef.current, start: "top 70%", once: true },
      });
      const sway = gsap.to(swayRef.current, { rotation: 1.6, duration: 2.8, ease: "sine.inOut", yoyo: true, repeat: -1 });
      const onVisibility = () => (document.hidden ? sway.pause() : sway.resume());
      document.addEventListener("visibilitychange", onVisibility);

      const stage = stageRef.current;
      if (!stage || !window.matchMedia("(hover: hover) and (pointer: fine)").matches) {
        return () => document.removeEventListener("visibilitychange", onVisibility);
      }
      // Fine pointers turn the card toward the cursor; the gloss slides the opposite way like light on PVC.
      const ry = gsap.quickTo(tiltRef.current, "rotationY", { duration: 0.7, ease: "power3.out" });
      const rx = gsap.quickTo(tiltRef.current, "rotationX", { duration: 0.7, ease: "power3.out" });
      const gx = gsap.quickTo(glossRef.current, "xPercent", { duration: 0.7, ease: "power3.out" });
      const move = (e: PointerEvent) => {
        const r = stage.getBoundingClientRect();
        const dx = (e.clientX - r.left) / r.width - 0.5;
        ry(dx * 36);
        rx(((e.clientY - r.top) / r.height - 0.5) * -14);
        gx(dx * -60);
      };
      const leave = () => {
        ry(0);
        rx(0);
        gx(0);
      };
      stage.addEventListener("pointermove", move);
      stage.addEventListener("pointerleave", leave);
      return () => {
        document.removeEventListener("visibilitychange", onVisibility);
        stage.removeEventListener("pointermove", move);
        stage.removeEventListener("pointerleave", leave);
      };
    },
    { scope: sectionRef },
  );

  /**
   * Apply a design change. Template, orientation and preset changes "reprint": the card spins
   * edge-on, the new design is committed while it is invisible, and it spins back with a swing.
   * Small changes (lanyard, holder, blood group) only nudge the swing.
   */
  // Click handler only (never called during render); the tweens end on their own.
  function change(patch: Partial<Design>, reprint: boolean, nextPreset: string | null = null) {
    const apply = () => {
      setDesign((d) => ({ ...d, ...patch }));
      setPresetId(nextPreset);
    };
    if (prefersReducedMotion()) return apply();
    if (!reprint) {
      apply();
      gsap.fromTo(swingRef.current, { rotation: gsap.utils.random([-9, 9]) }, { rotation: 0, duration: 1.6, ease: "elastic.out(1, 0.3)", overwrite: "auto" });
      return;
    }
    gsap.to(spinRef.current, {
      rotationY: 90,
      scale: 0.92,
      duration: 0.22,
      ease: "power2.in",
      overwrite: "auto",
      onComplete: () => {
        flushSync(apply);
        // The tab may have changed during the spin and unmounted the card.
        if (!spinRef.current || !swingRef.current) return;
        gsap.fromTo(spinRef.current, { rotationY: -90 }, { rotationY: 0, scale: 1, duration: 0.6, ease: "back.out(1.7)" });
        gsap.fromTo(swingRef.current, { rotation: gsap.utils.random([-6, 6]) }, { rotation: 0, duration: 1.4, ease: "elastic.out(1, 0.35)", overwrite: "auto" });
      },
    });
  }

  useGSAP(
    () => {
      const to = flipped ? 180 : 0;
      if (prefersReducedMotion()) gsap.set(flipRef.current, { rotationY: to });
      else gsap.to(flipRef.current, { rotationY: to, duration: 0.9, ease: "back.out(1.4)", overwrite: "auto" });
    },
    { dependencies: [flipped], scope: sectionRef },
  );

  // A newly picked photo or logo pops in.
  useGSAP(
    () => {
      if (prefersReducedMotion()) return;
      gsap.utils.toArray<HTMLElement>("[data-pop]").forEach((el) => gsap.from(el, { scale: 0.6, autoAlpha: 0, duration: 0.6, ease: "back.out(2)" }));
    },
    { dependencies: [photo.url, logo.url], scope: spinRef, revertOnUpdate: true },
  );

  const dark = templateId === "dark";
  const ink = dark ? { bg: "#141413", text: "#F5F3EA", sub: "#BDBAAE", tile: "#222220" } : { bg: "#FFFFFF", text: "#0A0A09", sub: "#55534C", tile: "#ECEBE6" };
  const size = horizontal ? "w-[300px] sm:w-[340px] aspect-[85.6/54]" : "w-[230px] aspect-[54/85.6]";

  const orgMark = (
    <span className="flex items-center gap-2 min-w-0">
      {logo.url && (
        <img data-pop src={logo.url} alt="" className="h-6 w-6 rounded object-contain bg-white/90 shrink-0" />
      )}
      <span className="text-[13px] font-extrabold leading-tight truncate">{shownOrg}</span>
    </span>
  );

  const photoBox = (cls: string) => (
    <div className={`overflow-hidden flex items-center justify-center shrink-0 ${cls}`} style={{ background: ink.tile }}>
      {photo.url ? (
        <img data-pop src={photo.url} alt="" className="w-full h-full object-cover" />
      ) : (
        <User className="w-1/2 h-1/2" style={{ color: ink.sub }} aria-hidden />
      )}
    </div>
  );

  const details = (align: "center" | "left") => (
    <div className={align === "center" ? "text-center px-4" : "text-left min-w-0"}>
      <p className="font-heading text-xl font-extrabold leading-tight break-words">{shownName}</p>
      <p className="mt-1 text-[11px] font-semibold uppercase tracking-[0.14em]" style={{ color: ink.sub }}>
        {shownRole}
      </p>
      {blood && (
        <p className="mt-2 inline-flex items-center gap-1 rounded px-1.5 py-0.5 text-[10px] font-bold" style={{ background: "#D7263D", color: "#fff" }}>
          Blood {blood}
        </p>
      )}
    </div>
  );

  const footer = (
    <div className="flex items-end justify-between gap-3">
      <span className="font-mono text-[11px] tabular-nums" style={{ color: ink.sub }}>
        ID {cardNo}
      </span>
      <span
        className="h-6 w-20"
        style={{
          backgroundImage: `repeating-linear-gradient(90deg, ${ink.text} 0 2px, transparent 2px 4px, ${ink.text} 4px 5px, transparent 5px 8px)`,
        }}
      />
    </div>
  );

  const header = () => {
    const accent = { background: lanyard.strap, color: lanyard.ink };
    switch (templateId) {
      case "band":
        return <div className="mt-3 px-4 py-2.5" style={accent}>{orgMark}</div>;
      case "header":
        return (
          <div className={`${horizontal ? "h-12" : "h-24"} px-4 pt-3 flex justify-center items-start`} style={accent}>
            {orgMark}
          </div>
        );
      case "wave":
        return (
          <div className="relative" style={{ color: lanyard.ink }}>
            <svg viewBox="0 0 230 60" preserveAspectRatio="none" className={`block w-full ${horizontal ? "h-12" : "h-16"}`} aria-hidden>
              <path d="M0 0 H230 V40 C 170 62, 90 20, 0 48 Z" fill={lanyard.strap} />
            </svg>
            <div className="absolute inset-x-0 top-2.5 px-4">{orgMark}</div>
          </div>
        );
      default:
        return <div className="mt-3 px-4">{orgMark}</div>;
    }
  };

  const front = (
    <div className="absolute inset-0 rounded-2xl overflow-hidden flex shadow-[0_30px_60px_-20px_rgba(0,0,0,0.7),inset_0_1px_0_rgba(255,255,255,0.6)] [backface-visibility:hidden]" style={{ background: ink.bg, color: ink.text }}>
      {templateId === "side" && <div className="w-3 shrink-0" style={{ background: lanyard.strap }} />}
      <div className="relative flex-1 min-w-0 flex flex-col">
        {!horizontal && <div className="mx-auto mt-3 w-12 h-2.5 rounded-full bg-black/15 shrink-0" />}
        {header()}
        {horizontal ? (
          <div className="flex-1 flex items-center gap-4 px-4 py-2">
            {photoBox("w-20 h-24 rounded-lg")}
            {details("left")}
          </div>
        ) : (
          <>
            {photoBox(`mx-auto w-24 h-24 ${templateId === "header" ? "-mt-10 rounded-full ring-4 ring-white" : "mt-5 rounded-xl"}`)}
            <div className="mt-4">{details("center")}</div>
          </>
        )}
        <div className="mt-auto px-4 pb-3">{footer}</div>
        {(templateId === "clean" || templateId === "dark") && <div className="h-2 shrink-0" style={{ background: lanyard.strap }} />}
      </div>
      {/* Gloss: a soft band of light that slides as the card turns. */}
      <div ref={glossRef} aria-hidden className={`absolute -inset-y-4 -left-1/2 w-[200%] pointer-events-none bg-[linear-gradient(105deg,transparent_40%,rgba(255,255,255,0.28)_50%,transparent_60%)] mix-blend-soft-light transition-opacity ${opts.finish === "matte" ? "opacity-0" : ""}`} />
    </div>
  );

  const back = (
    <div className="absolute inset-0 rounded-2xl overflow-hidden flex flex-col items-center justify-center gap-3 px-5 text-center shadow-[0_30px_60px_-20px_rgba(0,0,0,0.7)] [backface-visibility:hidden] [transform:rotateY(180deg)]" style={{ background: ink.bg, color: ink.text }}>
      {opts.sides === "both" ? (
        <>
          <div className={`grid grid-cols-9 gap-[2px] p-1.5 rounded-md bg-white ${horizontal ? "w-20 h-20" : "w-28 h-28"}`}>
            {cells.map((on, i) => (
              <span key={i} className={on ? "bg-black" : "bg-white"} />
            ))}
          </div>
          <p className="text-xs font-semibold leading-relaxed" style={{ color: ink.sub }}>
            If found, please return to <span className="font-extrabold" style={{ color: ink.text }}>{shownOrg}</span>
          </p>
          <p className="font-mono text-[10px]" style={{ color: ink.sub }}>
            {cardType.back}
          </p>
          <div className="absolute inset-x-0 bottom-0 h-2" style={{ background: lanyard.strap }} />
        </>
      ) : (
        <p className="text-xs font-semibold" style={{ color: ink.sub }}>
          Back left blank
        </p>
      )}
    </div>
  );

  const upload = (label: string, img: ReturnType<typeof useLocalImage>) => (
    <div>
      <div className="flex items-center gap-2">
        <label className={`${MAKER_CHIP_BASE} border-line-2 text-fg hover:border-fg inline-flex items-center gap-2 cursor-pointer focus-within:border-brand`}>
          <ImagePlus className="w-4 h-4" aria-hidden />
          {img.url ? `Change ${label.toLowerCase()}` : `Add ${label.toLowerCase()}`}
          <input type="file" accept="image/*" className="sr-only" onChange={(e) => { img.pick(e.target.files?.[0]); e.target.value = ""; }} />
        </label>
        {img.url && (
          <button type="button" onClick={img.clear} aria-label={`Remove ${label.toLowerCase()}`} className="w-11 h-11 rounded-md border border-line-2 text-fg hover:border-fg flex items-center justify-center active:scale-[0.97]">
            <X className="w-4 h-4" aria-hidden />
          </button>
        )}
      </div>
      {img.error && <p role="alert" className="mt-1 text-xs text-bad">{img.error}</p>}
    </div>
  );

  const chipGroup = <T extends { id: string; label: string }>(legend: string, list: readonly T[], value: string, onPick: (id: T["id"]) => void) => (
    <fieldset className="mt-5">
      <legend className="text-xs font-semibold text-fg-2">{legend}</legend>
      <div className="mt-2 flex flex-wrap gap-2">
        {list.map((o) => (
          <button key={o.id} type="button" aria-pressed={value === o.id} onClick={() => onPick(o.id)} className={makerChip(value === o.id)}>
            {o.label}
          </button>
        ))}
      </div>
    </fieldset>
  );

  return (
    <section ref={sectionRef} aria-labelledby="card-maker-heading" className="max-w-7xl mx-auto px-4 sm:px-6 py-16 sm:py-24">
      <div className="grid lg:grid-cols-12 gap-10 lg:gap-14 items-start">
        <div className="lg:col-span-5">
          <p className="eyebrow mb-5">Try it live</p>
          <h2 id="card-maker-heading" className="text-3xl sm:text-4xl font-extrabold tracking-tight text-fg text-balance">
            Design your ID card, lanyard and holder
          </h2>
          <p className="mt-3 text-fg-2 text-[15px] leading-relaxed max-w-md">
            Start from a preset, pick the card, lanyard and holder, and see it live. Your design reaches us as an image
            with every option written out. We print in Bengaluru and send a free digital proof before printing.
          </p>

          <div role="tablist" aria-label="ID card design steps" className="mt-6 inline-flex flex-wrap gap-1 p-1 rounded-lg bg-raise border border-line">
            {TABS.map((t, i) => (
              <button
                key={t.id}
                type="button"
                role="tab"
                id={`idcard-tab-${t.id}`}
                aria-selected={tab === t.id}
                aria-controls={`idcard-panel-${t.id}`}
                tabIndex={tab === t.id ? 0 : -1}
                onClick={() => setTab(t.id)}
                onKeyDown={(e) => {
                  if (e.key !== "ArrowRight" && e.key !== "ArrowLeft") return;
                  const next = TABS[(i + (e.key === "ArrowRight" ? 1 : TABS.length - 1)) % TABS.length];
                  setTab(next.id);
                  document.getElementById(`idcard-tab-${next.id}`)?.focus();
                }}
                className={`min-h-10 px-4 rounded-md text-sm font-semibold transition-colors ${tab === t.id ? "bg-fg text-canvas" : "text-fg-2 hover:text-fg"}`}
              >
                {t.label}
              </button>
            ))}
          </div>

          <div role="tabpanel" id="idcard-panel-card" aria-labelledby="idcard-tab-card" hidden={tab !== "card"}>
            <fieldset className="mt-6">
              <legend className="text-xs font-semibold text-fg-2">Start from</legend>
              <div className="mt-2 flex flex-wrap gap-2">
                {PRESETS.map((p) => (
                  <button key={p.id} type="button" aria-pressed={presetId === p.id} onClick={() => change(p.design, true, p.id)} className={makerChip(presetId === p.id)}>
                    {p.label}
                  </button>
                ))}
              </div>
            </fieldset>

            <div className="mt-5 grid sm:grid-cols-2 gap-4">
              <label className="block sm:col-span-2">
                <span className="text-xs font-semibold text-fg-2">Name on card</span>
                <input value={name} maxLength={MAX} onChange={(e) => setDesign((d) => ({ ...d, name: e.target.value }))} className={MAKER_INPUT} placeholder="Asha Rao" />
              </label>
              <label className="block">
                <span className="text-xs font-semibold text-fg-2">Role or class</span>
                <input value={role} maxLength={MAX} onChange={(e) => setDesign((d) => ({ ...d, role: e.target.value }))} className={MAKER_INPUT} placeholder="Operations" />
              </label>
              <label className="block">
                <span className="text-xs font-semibold text-fg-2">Organisation</span>
                <input value={org} maxLength={MAX} onChange={(e) => setDesign((d) => ({ ...d, org: e.target.value }))} className={MAKER_INPUT} placeholder="Green Valley School" />
              </label>
              <label className="block">
                <span className="text-xs font-semibold text-fg-2">Blood group</span>
                <select value={blood} onChange={(e) => change({ blood: e.target.value }, false, presetId)} className={MAKER_INPUT}>
                  {BLOOD.map((b) => (
                    <option key={b} value={b}>
                      {b || "Not on card"}
                    </option>
                  ))}
                </select>
              </label>
              <div className="flex flex-col justify-end gap-2">{upload("Photo", photo)}</div>
              <div className="sm:col-span-2">{upload("Logo", logo)}</div>
              {(photo.url || logo.url) && (
                <p className="sm:col-span-2 -mt-2 text-xs text-fg-3">Your images stay on this device. They are sent only inside the design image when you ask for a quote.</p>
              )}
            </div>

            <fieldset className="mt-6">
              <legend className="text-xs font-semibold text-fg-2">Card design</legend>
              <div className="mt-2 flex flex-wrap gap-2">
                {TEMPLATES.map((t) => (
                  <button key={t.id} type="button" aria-pressed={templateId === t.id} onClick={() => change({ templateId: t.id }, true)} className={makerChip(templateId === t.id)}>
                    {t.label}
                  </button>
                ))}
              </div>
            </fieldset>

            <fieldset className="mt-5">
              <legend className="text-xs font-semibold text-fg-2">Orientation</legend>
              <div className="mt-2 flex gap-2">
                {(["vertical", "horizontal"] as const).map((o) => (
                  <button key={o} type="button" aria-pressed={orientation === o} onClick={() => change({ orientation: o }, true)} className={makerChip(orientation === o)}>
                    {o === "vertical" ? "Portrait" : "Landscape"}
                  </button>
                ))}
              </div>
            </fieldset>
            {chipGroup("Card type", CARD_TYPES, opts.cardType, (cardType) => setOpts((o) => ({ ...o, cardType })))}
            <div className="grid sm:grid-cols-2 gap-x-5">
              {chipGroup("Finish", FINISHES, opts.finish, (finish) => setOpts((o) => ({ ...o, finish })))}
              {chipGroup("Printing", SIDES, opts.sides, (sides) => {
                setOpts((o) => ({ ...o, sides }));
                setFlipped(sides === "front" ? false : flipped);
              })}
            </div>
          </div>

          <div role="tabpanel" id="idcard-panel-lanyard" aria-labelledby="idcard-tab-lanyard" hidden={tab !== "lanyard"}>
            <fieldset className="mt-6">
              <legend className="text-xs font-semibold text-fg-2">Lanyard and accent colour</legend>
              <div className="mt-2 flex flex-wrap gap-2.5">
                {LANYARDS.map((l) => (
                  <button
                    key={l.id}
                    type="button"
                    aria-pressed={lanyardId === l.id}
                    aria-label={`${l.label} lanyard`}
                    onClick={() => change({ lanyardId: l.id }, false)}
                    className={`w-11 h-11 rounded-full border-2 transition-transform active:scale-[0.92] shadow-[inset_0_1px_0_rgba(255,255,255,0.35)] ${
                      lanyardId === l.id ? "border-fg scale-110" : "border-line-2 hover:scale-105"
                    }`}
                    style={{ background: l.strap }}
                  />
                ))}
              </div>
            </fieldset>
            {chipGroup("Strap width", WIDTHS, opts.width, (width) => setOpts((o) => ({ ...o, width })))}
            {chipGroup("Strap print", STRAP_PRINTS, opts.strapPrint, (strapPrint) => setOpts((o) => ({ ...o, strapPrint })))}
            {chipGroup("Card end", HOOKS, opts.hook, (hook) => setOpts((o) => ({ ...o, hook })))}
            <fieldset className="mt-5">
              <legend className="text-xs font-semibold text-fg-2">Safety</legend>
              <div className="mt-2 flex flex-wrap gap-2">
                <button type="button" aria-pressed={opts.breakaway} onClick={() => setOpts((o) => ({ ...o, breakaway: !o.breakaway }))} className={makerChip(opts.breakaway)}>
                  Breakaway buckle
                </button>
              </div>
            </fieldset>
          </div>

          <div role="tabpanel" id="idcard-panel-order" aria-labelledby="idcard-tab-order" hidden={tab !== "order"}>
            <fieldset className="mt-6">
              <legend className="text-xs font-semibold text-fg-2">Holder</legend>
              <div className="mt-2 flex flex-wrap gap-2">
                {HOLDERS.map((h) => (
                  <button key={h.id} type="button" aria-pressed={holderId === h.id} onClick={() => change({ holderId: h.id }, false)} className={makerChip(holderId === h.id)}>
                    {h.label}
                  </button>
                ))}
              </div>
            </fieldset>
            <fieldset className="mt-5">
              <legend className="text-xs font-semibold text-fg-2">What you need</legend>
              <div className="mt-2 flex flex-wrap gap-2">
                {ITEMS.map((i) => (
                  <button key={i.id} type="button" aria-pressed={wants(i.id)} onClick={() => toggleItem(i.id)} className={makerChip(wants(i.id))}>
                    {i.label}
                  </button>
                ))}
              </div>
            </fieldset>
            <fieldset className="mt-5">
              <legend className="text-xs font-semibold text-fg-2">Quantity</legend>
              <div className="mt-2 flex flex-wrap items-center gap-2">
                {QTY_PRESETS.map((q) => (
                  <button key={q} type="button" aria-pressed={opts.qty === q} onClick={() => setOpts((o) => ({ ...o, qty: q }))} className={makerChip(opts.qty === q)}>
                    {q}
                  </button>
                ))}
                <label className="sr-only" htmlFor="idcard-qty">
                  Other quantity
                </label>
                <input
                  id="idcard-qty"
                  inputMode="numeric"
                  value={opts.qty}
                  maxLength={6}
                  onChange={(e) => setOpts((o) => ({ ...o, qty: e.target.value.replace(/\D/g, "") }))}
                  className={MAKER_INPUT.replace("mt-1.5 w-full", "w-28")}
                  placeholder="Other"
                />
              </div>
            </fieldset>
          </div>

          <div className="mt-8 flex flex-wrap gap-3">
            <a href={quoteHref} onClick={getPrinted} aria-busy={sending} className="inline-flex items-center gap-2 min-h-12 px-6 rounded-md bg-brand hover:bg-brand-hover text-on-brand font-bold text-sm active:scale-[0.97]">
              {sending ? <Loader2 className="w-4 h-4 animate-spin" aria-hidden /> : null}
              Get this printed <ArrowRight className="w-4 h-4" aria-hidden />
            </a>
            <button type="button" onClick={downloadPdf} aria-busy={downloading} className="inline-flex items-center gap-2 min-h-12 px-5 rounded-md border border-line-2 text-fg hover:border-fg text-sm font-semibold active:scale-[0.97]">
              {downloading ? <Loader2 className="w-4 h-4 animate-spin" aria-hidden /> : <Download className="w-4 h-4" aria-hidden />} Download PDF
            </button>
            {opts.sides === "both" && (
              <button type="button" onClick={() => setFlipped((f) => !f)} className="inline-flex items-center gap-2 min-h-12 px-5 rounded-md border border-line-2 text-fg hover:border-fg text-sm font-semibold active:scale-[0.97]">
                <RotateCw className="w-4 h-4" aria-hidden /> {flipped ? "Show front" : "Flip card"}
              </button>
            )}
          </div>
          <p className="mt-3 text-xs text-fg-3">Your design goes to the quote form as a PDF, so we print exactly what you made.</p>
        </div>

        <div
          ref={stageRef}
          className="lg:col-span-7 lg:sticky lg:top-24 relative h-[640px] rounded-2xl bg-raise border border-line overflow-hidden [perspective:1200px] shadow-[inset_0_1px_0_rgba(255,255,255,0.06)]"
          aria-label={`Preview: ${orientation} ID card for ${shownName}, ${shownRole}, ${shownOrg}, on a ${lanyard.label.toLowerCase()} lanyard`}
          role="img"
        >
          <div aria-hidden="true" className="page-hero-dots absolute inset-0" />
          <div aria-hidden="true" className="absolute inset-x-0 bottom-0 h-1/2 bg-[radial-gradient(60%_60%_at_50%_100%,rgba(255,211,26,0.10),transparent)]" />
          {/* Centring lives on its own layer so GSAP rotations never overwrite it. */}
          <div className="absolute left-1/2 top-0 -translate-x-1/2" style={{ transformStyle: "preserve-3d" }}>
            <div ref={swayRef} className="origin-top" style={{ transformStyle: "preserve-3d" }}>
              <div ref={swingRef} className="origin-top flex flex-col items-center" style={{ transformStyle: "preserve-3d" }}>
                {/* Lanyard: two straps meeting at the clip, the organisation printed along them. */}
                <svg width="260" height="230" viewBox="0 0 260 230" className="block">
                  <defs>
                    <path id="strap-l" d="M40 -10 L122 214" />
                    <path id="strap-r" d="M220 -10 L138 214" />
                  </defs>
                  <path d="M40 -10 L122 214" stroke={lanyard.strap} strokeWidth={strap.stroke} strokeLinecap="round" />
                  <path d="M220 -10 L138 214" stroke={lanyard.strap} strokeWidth={strap.stroke} strokeLinecap="round" />
                  {printedStrap && (
                    <>
                      <text fontSize={(strap.stroke * 0.375).toFixed(1)} fontWeight="800" letterSpacing="1.5" fill={lanyard.ink} dy={(strap.stroke * 0.125).toFixed(1)}>
                        <textPath href="#strap-l">{strapText}</textPath>
                      </text>
                      <text fontSize={(strap.stroke * 0.375).toFixed(1)} fontWeight="800" letterSpacing="1.5" fill={lanyard.ink} dy={(strap.stroke * 0.125).toFixed(1)}>
                        <textPath href="#strap-r">{strapText}</textPath>
                      </text>
                    </>
                  )}
                  {opts.breakaway && (
                    // Safety buckle on the left strap, drawn across it.
                    <g transform="translate(57 36) rotate(-20.1)">
                      <rect x={-(strap.stroke + 6) / 2} y="-8" width={strap.stroke + 6} height="16" rx="3" fill="#2A2A28" />
                      <line x1={-(strap.stroke + 6) / 2} y1="0" x2={(strap.stroke + 6) / 2} y2="0" stroke="#55534C" strokeWidth="1.5" />
                    </g>
                  )}
                  <LanyardEnd hook={opts.hook} />
                </svg>

                <div ref={tiltRef} style={{ transformStyle: "preserve-3d" }} className="-mt-1">
                  <div ref={spinRef} style={{ transformStyle: "preserve-3d" }} className="relative">
                    {holderId !== "none" && (
                      <div
                        aria-hidden
                        className={`absolute rounded-[1.4rem] pointer-events-none z-10 overflow-hidden ${
                          holderId === "rigid" || holderId === "lock"
                            ? "-inset-2.5 border-[6px] border-white/30 bg-white/[0.06] shadow-[inset_0_1px_0_rgba(255,255,255,0.5)]"
                            : holderId === "waterproof"
                              ? "-inset-x-2.5 -bottom-2.5 -top-8 border-2 border-white/45 bg-sky-100/[0.10]"
                              : "-inset-1.5 border border-white/50 bg-white/[0.08]"
                        }`}
                        style={{ transform: "translateZ(2px)" }}
                      >
                        {holderId === "waterproof" ? (
                          // Zip-lock seal across the top of the pouch.
                          <div className="absolute top-4 inset-x-0 h-1.5 bg-white/40 border-y border-white/60" />
                        ) : (
                          <div className="absolute top-1.5 left-1/2 -translate-x-1/2 w-10 h-2 rounded-full bg-black/25" />
                        )}
                        {holderId === "lock" && (
                          <div className="absolute top-0 left-1/2 -translate-x-1/2 w-9 h-4 rounded-b-md" style={{ background: lanyard.strap }} />
                        )}
                        <div className="holder-sheen absolute inset-0" />
                      </div>
                    )}
                    <div ref={flipRef} className={`relative ${size}`} style={{ transformStyle: "preserve-3d" }}>
                      {front}
                      {back}
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

/** Metal end of the lanyard where the card hangs, drawn for each fitting. */
function LanyardEnd({ hook }: { hook: Options["hook"] }) {
  const crimp = <rect x="116" y="200" width="28" height="14" rx="4" fill="#9A988F" />;
  switch (hook) {
    case "jhook":
      return (
        <>
          {crimp}
          <path d="M130 212 V222 a5 5 0 0 1 -10 0" fill="none" stroke="#C9C7BE" strokeWidth="3.5" strokeLinecap="round" />
        </>
      );
    case "lobster":
      return (
        <>
          {crimp}
          <ellipse cx="130" cy="221" rx="6" ry="8.5" fill="none" stroke="#C9C7BE" strokeWidth="3.5" />
        </>
      );
    case "swivel":
      return (
        <>
          {crimp}
          <circle cx="130" cy="216" r="3.5" fill="none" stroke="#C9C7BE" strokeWidth="2.5" />
          <rect x="125" y="219" width="10" height="11" rx="3" fill="#C9C7BE" />
        </>
      );
    case "reel":
      return (
        <>
          <circle cx="130" cy="205" r="14" fill="#1F1F1E" stroke="#9A988F" strokeWidth="2" />
          <circle cx="130" cy="205" r="4" fill="#9A988F" />
          <line x1="130" y1="219" x2="130" y2="230" stroke="#9A988F" strokeWidth="1.5" />
        </>
      );
    default:
      return (
        <>
          <rect x="116" y="204" width="28" height="18" rx="4" fill="#9A988F" />
          <rect x="124" y="214" width="12" height="16" rx="3" fill="#C9C7BE" />
        </>
      );
  }
}
