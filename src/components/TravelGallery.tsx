"use client";

import { ArrowRight, Crosshair, Globe2, Maximize2, Navigation } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import dynamic from "next/dynamic";
import { useEffect, useRef, useState } from "react";

import {
  ARCHIVE,
  BASE_LOCATION,
  TRAVEL_ROUTES,
  TRAVEL_STOPS,
} from "@/data/portfolio";
import { bearingDeg, formatLat, formatLon, haversineKm } from "@/lib/geo";
import type { Highlight, Photo } from "@/lib/content.server";
import { EASE, gsap, MQ, useGSAP } from "@/lib/gsap";
import { cn, pad } from "@/lib/math";
import { useMediaQuery } from "@/lib/store";
import { useWebGLSupport } from "@/lib/webgl";

import { ImageSlot } from "./ImageSlot";
import { Lightbox } from "./Lightbox";
import { RouteFallback } from "./travel/RouteFallback";
import { BentoCard, GlowGroup } from "./ui/Bento";
import { SectionHeading } from "./ui/SectionHeading";

const TravelGlobe = dynamic(() => import("./travel/TravelGlobe"), { ssr: false });


/* ── Derived route telemetry (computed, not hard-coded) ──────────────────── */
const STOP_BY_ID = new Map(TRAVEL_STOPS.map((stop) => [stop.id, stop]));
const TRAJECTORY_KM = TRAVEL_ROUTES.filter((route) => route.kind === "trajectory").reduce((sum, route) => {
  const from = STOP_BY_ID.get(route.from);
  const to = STOP_BY_ID.get(route.to);
  return from && to ? sum + haversineKm(from, to) : sum;
}, 0);
const COUNTRY_COUNT = new Set(TRAVEL_STOPS.map((stop) => stop.country)).size;
const km = (value: number): string => Math.round(value).toLocaleString("en-US");


/**
 * SEC // 06 — interactive travel trajectory (WebGL globe + flight log), travel
 * photo cards and a preview of the photo album (full album at /photography).
 * `travel` and `photos` come from the CMS (/keystatic).
 */
const ALBUM_PREVIEW = 8;

/** Travel highlights with a real photo, shaped for the shared lightbox. */
const travelFrames = (travel: Highlight[]): Photo[] =>
  travel
    .filter((item) => item.image.image)
    .map((item) => ({
      id: item.slug,
      caption: item.title,
      location: item.subtitle,
      date: null,
      category: "places" as const,
      image: item.image.image,
      hint: item.image.hint,
    }));

export default function TravelGallery({ travel, photos }: { travel: Highlight[]; photos: Photo[] }) {
  const root = useRef<HTMLElement>(null);
  const globeCard = useRef<HTMLDivElement>(null);

  const webgl = useWebGLSupport();
  const reducedMotion = useMediaQuery(MQ.reduced);

  const [globeActive, setGlobeActive] = useState(false);
  const [zoom, setZoom] = useState<"focus" | "orbit">("focus");
  const [selectedStop, setSelectedStop] = useState<string | null>(null);
  const [hoveredStop, setHoveredStop] = useState<string | null>(null);

  /** Open lightbox: which list and which index. */
  const [viewer, setViewer] = useState<{ list: Photo[]; index: number } | null>(null);

  const frames = travelFrames(travel);
  const preview = photos.slice(0, ALBUM_PREVIEW);
  const stop = selectedStop ? (STOP_BY_ID.get(selectedStop) ?? null) : null;
  const stopFrameIndex = stop?.travelSlug ? frames.findIndex((frame) => frame.id === stop.travelSlug) : -1;

  // Run the globe only while its card is on screen (and the tab is visible).
  useEffect(() => {
    const node = globeCard.current;
    if (!node) return;
    let intersecting = false;
    const sync = () => setGlobeActive(intersecting && document.visibilityState === "visible");
    const observer = new IntersectionObserver(
      ([entry]) => {
        intersecting = entry.isIntersecting;
        sync();
      },
      { rootMargin: "100px" },
    );
    observer.observe(node);
    document.addEventListener("visibilitychange", sync);
    return () => {
      observer.disconnect();
      document.removeEventListener("visibilitychange", sync);
    };
  }, []);

  useGSAP(
    () => {
      const mm = gsap.matchMedia();
      mm.add(MQ.motion, () => {
        gsap.from(".coord-card", {
          opacity: 0,
          y: 56,
          duration: 1,
          ease: EASE.out,
          stagger: 0.1,
          scrollTrigger: { trigger: ".coord-grid", start: "top 80%", once: true },
        });
        gsap.from(".archive-head > *", {
          opacity: 0,
          y: 30,
          duration: 0.9,
          ease: EASE.out,
          stagger: 0.08,
          scrollTrigger: { trigger: ".archive-head", start: "top 85%", once: true },
        });
        gsap.from(".archive-item", {
          opacity: 0,
          y: 70,
          duration: 0.95,
          ease: EASE.out,
          stagger: { each: 0.045, from: "start" },
          scrollTrigger: { trigger: ".archive-item", start: "top 88%", once: true },
          clearProps: "transform,opacity",
        });
      });
    },
    { scope: root },
  );

  const openTravel = (slug: string) => {
    const index = frames.findIndex((frame) => frame.id === slug);
    if (index >= 0) setViewer({ list: frames, index });
  };

  return (
    <section id="archive" ref={root} className="relative px-5 py-32 md:px-10 lg:py-44" aria-labelledby="archive-title">
      <div className="mx-auto max-w-[1480px]">
        <SectionHeading id="archive-title" section="archive" lines={ARCHIVE.headline} outlineLine={1} intro={ARCHIVE.intro} />

        {/* ══ Coordinates: globe + flight log ══════════════════════════ */}
        <GlowGroup className="coord-grid mt-14 grid gap-3 lg:mt-20 lg:grid-cols-[1.28fr_1fr]">
          <BentoCard className="coord-card" innerClassName="relative h-full overflow-hidden">
            <div ref={globeCard} className="relative aspect-[4/5] w-full sm:aspect-[5/4] lg:aspect-auto lg:h-full lg:min-h-[640px]">
              <div className="absolute inset-0 bg-[radial-gradient(60%_60%_at_50%_45%,rgb(var(--c-amber)/0.08),transparent_70%)]" aria-hidden="true" />
              {webgl === false ? (
                <div className="absolute inset-0 p-6">
                  <RouteFallback stops={TRAVEL_STOPS} routes={TRAVEL_ROUTES} selectedId={selectedStop} />
                </div>
              ) : (
                <TravelGlobe
                  stops={TRAVEL_STOPS}
                  routes={TRAVEL_ROUTES}
                  focus={ARCHIVE.focus}
                  zoom={zoom}
                  selectedId={selectedStop}
                  hoveredId={hoveredStop}
                  active={globeActive}
                  reducedMotion={reducedMotion}
                  onHover={setHoveredStop}
                  onSelect={setSelectedStop}
                />
              )}

              {/* HUD */}
              <div className="telemetry pointer-events-none absolute inset-x-4 top-4 flex items-start justify-between gap-4 text-ash md:inset-x-5 md:top-5">
                <span>
                  <span className="text-amber">TRAJECTORY</span> {"//"} {zoom === "focus" ? "EUROPE FOCUS" : "ORBIT VIEW"}
                  <br />
                  <span className="text-fog">
                    {pad(TRAVEL_STOPS.length)} WAYPOINTS · {pad(COUNTRY_COUNT)} COUNTRIES
                  </span>
                </span>
                <span className={cn("pointer-events-auto gap-1.5", webgl === false ? "hidden" : "flex")}>
                  <button
                    type="button"
                    onClick={() => setZoom((value) => (value === "focus" ? "orbit" : "focus"))}
                    aria-label={zoom === "focus" ? "Zoom out to orbit view" : "Zoom in on Europe"}
                    data-cursor={zoom === "focus" ? "ORBIT" : "FOCUS"}
                    className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-titanium/15 bg-obsidian/70 text-titanium backdrop-blur transition-colors hover:border-amber hover:text-amber"
                  >
                    {zoom === "focus" ? <Globe2 size={15} aria-hidden="true" /> : <Maximize2 size={15} aria-hidden="true" />}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedStop(null);
                      setZoom("focus");
                    }}
                    aria-label="Re-centre the globe"
                    data-cursor="RECENTRE"
                    className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-titanium/15 bg-obsidian/70 text-titanium backdrop-blur transition-colors hover:border-amber hover:text-amber"
                  >
                    <Crosshair size={15} aria-hidden="true" />
                  </button>
                </span>
              </div>
              <div className="telemetry pointer-events-none absolute inset-x-4 bottom-4 flex items-end justify-between gap-4 text-ash md:inset-x-5 md:bottom-5">
                <span>
                  LIFE PATH <span className="text-titanium">{km(TRAJECTORY_KM)} KM</span>
                  <br />
                  PUGLIA <span className="text-amber">›</span> PIEDMONT <span className="text-amber">›</span> EINDHOVEN
                </span>
                <span className="hidden text-right sm:block">
                  {webgl === false ? "STATIC ROUTE MAP · SELECT IN THE LOG" : "DRAG TO ROTATE · CLICK A NODE"}
                </span>
              </div>
            </div>
          </BentoCard>

          <BentoCard className="coord-card" innerClassName="flex h-full flex-col">
            <header className="telemetry flex items-center justify-between border-b border-titanium/[0.08] px-5 py-4 text-ash">
              <span>
                <span className="text-amber">FLIGHT LOG</span> {"//"} GREAT-CIRCLE FROM BASE
              </span>
              <Navigation size={14} aria-hidden="true" className="text-amber" />
            </header>

            <ul className="flex-1">
              {TRAVEL_STOPS.map((item, index) => {
                const isSelected = item.id === selectedStop;
                const isHovered = item.id === hoveredStop;
                const distance = haversineKm(BASE_LOCATION, item);
                return (
                  <li key={item.id}>
                    <button
                      type="button"
                      onClick={() => setSelectedStop(isSelected ? null : item.id)}
                      onPointerEnter={() => setHoveredStop(item.id)}
                      onPointerLeave={() => setHoveredStop(null)}
                      onFocus={() => setHoveredStop(item.id)}
                      onBlur={() => setHoveredStop(null)}
                      aria-pressed={isSelected}
                      data-cursor="LOCATE"
                      className={cn(
                        "group relative grid w-full grid-cols-[2.2rem_1fr_auto] items-center gap-x-3 border-b border-titanium/[0.06] px-5 py-[0.7rem] text-left transition-colors duration-300",
                        isSelected ? "bg-amber/[0.09]" : isHovered ? "bg-titanium/[0.03]" : "bg-transparent",
                      )}
                    >
                      <span
                        className={cn(
                          "absolute inset-y-0 left-0 w-[2px] origin-top bg-amber transition-transform duration-500 ease-expo",
                          isSelected ? "scale-y-100" : "scale-y-0",
                        )}
                        aria-hidden="true"
                      />
                      <span className={cn("telemetry", isSelected || isHovered ? "text-amber" : "text-steel")}>{pad(index + 1)}</span>
                      <span className="min-w-0">
                        <span className="block truncate font-display text-[15px] font-bold uppercase tracking-[-0.01em] text-titanium">
                          {item.name}
                          {item.role !== "STOP" && (
                            <span className="telemetry ml-2 rounded-full bg-amber px-1.5 py-0.5 align-middle text-[0.55rem] font-semibold text-obsidian">
                              {item.role}
                            </span>
                          )}
                        </span>
                        <span className="telemetry block truncate text-[0.6rem] text-ash">
                          {formatLat(item.lat, 2)} · {formatLon(item.lon, 2)}
                        </span>
                      </span>
                      <span className="telemetry text-right text-[0.62rem] text-fog">
                        {item.role === "BASE" ? "BASE" : `${km(distance)} KM`}
                      </span>
                    </button>
                  </li>
                );
              })}
            </ul>

            <footer className="telemetry min-h-[5.2rem] border-t border-titanium/[0.08] px-5 py-4 text-ash" aria-live="polite">
              {stop ? (
                <div className="flex items-end justify-between gap-4">
                  <span>
                    <span className="text-titanium">{stop.name.toUpperCase()}</span> — {stop.region.toUpperCase()}
                    <br />
                    {stop.role === "BASE"
                      ? "HOME BASE"
                      : `BRG ${pad(bearingDeg(BASE_LOCATION, stop), 3)}° · ${km(haversineKm(BASE_LOCATION, stop))} KM FROM EINDHOVEN`}
                  </span>
                  {stopFrameIndex >= 0 && (
                    <button
                      type="button"
                      onClick={() => setViewer({ list: frames, index: stopFrameIndex })}
                      data-cursor="VIEW"
                      className="shrink-0 rounded-full border border-titanium/15 px-3 py-2 text-titanium transition-colors hover:border-amber hover:text-amber"
                    >
                      OPEN FRAME
                    </button>
                  )}
                </div>
              ) : (
                <span>
                  SELECT A WAYPOINT TO LOCK ON
                  <br />
                  <span className="text-steel">DISTANCES ARE GREAT-CIRCLE (HAVERSINE)</span>
                </span>
              )}
            </footer>
          </BentoCard>
        </GlowGroup>

        {/* ══ Travel log — one photo card per place (CMS → Travel highlights) ══ */}
        <div className="archive-head mt-24 lg:mt-28">
          <p className="telemetry text-ash">
            <span className="text-amber">B {"//"}</span> TRAVEL LOG · {pad(travel.length)} PLACES
          </p>
          <h3 className="mt-3 font-display text-[clamp(2rem,4.6vw,4rem)] font-extrabold uppercase leading-[0.92] tracking-[-0.035em] text-titanium">
            Places <span className="text-outline">on the route</span>
          </h3>
        </div>
        <GlowGroup className="mt-8 grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-4">
          {travel.map((item, index) => {
            const hasPhoto = Boolean(item.image.image);
            return (
              <BentoCard key={item.slug} className="archive-item" innerClassName="flex h-full flex-col p-2.5">
                <button
                  type="button"
                  onClick={() => openTravel(item.slug)}
                  disabled={!hasPhoto}
                  aria-label={hasPhoto ? `Open photo — ${item.title}` : `${item.title} — photo not added yet`}
                  data-cursor={hasPhoto ? "VIEW" : undefined}
                  className="group block text-left disabled:cursor-default"
                >
                  <ImageSlot
                    image={item.image.image}
                    hint={item.image.hint}
                    alt={item.title}
                    aspect="4 / 3"
                    sizes="(min-width: 1280px) 22vw, (min-width: 768px) 30vw, 45vw"
                    tag={pad(index + 1)}
                  />
                </button>
                <div className="px-1.5 pb-1.5 pt-3">
                  <p className="font-display text-sm font-bold uppercase leading-tight tracking-[-0.01em] text-titanium">{item.title}</p>
                  {item.subtitle ? <p className="telemetry mt-1 text-ash">{item.subtitle}</p> : null}
                </div>
              </BentoCard>
            );
          })}
        </GlowGroup>

        {/* ══ Visual archive — newest album photos (CMS → Photo album) ═══════ */}
        <div className="archive-head mt-24 flex flex-col gap-6 lg:mt-28 lg:flex-row lg:items-end lg:justify-between">
          <div>
            <p className="telemetry text-ash">
              <span className="text-amber">C {"//"}</span> VISUAL ARCHIVE · {pad(photos.length)} FRAMES
            </p>
            <h3 className="mt-3 font-display text-[clamp(2rem,4.6vw,4rem)] font-extrabold uppercase leading-[0.92] tracking-[-0.035em] text-titanium">
              Moments, places, <span className="text-outline">people</span>
            </h3>
          </div>
          <Link
            href="/photography"
            data-magnetic
            data-cursor="ALBUM"
            className="telemetry inline-flex h-12 items-center gap-2 self-start rounded-full bg-amber px-6 font-semibold text-obsidian lg:self-auto"
          >
            OPEN FULL ALBUM <ArrowRight size={14} aria-hidden="true" />
          </Link>
        </div>

        {preview.length > 0 ? (
          <ul className="mt-8 columns-2 gap-3 md:columns-3 xl:columns-4">
            {preview.map((photo, index) => (
              <li key={photo.id} className="archive-item mb-3 break-inside-avoid">
                <button
                  type="button"
                  onClick={() => setViewer({ list: preview, index })}
                  aria-label={`Open “${photo.caption}”`}
                  data-cursor="VIEW"
                  className="group block w-full text-left"
                >
                  {photo.image ? (
                    <span className="relative block overflow-hidden rounded-lg border border-titanium/10 bg-ink">
                      <Image
                        src={photo.image.src}
                        alt={photo.caption}
                        width={photo.image.width}
                        height={photo.image.height}
                        sizes="(min-width: 1280px) 22vw, (min-width: 768px) 30vw, 48vw"
                        className="h-auto w-full transition-transform duration-[1100ms] ease-expo group-hover:scale-[1.04]"
                      />
                    </span>
                  ) : (
                    <ImageSlot image={null} hint={photo.hint} alt={photo.caption} aspect="4 / 5" sizes="25vw" />
                  )}
                  <span className="telemetry mt-2 block truncate text-ash transition-colors group-hover:text-amber">{photo.caption}</span>
                </button>
              </li>
            ))}
          </ul>
        ) : (
          <div className="mt-8 grid grid-cols-2 gap-3 md:grid-cols-4">
            {Array.from({ length: 4 }, (_, index) => (
              <ImageSlot
                key={index}
                image={null}
                hint={`images/gallery/photo-${pad(index + 1)}.jpg`}
                alt="Album photo"
                aspect={index % 2 ? "3 / 4" : "4 / 3"}
                sizes="25vw"
                className="archive-item"
              />
            ))}
          </div>
        )}
      </div>

      {viewer ? (
        <Lightbox
          photos={viewer.list}
          index={viewer.index}
          onIndex={(index) => setViewer((current) => (current ? { ...current, index } : current))}
          onClose={() => setViewer(null)}
        />
      ) : null}
    </section>
  );
}
