// Draws the ID card maker's design onto a canvas as a one-page proof sheet (front, back and every
// chosen option), so the owner sees exactly what the customer built. Runs only in the browser; the
// customer's photo and logo are drawn from their local object URLs and never uploaded separately.

export type ProofTemplate = "band" | "header" | "side" | "wave" | "clean" | "dark";

export interface ProofInput {
  name: string;
  role: string;
  org: string;
  blood: string;
  orientation: "vertical" | "horizontal";
  templateId: ProofTemplate;
  strap: string;
  strapInk: string;
  photoUrl: string | null;
  logoUrl: string | null;
  cardNo: string;
  cells: boolean[];
  /** Small print on the back, e.g. "CR-80 PVC · 85.6 × 54 mm". */
  backLine: string;
  printBack: boolean;
  /** False when the order has no cards: the card is then labelled as a reference sample. */
  cardsOrdered: boolean;
  /** Text printed on the lanyard ("" for a plain strap), or null when no lanyards are ordered. */
  strapText: string | null;
  specs: [label: string, value: string][];
}

type Ctx = CanvasRenderingContext2D;

const SHEET_W = 1800;
const CARD_SCALE = 2;
const BRAND = "#FFD31A";
const SHEET_BG = "#F4F3EE";
const TEXT = "#0A0A09";
const MUTED = "#55534C";

function loadImage(src: string | null): Promise<HTMLImageElement | null> {
  if (!src) return Promise.resolve(null);
  return new Promise((resolve) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => resolve(null);
    img.src = src;
  });
}

/** Draws img to cover the box, cropping the overflow like CSS object-fit: cover. */
function drawCover(ctx: Ctx, img: HTMLImageElement, x: number, y: number, w: number, h: number) {
  const scale = Math.max(w / img.naturalWidth, h / img.naturalHeight);
  const sw = w / scale;
  const sh = h / scale;
  ctx.drawImage(img, (img.naturalWidth - sw) / 2, (img.naturalHeight - sh) / 2, sw, sh, x, y, w, h);
}

function drawContain(ctx: Ctx, img: HTMLImageElement, x: number, y: number, w: number, h: number) {
  const scale = Math.min(w / img.naturalWidth, h / img.naturalHeight);
  const dw = img.naturalWidth * scale;
  const dh = img.naturalHeight * scale;
  ctx.drawImage(img, x + (w - dw) / 2, y + (h - dh) / 2, dw, dh);
}

/** Shortens text with an ellipsis until it fits maxWidth. */
function fit(ctx: Ctx, text: string, maxWidth: number): string {
  if (ctx.measureText(text).width <= maxWidth) return text;
  let t = text;
  while (t.length > 1 && ctx.measureText(`${t}…`).width > maxWidth) t = t.slice(0, -1);
  return `${t}…`;
}

/** Splits text into lines no wider than maxWidth, breaking long words if needed. */
function wrap(ctx: Ctx, text: string, maxWidth: number): string[] {
  const lines: string[] = [];
  let line = "";
  for (const word of text.split(/\s+/).filter(Boolean)) {
    const next = line ? `${line} ${word}` : word;
    if (ctx.measureText(next).width <= maxWidth) {
      line = next;
      continue;
    }
    if (line) lines.push(line);
    line = word;
    while (ctx.measureText(line).width > maxWidth && line.length > 1) {
      let cut = line.length - 1;
      while (cut > 1 && ctx.measureText(line.slice(0, cut)).width > maxWidth) cut--;
      lines.push(line.slice(0, cut));
      line = line.slice(cut);
    }
  }
  if (line) lines.push(line);
  return lines.length ? lines : [""];
}

function setLetterSpacing(ctx: Ctx, px: number) {
  // Supported in current Chromium, Safari and Firefox; older browsers simply skip it.
  if ("letterSpacing" in ctx) (ctx as Ctx & { letterSpacing: string }).letterSpacing = `${px}px`;
}

function userIcon(ctx: Ctx, x: number, y: number, size: number, color: string) {
  ctx.save();
  ctx.strokeStyle = color;
  ctx.lineWidth = size * 0.08;
  ctx.lineCap = "round";
  ctx.beginPath();
  ctx.arc(x + size / 2, y + size * 0.36, size * 0.16, 0, Math.PI * 2);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(x + size * 0.22, y + size * 0.82);
  ctx.quadraticCurveTo(x + size * 0.22, y + size * 0.58, x + size / 2, y + size * 0.58);
  ctx.quadraticCurveTo(x + size * 0.78, y + size * 0.58, x + size * 0.78, y + size * 0.82);
  ctx.stroke();
  ctx.restore();
}

interface Fonts {
  body: string;
  heading: string;
  mono: string;
}

interface Images {
  photo: HTMLImageElement | null;
  logo: HTMLImageElement | null;
}

/** Card size in the maker's CSS pixels (CR-80 is 85.6 × 54 mm). */
function cardSize(p: ProofInput): [number, number] {
  return p.orientation === "horizontal" ? [340, 340 * (54 / 85.6)] : [230, 230 * (85.6 / 54)];
}

function drawFront(ctx: Ctx, p: ProofInput, f: Fonts, img: Images, W: number, H: number) {
  const horizontal = p.orientation === "horizontal";
  const dark = p.templateId === "dark";
  const ink = dark
    ? { bg: "#141413", text: "#F5F3EA", sub: "#BDBAAE", tile: "#222220" }
    : { bg: "#FFFFFF", text: "#0A0A09", sub: "#55534C", tile: "#ECEBE6" };
  ctx.fillStyle = ink.bg;
  ctx.fillRect(0, 0, W, H);

  let left = 0;
  if (p.templateId === "side") {
    ctx.fillStyle = p.strap;
    ctx.fillRect(0, 0, 12, H);
    left = 12;
  }
  const cw = W - left;
  const cx = left + cw / 2;
  let y = 0;
  if (!horizontal) {
    ctx.fillStyle = "rgba(0,0,0,0.15)";
    ctx.beginPath();
    ctx.roundRect(cx - 24, 12, 48, 10, 5);
    ctx.fill();
    y = 22;
  }

  const orgMark = (x: number, top: number, color: string, center: boolean) => {
    ctx.font = `800 13px ${f.body}`;
    const logoW = img.logo ? 32 : 0;
    const text = fit(ctx, p.org, cw - 32 - logoW);
    const total = logoW + ctx.measureText(text).width;
    const start = center ? cx - total / 2 : x;
    if (img.logo) {
      ctx.fillStyle = "rgba(255,255,255,0.9)";
      ctx.beginPath();
      ctx.roundRect(start, top - 2, 24, 24, 4);
      ctx.fill();
      drawContain(ctx, img.logo, start + 2, top, 20, 20);
    }
    ctx.fillStyle = color;
    ctx.textBaseline = "middle";
    ctx.textAlign = "left";
    ctx.fillText(text, start + logoW, top + 10);
  };

  switch (p.templateId) {
    case "band":
      y += 12;
      ctx.fillStyle = p.strap;
      ctx.fillRect(left, y, cw, 40);
      orgMark(left + 16, y + 10, p.strapInk, false);
      y += 40;
      break;
    case "header": {
      const h = horizontal ? 48 : 96;
      ctx.fillStyle = p.strap;
      ctx.fillRect(left, y, cw, h);
      orgMark(left + 16, y + 12, p.strapInk, true);
      y += h;
      break;
    }
    case "wave": {
      const h = horizontal ? 48 : 64;
      const sx = cw / 230;
      const sy = h / 60;
      ctx.fillStyle = p.strap;
      ctx.beginPath();
      ctx.moveTo(left, y);
      ctx.lineTo(left + 230 * sx, y);
      ctx.lineTo(left + 230 * sx, y + 40 * sy);
      ctx.bezierCurveTo(left + 170 * sx, y + 62 * sy, left + 90 * sx, y + 20 * sy, left, y + 48 * sy);
      ctx.closePath();
      ctx.fill();
      orgMark(left + 16, y + 10, p.strapInk, false);
      y += h;
      break;
    }
    default:
      y += 12;
      orgMark(left + 16, y, ink.text, false);
      y += 20;
  }

  const photo = (x: number, top: number, w: number, h: number, radius: number) => {
    ctx.save();
    ctx.beginPath();
    ctx.roundRect(x, top, w, h, radius);
    ctx.clip();
    ctx.fillStyle = ink.tile;
    ctx.fillRect(x, top, w, h);
    if (img.photo) drawCover(ctx, img.photo, x, top, w, h);
    else userIcon(ctx, x + w / 4, top + h / 4, w / 2, ink.sub);
    ctx.restore();
  };

  const footerTop = H - (p.templateId === "clean" || dark ? 8 : 0) - 12 - 24;

  const details = (x: number, top: number, maxW: number, align: "center" | "left") => {
    ctx.textAlign = align;
    ctx.textBaseline = "top";
    ctx.fillStyle = ink.text;
    ctx.font = `800 20px ${f.heading}`;
    let ty = top;
    for (const line of wrap(ctx, p.name, maxW).slice(0, 2)) {
      ctx.fillText(line, x, ty);
      ty += 22;
    }
    ty += 4;
    ctx.font = `600 11px ${f.body}`;
    setLetterSpacing(ctx, 1.5);
    ctx.fillStyle = ink.sub;
    ctx.fillText(fit(ctx, p.role.toUpperCase(), maxW), x, ty);
    setLetterSpacing(ctx, 0);
    ty += 16;
    if (p.blood) {
      ctx.font = `700 10px ${f.body}`;
      const label = `Blood ${p.blood}`;
      const bw = ctx.measureText(label).width + 12;
      const bx = align === "center" ? x - bw / 2 : x;
      ty += 6;
      ctx.fillStyle = "#D7263D";
      ctx.beginPath();
      ctx.roundRect(bx, ty, bw, 16, 3);
      ctx.fill();
      ctx.fillStyle = "#FFFFFF";
      ctx.textAlign = "left";
      ctx.textBaseline = "middle";
      ctx.fillText(label, bx + 6, ty + 8);
    }
  };

  if (horizontal) {
    const rowTop = y + Math.max(8, (footerTop - y - 96) / 2);
    photo(left + 16, rowTop, 80, 96, 8);
    details(left + 112, rowTop + 14, cw - 128, "left");
  } else if (p.templateId === "header") {
    const top = y - 40;
    ctx.fillStyle = "#FFFFFF";
    ctx.beginPath();
    ctx.arc(cx, top + 48, 52, 0, Math.PI * 2);
    ctx.fill();
    photo(cx - 48, top, 96, 96, 48);
    details(cx, top + 96 + 16, cw - 32, "center");
  } else {
    photo(cx - 48, y + 20, 96, 96, 12);
    details(cx, y + 20 + 96 + 16, cw - 32, "center");
  }

  ctx.font = `400 11px ${f.mono}`;
  ctx.fillStyle = ink.sub;
  ctx.textAlign = "left";
  ctx.textBaseline = "bottom";
  ctx.fillText(`ID ${p.cardNo}`, left + 16, footerTop + 22);
  ctx.fillStyle = ink.text;
  const bx = W - 16 - 80;
  for (let i = 0; i < 80; i += 8) {
    ctx.fillRect(bx + i, footerTop, 2, 24);
    ctx.fillRect(bx + i + 4, footerTop, 1, 24);
  }
  if (p.templateId === "clean" || dark) {
    ctx.fillStyle = p.strap;
    ctx.fillRect(left, H - 8, cw, 8);
  }
}

function drawBack(ctx: Ctx, p: ProofInput, f: Fonts, W: number, H: number) {
  const dark = p.templateId === "dark";
  const bg = dark ? "#141413" : "#FFFFFF";
  const text = dark ? "#F5F3EA" : "#0A0A09";
  const sub = dark ? "#BDBAAE" : "#55534C";
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, W, H);
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  if (!p.printBack) {
    ctx.font = `600 12px ${f.body}`;
    ctx.fillStyle = sub;
    ctx.fillText("Back left blank", W / 2, H / 2);
    return;
  }
  const q = p.orientation === "horizontal" ? 80 : 112;
  ctx.font = `600 12px ${f.body}`;
  const orgLines = wrap(ctx, p.org, W - 40).slice(0, 2);
  const blockH = q + 12 + 16 + orgLines.length * 16 + 10 + 12;
  let y = (H - blockH) / 2;
  const qx = (W - q) / 2;
  ctx.fillStyle = "#FFFFFF";
  ctx.beginPath();
  ctx.roundRect(qx, y, q, q, 6);
  ctx.fill();
  const cell = (q - 12 - 16) / 9;
  ctx.fillStyle = "#000000";
  p.cells.forEach((on, i) => {
    if (on) ctx.fillRect(qx + 6 + (i % 9) * (cell + 2), y + 6 + Math.floor(i / 9) * (cell + 2), cell, cell);
  });
  y += q + 12 + 8;
  ctx.fillStyle = sub;
  ctx.fillText("If found, please return to", W / 2, y);
  y += 16;
  ctx.font = `800 12px ${f.body}`;
  ctx.fillStyle = text;
  for (const line of orgLines) {
    ctx.fillText(line, W / 2, y);
    y += 16;
  }
  y += 4;
  ctx.font = `400 10px ${f.mono}`;
  ctx.fillStyle = sub;
  ctx.fillText(p.backLine, W / 2, y);
  ctx.fillStyle = p.strap;
  ctx.fillRect(0, H - 8, W, 8);
}

function drawCard(ctx: Ctx, side: "front" | "back", p: ProofInput, f: Fonts, img: Images, x: number, y: number) {
  const [W, H] = cardSize(p);
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(CARD_SCALE, CARD_SCALE);
  ctx.save();
  ctx.shadowColor = "rgba(0,0,0,0.22)";
  ctx.shadowBlur = 24;
  ctx.shadowOffsetY = 10;
  ctx.fillStyle = "#FFFFFF";
  ctx.beginPath();
  ctx.roundRect(0, 0, W, H, 16);
  ctx.fill();
  ctx.restore();
  ctx.beginPath();
  ctx.roundRect(0, 0, W, H, 16);
  ctx.clip();
  if (side === "front") drawFront(ctx, p, f, img, W, H);
  else drawBack(ctx, p, f, W, H);
  ctx.restore();
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(CARD_SCALE, CARD_SCALE);
  ctx.strokeStyle = "rgba(0,0,0,0.12)";
  ctx.lineWidth = 0.75;
  ctx.beginPath();
  ctx.roundRect(0, 0, W, H, 16);
  ctx.stroke();
  ctx.restore();
}

function fontsFromPage(): Fonts {
  const body = getComputedStyle(document.body).fontFamily || "system-ui, sans-serif";
  const headingEl = document.querySelector(".font-heading");
  const heading = headingEl ? getComputedStyle(headingEl).fontFamily : body;
  return { body, heading, mono: "ui-monospace, SFMono-Regular, Menlo, monospace" };
}

/** Renders the proof sheet and resolves to a JPEG blob. */
export async function renderProof(p: ProofInput): Promise<Blob> {
  await document.fonts?.ready;
  const fonts = fontsFromPage();
  const [photo, logo] = await Promise.all([loadImage(p.photoUrl), loadImage(p.logoUrl)]);
  const images = { photo, logo };

  const canvas = document.createElement("canvas");
  canvas.width = SHEET_W;
  canvas.height = 1800;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Canvas is not available");

  ctx.fillStyle = SHEET_BG;
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  // Header band.
  ctx.fillStyle = TEXT;
  ctx.fillRect(0, 0, SHEET_W, 110);
  ctx.textBaseline = "middle";
  ctx.textAlign = "left";
  ctx.fillStyle = BRAND;
  ctx.font = `800 34px ${fonts.heading}`;
  ctx.fillText("The Print Planet", 80, 55);
  ctx.textAlign = "right";
  ctx.fillStyle = "#FFFFFF";
  ctx.font = `600 22px ${fonts.body}`;
  ctx.fillText(`ID card design from the website · ${new Date().toLocaleDateString("en-IN")}`, SHEET_W - 80, 55);

  const [cw, ch] = cardSize(p).map((n) => n * CARD_SCALE);
  const label = (text: string, x: number, y: number) => {
    ctx.textAlign = "left";
    ctx.textBaseline = "alphabetic";
    ctx.fillStyle = MUTED;
    ctx.font = `700 18px ${fonts.body}`;
    setLetterSpacing(ctx, 3);
    ctx.fillText(text, x, y);
    setLetterSpacing(ctx, 0);
  };

  let panelX: number;
  let cardsBottom: number;
  const front = p.cardsOrdered ? "FRONT" : "CARD FRONT (REFERENCE, NOT ORDERED)";
  const back = p.cardsOrdered ? "BACK" : "CARD BACK";
  if (p.orientation === "horizontal") {
    label(front, 80, 165);
    drawCard(ctx, "front", p, fonts, images, 80, 185);
    label(back, 80, 185 + ch + 70);
    drawCard(ctx, "back", p, fonts, images, 80, 185 + ch + 90);
    cardsBottom = 185 + ch * 2 + 90;
    panelX = 80 + cw + 90;
  } else {
    label(front, 80, 165);
    drawCard(ctx, "front", p, fonts, images, 80, 185);
    label(back, 80 + cw + 60, 165);
    drawCard(ctx, "back", p, fonts, images, 80 + cw + 60, 185);
    cardsBottom = 185 + ch;
    panelX = 80 + cw * 2 + 60 + 90;
  }

  // Order details.
  const panelW = SHEET_W - 80 - panelX;
  let y = 165;
  ctx.textAlign = "left";
  ctx.textBaseline = "alphabetic";
  ctx.fillStyle = TEXT;
  ctx.font = `800 30px ${fonts.heading}`;
  ctx.fillText("Order details", panelX, y);
  y += 30;
  for (const [key, value] of p.specs) {
    ctx.fillStyle = "rgba(0,0,0,0.1)";
    ctx.fillRect(panelX, y, panelW, 1);
    y += 34;
    ctx.fillStyle = MUTED;
    ctx.font = `700 15px ${fonts.body}`;
    setLetterSpacing(ctx, 1.5);
    ctx.fillText(key.toUpperCase(), panelX, y);
    setLetterSpacing(ctx, 0);
    y += 30;
    ctx.fillStyle = TEXT;
    ctx.font = `600 22px ${fonts.body}`;
    for (const line of wrap(ctx, value, panelW)) {
      ctx.fillText(line, panelX, y);
      y += 30;
    }
    y -= 4;
  }
  // Lanyard swatch: the strap colour with its print, only when lanyards are ordered.
  if (p.strapText !== null) {
    y += 24;
    ctx.fillStyle = p.strap;
    ctx.beginPath();
    ctx.roundRect(panelX, y, panelW, 44, 8);
    ctx.fill();
    if (p.strapText) {
      const t = p.strapText.toUpperCase();
      ctx.fillStyle = p.strapInk;
      ctx.font = `800 16px ${fonts.body}`;
      setLetterSpacing(ctx, 2);
      ctx.textBaseline = "middle";
      ctx.fillText(fit(ctx, `${t}  •  ${t}  •  ${t}`, panelW - 32), panelX + 16, y + 22);
      setLetterSpacing(ctx, 0);
    }
    y += 44;
  }

  const bottom = Math.max(cardsBottom, y) + 60;
  ctx.textBaseline = "alphabetic";
  ctx.textAlign = "left";
  ctx.fillStyle = MUTED;
  ctx.font = `500 17px ${fonts.body}`;
  ctx.fillText("Customer mock-up for reference. A print-ready proof is sent for approval before printing.", 80, bottom);

  const out = document.createElement("canvas");
  out.width = SHEET_W;
  out.height = bottom + 50;
  const octx = out.getContext("2d");
  if (!octx) throw new Error("Canvas is not available");
  octx.drawImage(canvas, 0, 0);
  return new Promise((resolve, reject) =>
    out.toBlob((b) => (b ? resolve(b) : reject(new Error("Could not create the proof image"))), "image/jpeg", 0.92),
  );
}
