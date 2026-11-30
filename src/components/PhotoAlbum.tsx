"use client";

import Image from "next/image";
import { useState } from "react";

import { cn } from "@/lib/math";
import type { Photo, PhotoCategory } from "@/lib/content.server";

import { ImageSlot } from "./ImageSlot";
import { Lightbox } from "./Lightbox";

type Filter = "all" | PhotoCategory;

const FILTERS: ReadonlyArray<{ id: Filter; label: string }> = [
  { id: "all", label: "All" },
  { id: "moments", label: "Moments" },
  { id: "places", label: "Places" },
  { id: "people", label: "People" },
  { id: "situations", label: "Situations" },
];

export function PhotoAlbum({ photos }: { photos: Photo[] }) {
  const [filter, setFilter] = useState<Filter>("all");
  const [open, setOpen] = useState<number | null>(null);

  const visible = filter === "all" ? photos : photos.filter((photo) => photo.category === filter);
  const count = (id: Filter) => (id === "all" ? photos.length : photos.filter((photo) => photo.category === id).length);

  return (
    <div>
      <div className="-mx-5 overflow-x-auto px-5 md:mx-0 md:px-0" role="group" aria-label="Filter photos by category">
        <div className="flex w-max gap-1 border-b border-titanium/10 md:w-full">
          {FILTERS.map((option) => (
            <button
              key={option.id}
              type="button"
              onClick={() => {
                setFilter(option.id);
                setOpen(null);
              }}
              aria-pressed={filter === option.id}
              data-cursor="FILTER"
              className={cn(
                "telemetry -mb-px border-b-2 px-3 py-3 transition-colors",
                filter === option.id ? "border-amber text-titanium" : "border-transparent text-ash hover:text-titanium",
              )}
            >
              {option.label.toUpperCase()} <span className={filter === option.id ? "text-amber" : "text-steel"}>{String(count(option.id)).padStart(2, "0")}</span>
            </button>
          ))}
        </div>
      </div>

      {visible.length === 0 ? (
        <div className="mt-10">
          <p className="max-w-xl text-fog">
            {photos.length === 0
              ? "No photos yet. Add them in the content dashboard (/keystatic → Photo album), or drop image files into public/images/gallery."
              : "No photos in this category yet."}
          </p>
          {photos.length === 0 ? (
            <div className="mt-8 grid grid-cols-2 gap-3 md:grid-cols-3">
              {Array.from({ length: 6 }, (_, index) => (
                <ImageSlot
                  key={index}
                  image={null}
                  hint={`images/gallery/photo-${String(index + 1).padStart(2, "0")}.jpg`}
                  alt="Photo"
                  aspect={index % 3 === 1 ? "3 / 4" : "4 / 3"}
                  sizes="33vw"
                />
              ))}
            </div>
          ) : null}
        </div>
      ) : (
        <ul className="mt-8 columns-2 gap-3 md:columns-3">
          {visible.map((photo, index) => (
            <li key={photo.id} className="mb-3 break-inside-avoid">
              <button
                type="button"
                onClick={() => setOpen(index)}
                aria-label={`Open “${photo.caption}”`}
                data-cursor="VIEW"
                className="group block w-full text-left"
              >
                {photo.image ? (
                  <span className="block overflow-hidden rounded-lg border border-titanium/10 bg-ink">
                    <Image
                      src={photo.image.src}
                      alt={photo.caption}
                      width={photo.image.width}
                      height={photo.image.height}
                      sizes="(min-width: 768px) 30vw, 48vw"
                      className="h-auto w-full transition-transform duration-700 ease-expo group-hover:scale-[1.02]"
                    />
                  </span>
                ) : (
                  <ImageSlot image={null} hint={photo.hint} alt={photo.caption} aspect="4 / 5" sizes="30vw" />
                )}
                <span className="mt-2 block truncate text-sm text-fog transition-colors group-hover:text-amber">{photo.caption}</span>
              </button>
            </li>
          ))}
        </ul>
      )}

      {open !== null && visible[open] ? (
        <Lightbox photos={visible} index={open} onIndex={setOpen} onClose={() => setOpen(null)} />
      ) : null}
    </div>
  );
}
