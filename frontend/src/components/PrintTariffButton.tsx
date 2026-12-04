"use client";

import React from "react";
import { Printer } from "lucide-react";

export default function PrintTariffButton() {
  return (
    <button
      type="button"
      onClick={() => window.print()}
      className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-brand hover:bg-brand-hover text-on-brand text-sm font-bold shadow-md hover:shadow-lg transition-all"
      title="Print or Save official PDF tariff for procurement approvals"
    >
      <Printer className="w-4 h-4 text-fg" />
      <span>Print / Save PDF Tariff</span>
    </button>
  );
}
