"use client";

import { ArrowUpRight, MapPin, ShieldCheck } from "lucide-react";
import { useEffect, useRef, useState } from "react";

import { CAREER_SECTION, CREDENTIAL_STRIP } from "@/data/portfolio";
import type { Experience } from "@/lib/content.server";
import { gsap, MQ, ScrollTrigger, useGSAP } from "@/lib/gsap";
import { clamp01, cn, pad, r2 } from "@/lib/math";

import { BentoCard, GlowGroup } from "./ui/Bento";
import { MagneticButton } from "./ui/MagneticButton";
import { SectionHeading } from "./ui/SectionHeading";

/* ── Trace geometry ──────────────────────────────────────────────────────── */

const LANE = 26; // lateral offset of the trace lanes from the centre line (desktop)
const LEAD = 38; // vertical run above each node before the 45° jog
const NODE_OFFSET = 46; // node position below the top edge of its entry

interface TraceGeometry {
  width: number;
  height: number;
  /** Polyline vertices, strictly increasing in y. */
  points: Array<[number, number]>;
  nodes: Array<{ x: number; y: number; stubTo: number }>;
}

function buildTrace(width: number, height: number, nodeYs: number[], desktop: boolean): TraceGeometry {
  const centre = desktop ? width / 2 : 20;
  const lane = desktop ? LANE : 0;
  const stub = desktop ? 60 : 26;
  const points: Array<[number, number]> = [[centre, 0]];
  const nodes: TraceGeometry["nodes"] = [];
  let x = centre;

  nodeYs.forEach((y, index) => {
    const side = index % 2 === 0 ? -1 : 1;
    const targetX = centre + side * lane;
    const jogEnd = y - LEAD;
    const jogStart = jogEnd - Math.abs(targetX - x);
    const previousY = points[points.length - 1][1];
    if (targetX !== x && jogStart > previousY) {
      points.push([x, jogStart], [targetX, jogEnd]);
      x = targetX;
    }
    points.push([x, y]);
    nodes.push({ x, y, stubTo: desktop ? centre + side * stub : centre + stub });
  });

  const end = height;
  if (x !== centre) {
    const jogEnd = end - 46;
    points.push([x, jogEnd - Math.abs(centre - x)], [centre, jogEnd]);
  }
  points.push([centre, end]);
  return { width, height, points, nodes };
}

const tracePath = (points: TraceGeometry["points"]): string =>
  points.map(([x, y], i) => `${i === 0 ? "M" : "L"}${r2(x)} ${r2(y)}`).join("");

/** x position of the trace at a given y (piecewise linear). */
function traceX(points: TraceGeometry["points"], y: number): number {
  for (let i = 1; i < points.length; i++) {
    const [x0, y0] = points[i - 1];
    const [x1, y1] = points[i];
    if (y <= y1) return y1 === y0 ? x1 : x0 + ((x1 - x0) * (y - y0)) / (y1 - y0);
  }
  return points[points.length - 1][0];
}

const startYear = (period: string): string => period.match(/\d{4}/)?.[0] ?? "";

function TraceSvg({ geometry, tone }: { geometry: TraceGeometry; tone: "dim" | "lit" }) {
  const lit = tone === "lit";
  return (
    <svg
      width={geometry.width}
      height={geometry.height}
      viewBox={`0 0 ${r2(geometry.width)} ${r2(geometry.height)}`}
      fill="none"
      className="absolute left-0 top-0"
      aria-hidden="true"
    >
      {lit && (
        <path d={tracePath(geometry.points)} stroke="#F59E0B" strokeOpacity="0.22" strokeWidth="9" strokeLinejoin="round" />
      )}
      <path
        d={tracePath(geometry.points)}
        stroke={lit ? "#F59E0B" : "#3F3F46"}
        strokeWidth={lit ? 2 : 1.5}
        strokeLinejoin="round"
        strokeDasharray={lit ? undefined : "2 6"}
        strokeLinecap="round"
      />
      {geometry.nodes.map((node) => (
        <g key={node.y}>
          <path
            d={`M${r2(node.x)} ${r2(node.y)}H${r2(node.stubTo)}`}
            stroke={lit ? "#F59E0B" : "#3F3F46"}
            strokeWidth={lit ? 2 : 1.5}
          />
          <circle
            cx={r2(node.x)}
            cy={r2(node.y)}
            r="6.5"
            fill="#09090B"
            stroke={lit ? "#F59E0B" : "#52525B"}
            strokeWidth="2"
          />
          {lit && <circle cx={r2(node.x)} cy={r2(node.y)} r="2.5" fill="#F59E0B" />}
        </g>
      ))}
    </svg>
  );
}

/**
 * SEC // 03 — scroll-scrubbed kinetic path.
 *
 * A PCB-style trace (vertical runs + 45° jogs) is laid out from the measured
 * position of every milestone. As the section scrolls, an amber copy of the
 * trace is revealed with `clip-path: inset()` and a glowing head rides the
 * line (transform). Each milestone "powers up" when the head reaches its node.
 */
interface CareerTimelineProps {
  /** From the CMS (/keystatic → Experience), newest first. */
  experience: Experience[];
  linkedin: string | null;
}

const periodOf = (entry: Experience): string => `${entry.start} – ${entry.end || "Present"}`.toUpperCase();

export default function CareerTimeline({ experience, linkedin }: CareerTimelineProps) {
  const root = useRef<HTMLElement>(null);
  const list = useRef<HTMLDivElement>(null);
  const geometryRef = useRef<TraceGeometry | null>(null);
  const [geometry, setGeometry] = useState<TraceGeometry | null>(null);

  // Measure milestone positions (layout offsets — unaffected by transforms).
  useEffect(() => {
    const el = list.current;
    if (!el) return;
    const measure = () => {
      const desktop = window.matchMedia(MQ.desktop).matches;
      const nodeYs = Array.from(el.querySelectorAll<HTMLElement>("[data-milestone]")).map(
        (item) => item.offsetTop + NODE_OFFSET,
      );
      const next = buildTrace(el.offsetWidth, el.offsetHeight, nodeYs, desktop);
      geometryRef.current = next;
      setGeometry(next);
      ScrollTrigger.refresh();
    };
    const observer = new ResizeObserver(measure);
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  useGSAP(
    () => {
      const el = list.current;
      const section = root.current;
      if (!el || !section) return;
      const litLayer = section.querySelector<HTMLElement>(".trace-lit");
      const head = section.querySelector<HTMLElement>(".trace-head");
      const readout = section.querySelector<HTMLElement>(".trace-readout");
      const items = Array.from(el.querySelectorAll<HTMLElement>("[data-milestone]"));
      const strip = section.querySelector<HTMLElement>(".credential-strip");

      const render = (progress: number) => {
        const geo = geometryRef.current;
        if (!geo) return;
        const y = clamp01(progress) * geo.height;
        if (litLayer) litLayer.style.clipPath = `inset(0 0 ${(100 - clamp01(progress) * 100).toFixed(3)}% 0)`;
        if (head) {
          head.style.transform = `translate3d(${traceX(geo.points, y).toFixed(1)}px, ${y.toFixed(1)}px, 0)`;
          head.style.opacity = progress > 0.002 && progress < 0.998 ? "1" : "0";
        }
        if (readout) readout.textContent = `${pad(progress * 100, 3)}%`;
        geo.nodes.forEach((node, index) => {
          const on = y >= node.y - 1;
          const item = items[index];
          if (item && item.dataset.lit !== String(on)) item.dataset.lit = String(on);
        });
        if (strip) {
          const on = progress > 0.985;
          if (strip.dataset.lit !== String(on)) strip.dataset.lit = String(on);
        }
      };

      const mm = gsap.matchMedia();
      mm.add(MQ.motion, () => {
        ScrollTrigger.create({
          trigger: el,
          start: "top 62%",
          end: "bottom 62%",
          scrub: true,
          onUpdate: (self) => render(self.progress),
          onRefresh: (self) => render(self.progress),
        });
      });
      mm.add(MQ.reduced, () => {
        // No scrubbing: show the complete, powered-up circuit.
        ScrollTrigger.create({ trigger: el, start: "top bottom", onEnter: () => render(1), onRefresh: () => render(1) });
      });
    },
    { scope: root },
  );

  return (
    <section id="career" ref={root} className="relative px-5 py-32 md:px-10 lg:py-44" aria-labelledby="career-title">
      <div className="mx-auto max-w-[1320px]">
        <SectionHeading
          id="career-title"
          section="career"
          lines={CAREER_SECTION.headline}
          outlineLine={1}
          intro={CAREER_SECTION.intro}
        />

        <div ref={list} className="relative mt-16 lg:mt-24">
          {/* trace layers */}
          <div className="pointer-events-none absolute inset-0" aria-hidden="true">
            {geometry && <TraceSvg geometry={geometry} tone="dim" />}
            <div className="trace-lit absolute inset-0" style={{ clipPath: "inset(0 0 100% 0)" }}>
              {geometry && <TraceSvg geometry={geometry} tone="lit" />}
            </div>
            <div className="trace-head absolute left-0 top-0 opacity-0 transition-opacity duration-300">
              <span className="absolute -left-[5px] -top-[5px] block h-[10px] w-[10px] rounded-full bg-amber shadow-[0_0_18px_4px_rgba(245,158,11,0.75)]" />
              <span className="absolute -left-4 -top-4 block h-8 w-8 rounded-full border border-amber/50 animate-[ping-ring_1.6s_ease-out_infinite]" />
              <span className="trace-readout telemetry absolute left-5 -top-2 text-[0.6rem] text-amber">000%</span>
            </div>
          </div>

          <GlowGroup as="ol" className="relative" reach={220}>
            {experience.map((entry, index) => {
              const left = index % 2 === 0;
              return (
                <li
                  key={entry.slug}
                  data-milestone
                  data-lit="false"
                  className={cn(
                    "group relative grid items-start gap-x-0 pb-12 pl-12 lg:grid-cols-[1fr_120px_1fr] lg:pb-20 lg:pl-0",
                    "last:pb-28",
                  )}
                >
                  <BentoCard
                    className={cn(
                      "transition-[opacity,transform] duration-700 ease-expo",
                      "opacity-40 group-data-[lit=true]:opacity-100",
                      left
                        ? "lg:col-start-1 lg:-translate-x-5 group-data-[lit=true]:lg:translate-x-0"
                        : "lg:col-start-3 lg:translate-x-5 group-data-[lit=true]:lg:translate-x-0",
                      "max-lg:translate-x-3 group-data-[lit=true]:max-lg:translate-x-0",
                    )}
                    innerClassName="p-5 md:p-7"
                  >
                    <header className="telemetry flex flex-wrap items-center justify-between gap-x-4 gap-y-1.5">
                      <span className="text-amber">{periodOf(entry)}</span>
                      <span className="flex items-center gap-2 text-ash">
                        {!entry.end ? (
                          <>
                            <span className="live-dot" aria-hidden="true" />
                            <span className="text-titanium">CURRENT</span>
                            <span aria-hidden="true">·</span>
                          </>
                        ) : null}
                        {entry.tag}
                      </span>
                    </header>
                    <h3 className="mt-4 font-display text-[clamp(1.1rem,5.4vw,2.2rem)] font-extrabold uppercase leading-[0.95] tracking-[-0.03em] text-titanium lg:text-[clamp(1.5rem,2.6vw,2.2rem)]">
                      {entry.role}
                    </h3>
                    <p className="mt-2.5 flex flex-wrap items-center gap-x-2 text-[15px] text-fog">
                      <span className="font-medium text-titanium">{entry.company}</span>
                      <span className="inline-flex items-center gap-1 text-ash">
                        <MapPin size={13} aria-hidden="true" /> {entry.location}
                      </span>
                    </p>
                    <p className="mt-4 text-[15px] leading-relaxed text-fog">{entry.summary}</p>
                  </BentoCard>

                  {/* opposite column: year in outline type */}
                  <div
                    className={cn(
                      "pointer-events-none hidden select-none lg:row-start-1 lg:block",
                      left ? "lg:col-start-3 lg:pl-10" : "lg:col-start-1 lg:pr-10 lg:text-right",
                    )}
                    aria-hidden="true"
                  >
                    <span className="telemetry text-ash">
                      NODE {pad(index + 1)} / {pad(experience.length)}
                    </span>
                    <span
                      className={cn(
                        "block font-display text-[clamp(4rem,9vw,8.5rem)] font-extrabold leading-[0.9] tracking-[-0.05em] transition-opacity duration-700",
                        "text-outline-dim opacity-60 group-data-[lit=true]:opacity-100",
                        "group-data-[lit=true]:[-webkit-text-stroke-color:rgba(245,158,11,0.55)]",
                      )}
                    >
                      {startYear(entry.start)}
                    </span>
                  </div>
                </li>
              );
            })}
          </GlowGroup>
        </div>

        {/* LinkedIn credential strip */}
        <GlowGroup>
          <BentoCard
            tone="titanium"
            className="credential-strip sheen transition-colors duration-700 data-[lit=true]:bg-amber/45"
            innerClassName="flex flex-col gap-5 p-5 md:p-6 lg:flex-row lg:items-center lg:justify-between"
            data-lit="false"
          >
            <div className="flex items-center gap-4">
              <span className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-md bg-amber text-obsidian">
                <ShieldCheck size={21} strokeWidth={2.2} aria-hidden="true" />
              </span>
              <p className="telemetry leading-relaxed text-titanium">
                {CREDENTIAL_STRIP.label}
                <span className="text-amber"> {"//"} </span>
                <span className="text-fog">
                  {CREDENTIAL_STRIP.items.map((item, index) => (
                    <span key={item}>
                      {index > 0 && <span className="px-1.5 text-amber">•</span>}
                      {item}
                    </span>
                  ))}
                </span>
              </p>
            </div>
            {linkedin ? (
              <MagneticButton variant="primary" href={linkedin} external cursorLabel="OPEN LINKEDIN" className="shrink-0 self-start lg:self-auto">
                {CREDENTIAL_STRIP.cta}
                <ArrowUpRight size={15} strokeWidth={2.3} aria-hidden="true" />
              </MagneticButton>
            ) : null}
          </BentoCard>
        </GlowGroup>
      </div>
    </section>
  );
}
