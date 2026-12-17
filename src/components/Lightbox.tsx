"use client";

import { ChevronLeft, ChevronRight, X } from "lucide-react";
import Image from "next/image";
import { useEffect, useRef } from "react";

import type { Photo } from "@/lib/content.server";

const dateFormat = new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" });

interface LightboxProps {
  photos: Photo[];
  index: number;
  onIndex: (index: number) => void;
  onClose: () => void;
}

/**
 * Native <dialog> lightbox: the browser handles focus trapping, inert background
 * and Esc; we add ← / → navigation and restore focus on close.
 */
export function Lightbox({ photos, index, onIndex, onClose }: LightboxProps) {
  const dialog = useRef<HTMLDialogElement>(null);
  const photo = photos[index];

  useEffect(() => {
    const node = dialog.current;
    if (!node) return;
    const opener = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    node.showModal();
    document.documentElement.style.overflow = "hidden";
    return () => {
      document.documentElement.style.overflow = "";
      if (node.open) node.close();
      opener?.focus({ preventScroll: true });
    };
  }, []);

  const step = (direction: 1 | -1) => onIndex((index + direction + photos.length) % photos.length);

  const onKeyDown = (event: React.KeyboardEvent) => {
    if (event.key === "ArrowRight") step(1);
    else if (event.key === "ArrowLeft") step(-1);
  };

  return (
    <dialog
      ref={dialog}
      aria-label={`${photo.caption} — photo viewer`}
      onClose={onClose}
      onCancel={(event) => {
        event.preventDefault();
        onClose();
      }}
      onKeyDown={onKeyDown}
      className="m-0 h-dvh max-h-none w-dvw max-w-none bg-transparent p-0 text-titanium backdrop:bg-obsidian/95"
    >
      <div className="flex h-full flex-col">
        <div className="flex items-center justify-between px-5 py-4 md:px-8">
          <p className="telemetry text-fog">
            {String(index + 1).padStart(2, "0")} / {String(photos.length).padStart(2, "0")}
          </p>
          <button
            type="button"
            onClick={onClose}
            autoFocus
            aria-label="Close"
            className="inline-flex h-9 items-center gap-2 rounded-full border border-titanium/10 px-3 text-sm transition-colors hover:border-amber"
          >
            Esc <X size={14} aria-hidden="true" />
          </button>
        </div>

        <div className="relative flex min-h-0 flex-1 items-center justify-center px-14 md:px-24">
          {photo.image ? (
            <Image
              key={photo.id}
              src={photo.image.src}
              alt={photo.caption}
              width={photo.image.width}
              height={photo.image.height}
              sizes="100vw"
              quality={90}
              className="h-auto max-h-full w-auto max-w-full object-contain"
            />
          ) : (
            <p className="telemetry text-fog">{photo.hint}</p>
          )}
          <button
            type="button"
            onClick={() => step(-1)}
            aria-label="Previous photo"
            className="absolute left-3 inline-flex h-10 w-10 items-center justify-center rounded-full border border-titanium/10 bg-obsidian/80 backdrop-blur transition-colors hover:border-amber md:left-8"
          >
            <ChevronLeft size={18} aria-hidden="true" />
          </button>
          <button
            type="button"
            onClick={() => step(1)}
            aria-label="Next photo"
            className="absolute right-3 inline-flex h-10 w-10 items-center justify-center rounded-full border border-titanium/10 bg-obsidian/80 backdrop-blur transition-colors hover:border-amber md:right-8"
          >
            <ChevronRight size={18} aria-hidden="true" />
          </button>
        </div>

        <div className="flex flex-wrap items-end justify-between gap-4 px-5 py-5 md:px-8" aria-live="polite">
          <div>
            <p className="font-display text-2xl font-bold uppercase leading-tight tracking-[-0.02em] text-titanium md:text-3xl">{photo.caption}</p>
            <p className="text-sm text-fog">
              {[photo.location, photo.date ? dateFormat.format(new Date(photo.date)) : null].filter(Boolean).join(" · ")}
            </p>
            {photo.description ? (
              <p className="mt-3 max-w-[70ch] whitespace-pre-line text-[15px] leading-relaxed text-fog">{photo.description}</p>
            ) : null}
            {photo.credit ? <p className="telemetry mt-2 text-ash">{photo.credit}</p> : null}
          </div>
          <span className="telemetry rounded-full border border-amber/60 px-2.5 py-1 text-amber">{photo.category}</span>
        </div>
      </div>
    </dialog>
  );
}
