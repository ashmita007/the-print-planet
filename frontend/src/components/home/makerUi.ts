// Shared control styles for the live product designers on the home page.

export const MAKER_INPUT =
  "mt-1.5 w-full h-11 rounded-md bg-raise border border-line px-3 text-sm text-fg placeholder:text-fg-3 focus:border-brand shadow-[inset_0_1px_0_rgba(255,255,255,0.04)]";

export const MAKER_CHIP_BASE =
  "min-h-11 px-4 rounded-md text-sm font-semibold border transition-[background-color,border-color,transform] active:scale-[0.97]";

/** Option chip: filled when selected, outlined with a top highlight otherwise. */
export function makerChip(on: boolean): string {
  return `${MAKER_CHIP_BASE} ${on ? "bg-fg text-canvas border-fg" : "border-line-2 text-fg hover:border-fg shadow-[inset_0_1px_0_rgba(255,255,255,0.06)]"}`;
}

/** Round colour swatch button. */
export function makerSwatch(on: boolean): string {
  return `w-11 h-11 rounded-full border-2 transition-transform active:scale-[0.92] shadow-[inset_0_1px_0_rgba(255,255,255,0.35)] ${
    on ? "border-fg scale-110" : "border-line-2 hover:scale-105"
  }`;
}

export const MAKER_PRIMARY =
  "inline-flex items-center gap-2 min-h-12 px-6 rounded-md bg-brand hover:bg-brand-hover text-on-brand font-bold text-sm active:scale-[0.97]";
export const MAKER_SECONDARY =
  "inline-flex items-center gap-2 min-h-12 px-5 rounded-md border border-line-2 text-fg hover:border-fg text-sm font-semibold active:scale-[0.97]";
export const MAKER_STAGE =
  "lg:col-span-7 lg:sticky lg:top-24 relative rounded-2xl bg-raise border border-line overflow-hidden shadow-[inset_0_1px_0_rgba(255,255,255,0.06)]";

/** Quote form link with the design written into the notes field. */
export function quoteLink(parts: (string | false | null | undefined)[]): string {
  return `/quote?product=${encodeURIComponent(parts.filter(Boolean).join(". "))}`;
}

/** sessionStorage key for the design proof image the quote form attaches. */
export const DESIGN_PROOF_KEY = "pp-design-proof";
