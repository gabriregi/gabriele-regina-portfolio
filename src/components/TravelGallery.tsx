"use client";

import { AnimatePresence, motion } from "framer-motion";
import { Crosshair, Globe2, Maximize2, Navigation } from "lucide-react";
import dynamic from "next/dynamic";
import { useEffect, useRef, useState } from "react";

import {
  ARCHIVE,
  BASE_LOCATION,
  MEDIA_CATEGORIES,
  TRAVEL_ROUTES,
  TRAVEL_STOPS,
  type MediaCategory,
  type ResolvedMedia,
} from "@/data/portfolio";
import { bearingDeg, formatLat, formatLon, haversineKm } from "@/lib/geo";
import { EASE, Flip, gsap, MQ, useGSAP } from "@/lib/gsap";
import { clamp, cn, pad } from "@/lib/math";
import { useMediaQuery } from "@/lib/store";
import { useWebGLSupport } from "@/lib/webgl";

import { Lightbox } from "./travel/Lightbox";
import { RouteFallback } from "./travel/RouteFallback";
import { BentoCard, GlowGroup } from "./ui/Bento";
import { SectionHeading } from "./ui/SectionHeading";
import { MediaFrame } from "./visuals/MediaFrame";

const TravelGlobe = dynamic(() => import("./travel/TravelGlobe"), { ssr: false });

type Filter = "all" | MediaCategory;

const FILTERS: ReadonlyArray<{ id: Filter; label: string }> = [
  { id: "all", label: "ALL" },
  ...MEDIA_CATEGORIES.map((category) => ({ id: category.id, label: category.label })),
];

/* ── Derived route telemetry (computed, not hard-coded) ──────────────────── */
const STOP_BY_ID = new Map(TRAVEL_STOPS.map((stop) => [stop.id, stop]));
const TRAJECTORY_KM = TRAVEL_ROUTES.filter((route) => route.kind === "trajectory").reduce((sum, route) => {
  const from = STOP_BY_ID.get(route.from);
  const to = STOP_BY_ID.get(route.to);
  return from && to ? sum + haversineKm(from, to) : sum;
}, 0);
const COUNTRY_COUNT = new Set(TRAVEL_STOPS.map((stop) => stop.country)).size;
const km = (value: number): string => Math.round(value).toLocaleString("en-US");

/** Masonry row span: the grid's row unit is 1/20 of a column width. */
const rowSpan = (aspect: number): number => clamp(Math.round(20 / aspect), 9, 34);

/**
 * SEC // 06 — interactive travel trajectory (WebGL globe + flight log) and the
 * filterable masonry archive with a shared-element lightbox.
 */
export default function TravelGallery({ media }: { media: ResolvedMedia[] }) {
  const root = useRef<HTMLElement>(null);
  const globeCard = useRef<HTMLDivElement>(null);
  const grid = useRef<HTMLDivElement>(null);
  const flipState = useRef<Flip.FlipState | null>(null);

  const webgl = useWebGLSupport();
  const reducedMotion = useMediaQuery(MQ.reduced);

  const [globeActive, setGlobeActive] = useState(false);
  const [zoom, setZoom] = useState<"focus" | "orbit">("focus");
  const [selectedStop, setSelectedStop] = useState<string | null>(null);
  const [hoveredStop, setHoveredStop] = useState<string | null>(null);

  const [filter, setFilter] = useState<Filter>("all");
  const [viewer, setViewer] = useState<{ id: string; origin: string } | null>(null);

  const visible = filter === "all" ? media : media.filter((item) => item.category === filter);
  const stop = selectedStop ? (STOP_BY_ID.get(selectedStop) ?? null) : null;
  const stopFrame = stop?.mediaId ? media.find((item) => item.id === stop.mediaId) : undefined;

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
          scrollTrigger: { trigger: ".archive-grid", start: "top 86%", once: true },
          clearProps: "transform,opacity",
        });
      });
    },
    { scope: root },
  );

  // Filter change: capture positions → React re-renders → Flip animates the reflow.
  const changeFilter = (next: Filter) => {
    if (next === filter) return;
    if (grid.current && !reducedMotion) {
      flipState.current = Flip.getState(grid.current.querySelectorAll(".archive-item"));
    }
    setFilter(next);
  };

  useGSAP(
    () => {
      const state = flipState.current;
      flipState.current = null;
      if (!state) return;
      Flip.from(state, {
        duration: 0.75,
        ease: "power3.inOut",
        absolute: true,
        stagger: 0.012,
        onEnter: (elements) =>
          gsap.fromTo(elements, { opacity: 0, scale: 0.86 }, { opacity: 1, scale: 1, duration: 0.55, ease: EASE.out, delay: 0.12 }),
        onLeave: (elements) => gsap.to(elements, { opacity: 0, scale: 0.86, duration: 0.35, ease: "power2.in" }),
      });
    },
    { scope: grid, dependencies: [filter] },
  );

  const openViewer = (id: string) => setViewer({ id, origin: id });

  return (
    <section id="archive" ref={root} className="relative px-5 py-28 md:px-10 lg:py-32" aria-labelledby="archive-title">
      <div className="mx-auto max-w-[1480px]">
        <SectionHeading id="archive-title" section="archive" lines={ARCHIVE.headline} outlineLine={1} intro={ARCHIVE.intro} />

        {/* ══ Coordinates: globe + flight log ══════════════════════════ */}
        <GlowGroup className="coord-grid mt-14 grid gap-3 lg:mt-20 lg:grid-cols-[1.28fr_1fr]">
          <BentoCard className="coord-card" innerClassName="relative h-full overflow-hidden">
            <div ref={globeCard} className="relative aspect-[4/5] w-full sm:aspect-[5/4] lg:aspect-auto lg:h-full lg:min-h-[640px]">
              <div className="absolute inset-0 bg-[radial-gradient(60%_60%_at_50%_45%,rgba(245,158,11,0.08),transparent_70%)]" aria-hidden="true" />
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
                    className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-white/15 bg-obsidian/70 text-titanium backdrop-blur transition-colors hover:border-amber hover:text-amber"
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
                    className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-white/15 bg-obsidian/70 text-titanium backdrop-blur transition-colors hover:border-amber hover:text-amber"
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
            <header className="telemetry flex items-center justify-between border-b border-white/[0.08] px-5 py-4 text-ash">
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
                        "group relative grid w-full grid-cols-[2.2rem_1fr_auto] items-center gap-x-3 border-b border-white/[0.06] px-5 py-[0.7rem] text-left transition-colors duration-300",
                        isSelected ? "bg-amber/[0.09]" : isHovered ? "bg-white/[0.03]" : "bg-transparent",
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

            <footer className="telemetry min-h-[5.2rem] border-t border-white/[0.08] px-5 py-4 text-ash" aria-live="polite">
              {stop ? (
                <div className="flex items-end justify-between gap-4">
                  <span>
                    <span className="text-titanium">{stop.name.toUpperCase()}</span> — {stop.region.toUpperCase()}
                    <br />
                    {stop.role === "BASE"
                      ? "HOME BASE"
                      : `BRG ${pad(bearingDeg(BASE_LOCATION, stop), 3)}° · ${km(haversineKm(BASE_LOCATION, stop))} KM FROM EINDHOVEN`}
                  </span>
                  {stopFrame && (
                    <button
                      type="button"
                      onClick={() => openViewer(stopFrame.id)}
                      data-cursor="VIEW"
                      className="shrink-0 rounded-full border border-white/15 px-3 py-2 text-titanium transition-colors hover:border-amber hover:text-amber"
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

        {/* ══ Visual archive ═══════════════════════════════════════════ */}
        <div className="archive-head mt-24 flex flex-col gap-7 lg:mt-28">
          <div>
            <p className="telemetry text-ash">
              <span className="text-amber">B {"//"}</span> VISUAL ARCHIVE · {pad(media.length)} FRAMES
            </p>
            <h3 className="mt-3 font-display text-[clamp(2rem,4.6vw,4rem)] font-extrabold uppercase leading-[0.92] tracking-[-0.035em] text-titanium">
              Builds, fights, <span className="text-outline">cities &amp; food</span>
            </h3>
          </div>
          <div className="lab-scroller -mx-5 overflow-x-auto px-5 pb-1 md:mx-0 md:overflow-visible md:px-0" role="group" aria-label="Filter the archive">
            <div className="flex w-max gap-1.5 md:w-auto md:flex-wrap">
              {FILTERS.map((option) => {
                const count = option.id === "all" ? media.length : media.filter((item) => item.category === option.id).length;
                const isActive = option.id === filter;
                return (
                  <button
                    key={option.id}
                    type="button"
                    onClick={() => changeFilter(option.id)}
                    aria-pressed={isActive}
                    data-cursor="FILTER"
                    className={cn(
                      "telemetry inline-flex h-10 items-center gap-2 rounded-full px-4 transition-colors duration-300",
                      isActive ? "bg-amber font-semibold text-obsidian" : "border border-white/12 text-fog hover:border-amber/60 hover:text-titanium",
                    )}
                  >
                    {option.label}
                    <span className={isActive ? "text-obsidian/60" : "text-steel"}>{pad(count)}</span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        <div className="archive-wrap mt-8">
          <div ref={grid} className="archive-grid -m-1.5">
            {media.map((item, index) => {
              const shown = filter === "all" || item.category === filter;
              return (
                <button
                  key={item.id}
                  type="button"
                  data-flip-id={item.id}
                  onClick={() => openViewer(item.id)}
                  aria-label={`Open ${item.title}`}
                  data-cursor="VIEW"
                  className={cn("archive-item group block p-1.5 text-left", !shown && "hidden")}
                  style={{ gridRow: `span ${rowSpan(item.aspect)}` }}
                >
                  <motion.span
                    layoutId={`media-${item.id}`}
                    layoutDependency={viewer?.origin ?? null}
                    transition={{ duration: 0.7, ease: [0.16, 1, 0.3, 1] }}
                    className="relative block h-full w-full overflow-hidden rounded-lg border border-white/10 bg-ink"
                  >
                    <span className="absolute inset-0 block transition-transform duration-[1100ms] ease-expo group-hover:scale-[1.05]">
                      <MediaFrame item={item} sizes="(min-width: 1280px) 25vw, (min-width: 768px) 33vw, 50vw" />
                    </span>
                    <span className="absolute inset-0 block bg-[linear-gradient(180deg,rgba(9,9,11,0)_45%,rgba(9,9,11,0.9))] opacity-80 transition-opacity duration-500 group-hover:opacity-100" />
                    <span className="telemetry absolute left-3 top-3 block bg-obsidian/75 px-1.5 py-0.5 text-[0.55rem] text-fog backdrop-blur">
                      {pad(index + 1)}
                    </span>
                    <span className="absolute inset-x-3 bottom-3 block">
                      <span className="telemetry block truncate text-[0.58rem] text-amber">{item.meta}</span>
                      <span className="mt-0.5 block truncate font-display text-sm font-bold uppercase tracking-[-0.01em] text-titanium">
                        {item.title}
                      </span>
                    </span>
                  </motion.span>
                </button>
              );
            })}
          </div>
        </div>
      </div>

      <AnimatePresence>
        {viewer && (
          <Lightbox
            key="lightbox"
            items={visible.some((item) => item.id === viewer.id) ? visible : media}
            id={viewer.id}
            originId={viewer.origin}
            onNavigate={(id) => setViewer((current) => (current ? { ...current, id } : current))}
            onClose={() => setViewer(null)}
          />
        )}
      </AnimatePresence>
    </section>
  );
}
