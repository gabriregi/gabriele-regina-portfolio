"use client";

import { AnimatePresence, motion } from "framer-motion";
import { ChevronLeft, ChevronRight, X } from "lucide-react";
import { useEffect, useRef } from "react";
import { createPortal } from "react-dom";

import { MEDIA_CATEGORIES, type ResolvedMedia } from "@/data/portfolio";
import { pad } from "@/lib/math";
import { lockScroll, unlockScroll } from "@/lib/scroll";

import { MediaFrame } from "../visuals/MediaFrame";

const EXPO = [0.16, 1, 0.3, 1] as const;
const SHOW_PATH_HINT = process.env.NODE_ENV !== "production";

interface LightboxProps {
  items: ResolvedMedia[];
  /** Currently displayed item. */
  id: string;
  /** Item the lightbox was opened from — it morphs out of / back into its tile. */
  originId: string;
  onNavigate: (id: string) => void;
  onClose: () => void;
}

/**
 * Full-screen viewer. The opening item shares a Framer Motion `layoutId` with
 * its thumbnail, so it grows out of the grid; stepping through the set
 * cross-slides. Esc / ← / → / swipe, focus is trapped and restored.
 */
export function Lightbox({ items, id, originId, onNavigate, onClose }: LightboxProps) {
  const dialog = useRef<HTMLDivElement>(null);
  const swipe = useRef<{ x: number; y: number } | null>(null);
  const index = Math.max(
    0,
    items.findIndex((item) => item.id === id),
  );
  const item = items[index];
  const category = MEDIA_CATEGORIES.find((c) => c.id === item.category);

  const step = (direction: 1 | -1) => {
    const next = items[(index + direction + items.length) % items.length];
    onNavigate(next.id);
  };

  // Scroll lock + focus management (restore focus to the opener on close).
  useEffect(() => {
    const opener = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    lockScroll();
    dialog.current?.querySelector<HTMLElement>("[data-autofocus]")?.focus();
    return () => {
      unlockScroll();
      opener?.focus({ preventScroll: true });
    };
  }, []);

  const onKeyDown = (event: React.KeyboardEvent) => {
    if (event.key === "Escape") onClose();
    else if (event.key === "ArrowRight") step(1);
    else if (event.key === "ArrowLeft") step(-1);
    else if (event.key === "Tab") {
      const focusable = Array.from(dialog.current?.querySelectorAll<HTMLElement>("button, a[href]") ?? []);
      if (focusable.length === 0) return;
      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    }
  };

  return createPortal(
    <motion.div
      ref={dialog}
      role="dialog"
      aria-modal="true"
      aria-label={`${item.title} — image viewer`}
      className="fixed inset-0 z-[90] flex flex-col"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.35 }}
      onKeyDown={onKeyDown}
      data-lenis-prevent
    >
      <button
        type="button"
        tabIndex={-1}
        aria-hidden="true"
        onClick={onClose}
        className="absolute inset-0 cursor-default bg-obsidian/[0.93] backdrop-blur-md"
      />

      <header className="telemetry relative z-10 flex items-center justify-between gap-4 px-5 py-4 text-fog md:px-8">
        <span>
          <span className="text-amber">ARCHIVE</span> {"//"} {pad(index + 1)} / {pad(items.length)}
          <span className="ml-3 hidden text-ash sm:inline">{category?.label}</span>
        </span>
        <button
          type="button"
          onClick={onClose}
          data-autofocus
          data-cursor="CLOSE"
          aria-label="Close viewer"
          className="inline-flex h-10 items-center gap-2 rounded-full border border-white/15 bg-white/[0.04] px-4 text-titanium transition-colors hover:border-amber hover:text-amber"
        >
          ESC <X size={14} aria-hidden="true" />
        </button>
      </header>

      <div
        className="relative z-10 flex min-h-0 flex-1 items-center justify-center px-4 md:px-24"
        onPointerDown={(event) => {
          swipe.current = { x: event.clientX, y: event.clientY };
        }}
        onPointerUp={(event) => {
          const start = swipe.current;
          swipe.current = null;
          if (!start || event.pointerType === "mouse") return;
          const dx = event.clientX - start.x;
          if (Math.abs(dx) > 56 && Math.abs(dx) > Math.abs(event.clientY - start.y) * 1.4) step(dx < 0 ? 1 : -1);
        }}
      >
        <AnimatePresence mode="popLayout" initial={false}>
          <motion.div
            key={item.id}
            layoutId={item.id === originId ? `media-${item.id}` : undefined}
            className="relative max-h-full overflow-hidden rounded-lg border border-white/12 bg-ink shadow-[0_40px_120px_-30px_rgba(0,0,0,0.9)]"
            style={{
              aspectRatio: String(item.aspect),
              width: `min(100%, calc((100svh - 230px) * ${item.aspect.toFixed(4)}))`,
            }}
            initial={item.id === originId ? false : { opacity: 0, scale: 0.96 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.98 }}
            transition={{ duration: 0.6, ease: EXPO }}
          >
            <MediaFrame item={item} sizes="(min-width: 768px) 80vw, 100vw" eager fit="contain" />
          </motion.div>
        </AnimatePresence>

        <button
          type="button"
          onClick={() => step(-1)}
          aria-label="Previous image"
          data-cursor="PREV"
          className="absolute left-3 top-1/2 inline-flex h-11 w-11 -translate-y-1/2 items-center justify-center rounded-full border border-white/15 bg-obsidian/70 text-titanium backdrop-blur transition-colors hover:border-amber hover:text-amber md:left-8"
        >
          <ChevronLeft size={18} aria-hidden="true" />
        </button>
        <button
          type="button"
          onClick={() => step(1)}
          aria-label="Next image"
          data-cursor="NEXT"
          className="absolute right-3 top-1/2 inline-flex h-11 w-11 -translate-y-1/2 items-center justify-center rounded-full border border-white/15 bg-obsidian/70 text-titanium backdrop-blur transition-colors hover:border-amber hover:text-amber md:right-8"
        >
          <ChevronRight size={18} aria-hidden="true" />
        </button>
      </div>

      <footer className="relative z-10 px-5 pb-6 pt-4 md:px-8" aria-live="polite">
        <p className="telemetry text-amber">{item.meta}</p>
        <p className="mt-1 font-display text-2xl font-bold uppercase leading-tight tracking-[-0.02em] text-titanium md:text-3xl">
          {item.title}
        </p>
        {item.caption ? <p className="mt-1.5 max-w-[70ch] text-sm text-fog">{item.caption}</p> : null}
        {!item.photo && (
          <p className="telemetry mt-2 normal-case text-ash">
            PROCEDURAL PLACEHOLDER
            {SHOW_PATH_HINT ? ` — drop a photo at public${item.src} to replace it` : null}
          </p>
        )}
      </footer>
    </motion.div>,
    document.body,
  );
}
