"use client";

import { MapPin, Trophy } from "lucide-react";
import { useRef } from "react";

import { ARENA } from "@/data/portfolio";
import type { Highlight } from "@/lib/content.server";
import { EASE, gsap, MQ, useGSAP } from "@/lib/gsap";
import { cn } from "@/lib/math";

import { BentoCard, GlowGroup } from "./ui/Bento";
import { SectionHeading } from "./ui/SectionHeading";
import { ImageSlot } from "./ImageSlot";

/* ── Tally marks: the classic strike counter (4 strokes + a slash = 5) ───── */
function TallyMarks({ count }: { count: number }) {
  const groups = Math.ceil(count / 5);
  let n = 0;
  return (
    <svg
      viewBox={`0 0 ${groups * 46} 34`}
      className="h-9 w-auto"
      fill="none"
      strokeWidth="3"
      strokeLinecap="round"
      aria-hidden="true"
    >
      {Array.from({ length: groups }, (_, g) => {
        const marks = Math.min(5, count - g * 5);
        const x0 = g * 46 + 4;
        return (
          <g key={g}>
            {Array.from({ length: Math.min(4, marks) }, (_, i) => (
              <path key={i} data-tally={++n} d={`M${x0 + i * 8} 4V30`} className="tally" />
            ))}
            {marks === 5 && <path data-tally={++n} d={`M${x0 - 4} 26L${x0 + 28} 8`} className="tally" />}
          </g>
        );
      })}
    </svg>
  );
}

/**
 * SEC // 04 — typography slam (scale + clip-path), kinetic achievement counters
 * with tally marks, and the achievement photo cards from the CMS.
 */
/** `highlights` come from the CMS (/keystatic → Kickboxing & Muay Thai), with photos. */
export default function CombatArena({ highlights }: { highlights: Highlight[] }) {
  const root = useRef<HTMLElement>(null);

  useGSAP(
    () => {
      const section = root.current;
      if (!section) return;
      const mm = gsap.matchMedia();

      /* Kinetic counters — every increment is a "strike" */
      const counters = gsap.utils.toArray<HTMLElement>("[data-count]", section);
      const runCounter = (el: HTMLElement, animate: boolean) => {
        const target = Number(el.dataset.count);
        const card = el.closest<HTMLElement>("[data-stat]");
        const marks = card ? Array.from(card.querySelectorAll<SVGElement | HTMLElement>("[data-tally]")) : [];
        const hit = (n: number) => {
          el.textContent = String(n);
          marks.forEach((mark) => {
            if (Number(mark.dataset.tally) <= n) mark.classList.add("is-hit");
          });
        };
        if (!animate) {
          hit(target);
          return;
        }
        // HTML ships the final value (no-JS safe); reset to 0 only once the animation is armed.
        el.textContent = "0";
        const proxy = { value: 0 };
        let shown = 0;
        gsap.to(proxy, {
          value: target,
          duration: 0.5 + target * 0.085,
          ease: "power1.in",
          // keyed to the card, so counting starts as soon as it enters the viewport
          scrollTrigger: { trigger: card ?? el, start: "top 88%", once: true },
          onUpdate: () => {
            const n = Math.floor(proxy.value + 1e-4);
            if (n === shown) return;
            shown = n;
            hit(n);
            gsap.fromTo(el, { scale: 1.32 }, { scale: 1, duration: 0.28, ease: "power3.out", overwrite: true });
          },
        });
      };

      mm.add(MQ.motion, () => {
        /* Headline slam: each word drops in scaled-up behind a clip-path
           shutter, lands with a hard ease, and the whole stage takes the hit. */
        const lines = gsap.utils.toArray<HTMLElement>(".slam-line", section);
        const stage = section.querySelector<HTMLElement>(".arena-stage");
        const flash = section.querySelector<HTMLElement>(".arena-flash");
        gsap.set(lines, { scale: 2.5, opacity: 0, clipPath: "inset(0% 0% 100% 0%)", transformOrigin: "0% 60%" });
        gsap.set(".slam-note", { opacity: 0, x: -24 });

        const impact = (power: number) => {
          if (stage) {
            gsap.fromTo(
              stage,
              { x: -12 * power, y: 7 * power },
              { x: 0, y: 0, duration: 0.6, ease: "elastic.out(1.4, 0.22)", overwrite: true },
            );
          }
          if (flash) gsap.fromTo(flash, { opacity: 0.2 * power }, { opacity: 0, duration: 0.45, overwrite: true });
        };

        const slam = gsap.timeline({ scrollTrigger: { trigger: ".arena-slam", start: "top 70%", once: true } });
        lines.forEach((line, index) => {
          slam
            .to(
              line,
              { scale: 1, opacity: 1, clipPath: "inset(0% 0% 0% 0%)", duration: 0.42, ease: EASE.slam },
              index * 0.36,
            )
            .add(() => impact(1 + index * 0.35));
        });
        slam.to(".slam-note", { opacity: 1, x: 0, duration: 0.7, ease: EASE.out }, ">0.1");

        gsap.from(".arena-card", {
          opacity: 0,
          y: 60,
          scale: 0.96,
          duration: 0.8,
          ease: EASE.out,
          stagger: 0.07,
          scrollTrigger: { trigger: ".arena-grid", start: "top 80%", once: true },
        });

        counters.forEach((el) => runCounter(el, true));
      });

      mm.add(MQ.reduced, () => {
        counters.forEach((el) => runCounter(el, false));
      });
    },
    { scope: root },
  );

  return (
    <section
      id="arena"
      ref={root}
      className="relative overflow-hidden py-20 lg:py-28"
      aria-labelledby="arena-title"
    >
      {/* backdrop: carbon weave with diagonal cuts + amber slashes */}
      <div
        className="carbon-weave pointer-events-none absolute inset-0 [clip-path:polygon(0_5vw,100%_0,100%_calc(100%-5vw),0_100%)]"
        aria-hidden="true"
      >
        <div className="absolute inset-0 bg-[radial-gradient(90%_60%_at_70%_20%,rgb(var(--c-amber)/0.11),transparent_60%),linear-gradient(180deg,rgb(var(--c-obsidian)/0.55),rgb(var(--c-obsidian)/0.82))]" />
        <div className="absolute -left-[10%] top-[30%] h-28 w-[125%] -rotate-[7deg] bg-amber/[0.05]" />
        <div className="absolute -left-[10%] top-[36%] h-px w-[125%] -rotate-[7deg] bg-amber/40" />
        <div className="absolute -left-[10%] top-[71%] h-12 w-[125%] -rotate-[7deg] bg-titanium/[0.02]" />
        <div className="arena-flash absolute inset-0 bg-amber opacity-0" />
      </div>
      <div className="arena-stage relative mx-auto max-w-[1480px] px-5 md:px-10">
        <SectionHeading id="arena-title" section="arena" lines={["THE ARENA"]} intro={ARENA.intro} size="xl" />

        {/* ── Slam ───────────────────────────────────────────────────── */}
        <div className="arena-slam mt-10 lg:mt-14">
          <p className="telemetry flex items-center gap-3 text-amber">
            <Trophy size={14} aria-hidden="true" /> TITLE {"//"} KICKBOXING
          </p>
          <h3 className="mt-3 font-display text-[clamp(2.1rem,7.2vw,7rem)] font-extrabold uppercase leading-[0.86] tracking-[-0.045em]">
            <span className="sr-only">{ARENA.headline.join(" ")}</span>
            {ARENA.headline.map((word, index) => (
              <span
                key={word}
                aria-hidden="true"
                className={cn("slam-line block will-change-transform", index === 1 ? "text-amber" : "text-titanium")}
              >
                {word}
              </span>
            ))}
          </h3>
          <p className="slam-note telemetry mt-6 flex items-center gap-3 text-fog">
            <span className="h-px w-10 bg-amber" aria-hidden="true" />
            {ARENA.headlineNote}
          </p>
        </div>

        {/* ── Stats ──────────────────────────────────────────────────── */}
        <GlowGroup className="arena-grid mt-10 grid gap-3 lg:mt-14 lg:grid-cols-12">
          {ARENA.stats.map((stat, index) => (
            <BentoCard
              key={stat.id}
              data-stat={stat.id}
              className={cn("arena-card", index === 0 ? "lg:col-span-5" : index === 1 ? "lg:col-span-4" : "lg:col-span-3")}
              innerClassName="flex h-full flex-col justify-between gap-8 p-6 md:p-7"
            >
              <div>
                <p
                  className="flex items-baseline font-display font-extrabold leading-[0.82] tracking-[-0.05em] text-titanium"
                  aria-label={`${stat.value}${stat.suffix} ${stat.label}`}
                >
                  <span
                    data-count={stat.value}
                    className="inline-block origin-bottom-left text-[clamp(4.5rem,8.4vw,7.8rem)] tabular-nums will-change-transform"
                    aria-hidden="true"
                  >
                    {stat.value}
                  </span>
                  <span className="ml-1 text-[clamp(1.6rem,2.9vw,2.6rem)] text-amber" aria-hidden="true">
                    {stat.suffix}
                  </span>
                </p>
                <div className="mt-5 min-h-9">
                  {stat.id === "years" && <TallyMarks count={stat.value} />}
                  {stat.id === "italian" && (
                    <div className="flex gap-2">
                      {Array.from({ length: stat.value }, (_, i) => (
                        <span
                          key={i}
                          data-tally={i + 1}
                          className="tally-chip inline-flex h-9 w-9 items-center justify-center rounded-md border border-titanium/12 text-steel"
                        >
                          <Trophy size={16} aria-hidden="true" />
                        </span>
                      ))}
                    </div>
                  )}
                  {stat.id === "worlds" && (
                    <div className="flex items-end gap-1.5">
                      {Array.from({ length: stat.value }, (_, i) => (
                        <span
                          key={i}
                          data-tally={i + 1}
                          className={cn(
                            "tally-rank telemetry inline-flex w-8 items-end justify-center rounded-sm border border-titanium/12 pb-1 text-steel",
                            i === stat.value - 1 && "is-final",
                          )}
                          style={{ height: `${36 - i * 4}px` }}
                        >
                          {i + 1}
                        </span>
                      ))}
                    </div>
                  )}
                </div>
                <p className="mt-5 font-display text-lg font-bold uppercase leading-tight tracking-[-0.01em] text-titanium">
                  {stat.label}
                </p>
                <p className="telemetry mt-1.5 text-ash">{stat.detail}</p>
              </div>
            </BentoCard>
          ))}

          {/* Rank */}
          <BentoCard className="arena-card lg:col-span-4" innerClassName="flex h-full flex-col justify-between gap-8 p-6 md:p-7">
            <p className="telemetry text-ash">
              <span className="text-amber">RANK</span> {"//"} {ARENA.disciplines.join(" · ")}
            </p>
            <div>
              <div className="relative h-11" aria-hidden="true">
                <span className="absolute inset-x-0 top-1/2 h-9 -translate-y-1/2 border-y border-titanium/15 bg-[#050506] shadow-[inset_0_6px_0_rgba(255,255,255,0.04),inset_0_-6px_0_rgba(0,0,0,0.6)]" />
                <span className="absolute inset-x-0 top-1/2 h-px -translate-y-[11px] border-t border-dashed border-titanium/15" />
                <span className="absolute inset-x-0 top-1/2 h-px translate-y-[10px] border-t border-dashed border-titanium/15" />
                <span className="absolute left-[18%] top-1/2 h-12 w-12 -translate-y-1/2 rotate-45 border border-titanium/20 bg-[#08080a]" />
                <span className="absolute right-6 top-1/2 h-9 w-3 -translate-y-1/2 bg-amber" />
              </div>
              <p className="mt-6 font-display text-[clamp(2.2rem,4.4vw,3.6rem)] font-extrabold uppercase leading-[0.9] tracking-[-0.04em] text-titanium">
                {ARENA.rank.title}
              </p>
              <p className="telemetry mt-2 text-ash">{ARENA.rank.detail}</p>
            </div>
          </BentoCard>

          {/* Camp */}
          <BentoCard className="arena-card lg:col-span-5" innerClassName="flex h-full flex-col justify-between gap-8 p-6 md:p-7">
            <p className="telemetry flex items-center gap-2.5 text-titanium">
              <span className="live-dot" aria-hidden="true" /> {ARENA.camp.status}
            </p>
            <div>
              <p className="font-display text-[clamp(1.45rem,2.5vw,2.2rem)] font-extrabold uppercase leading-[0.98] tracking-[-0.035em] text-titanium">
                {ARENA.camp.teams[0]}
                <span className="text-amber"> /</span>
                <br />
                <span className="text-outline">{ARENA.camp.teams[1]}</span>
              </p>
              <p className="telemetry mt-4 flex items-center gap-2 text-ash">
                <MapPin size={13} aria-hidden="true" className="text-amber" /> {ARENA.camp.city}
              </p>
            </div>
          </BentoCard>

          {/* Training split */}
          <BentoCard className="arena-card lg:col-span-3" innerClassName="flex h-full flex-col justify-between gap-8 p-6 md:p-7">
            <p className="telemetry text-ash">
              <span className="text-amber">S&amp;C</span> {"//"} WEEKLY LOAD
            </p>
            <div>
              <div className="flex gap-1.5" role="img" aria-label={`${ARENA.training.days} training days out of 7`}>
                {Array.from({ length: 7 }, (_, i) => (
                  <span
                    key={i}
                    className={cn("h-9 flex-1 rounded-sm", i < ARENA.training.days ? "bg-amber" : "border border-titanium/12")}
                  />
                ))}
              </div>
              <p className="mt-5 font-display text-lg font-bold uppercase leading-tight tracking-[-0.01em] text-titanium">
                {ARENA.training.days}-DAY {ARENA.training.label}
              </p>
              <p className="telemetry mt-1.5 text-ash">{ARENA.training.detail}</p>
            </div>
          </BentoCard>
        </GlowGroup>

        {/* ── Achievement photos (CMS → Kickboxing & Muay Thai) ───────── */}
        <GlowGroup className="mt-3">
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
            {highlights.map((item) => (
              <BentoCard key={item.slug} className="arena-card" innerClassName="flex h-full flex-col p-2.5">
                <ImageSlot
                  image={item.image.image}
                  hint={item.image.hint}
                  alt={item.title}
                  aspect="4 / 5"
                  sizes="(min-width: 1024px) 15vw, (min-width: 640px) 30vw, 45vw"
                />
                <div className="px-1.5 pb-1.5 pt-3">
                  <p className="font-display text-sm font-bold uppercase leading-tight tracking-[-0.01em] text-titanium">{item.title}</p>
                  {item.subtitle ? <p className="telemetry mt-1 text-amber">{item.subtitle}</p> : null}
                </div>
              </BentoCard>
            ))}
          </div>
        </GlowGroup>
      </div>

    </section>
  );
}
