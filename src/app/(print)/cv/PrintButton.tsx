"use client";

import { Printer } from "lucide-react";

export function PrintButton() {
  return (
    <button
      type="button"
      onClick={() => window.print()}
      className="inline-flex h-10 items-center gap-2 rounded-full bg-zinc-900 px-5 font-mono text-[11px] uppercase tracking-[0.14em] text-titanium transition-colors hover:bg-amber hover:text-zinc-900 print:hidden"
    >
      <Printer size={14} aria-hidden="true" /> Print / save as PDF
    </button>
  );
}
