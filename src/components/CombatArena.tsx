"use client";

import { MapPin, Trophy, Zap } from "lucide-react";
import { useRef } from "react";

import { ARENA, FEATURED_MEDIA, type ResolvedMedia } from "@/data/portfolio";
import { EASE, gsap, MQ, ScrollTrigger, useGSAP } from "@/lib/gsap";
import { cn, pad } from "@/lib/math";
import { getScrollVelocity } from "@/lib/scroll";

import { BentoCard, GlowGroup } from "./ui/Bento";
import { SectionHeading } from "./ui/SectionHeading";
import { MediaFrame } from "./visuals/MediaFrame";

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

/* ── Interactive strike pad ──────────────────────────────────────────────── */
function StrikePad() {
  const pad_ = useRef<HTMLButtonElement>(null);
  const layer = useRef<HTMLSpanElement>(null);
  const state = useRef({ total: 0, combo: 0, best: 0, last: 0, index: 0 });

  const { contextSafe } = useGSAP({ scope: pad_ });

  // Runs only from event handlers; `contextSafe` registers the tweens with the
  // component's gsap context so they are reverted if the pad unmounts mid-hit.
  const strike = (clientX: number | null, clientY: number | null) => {
    contextSafe(() => land(clientX, clientY))();
  };

  const land = (clientX: number | null, clientY: number | null) => {
    const el = pad_.current;
    const fx = layer.current;
    if (!el || !fx) return;
    const rect = el.getBoundingClientRect();
    const x = clientX === null ? rect.width / 2 : clientX - rect.left;
    const y = clientY === null ? rect.height / 2 : clientY - rect.top;

    const s = state.current;
    const now = performance.now();
    s.combo = now - s.last < 1100 ? s.combo + 1 : 1;
    s.best = Math.max(s.best, s.combo);
    s.last = now;
    s.total += 1;
    const name = ARENA.strikes[s.index % ARENA.strikes.length];
    s.index += 1 + Math.floor(Math.random() * 2);

    const set = (key: string, value: string) => {
      const node = el.querySelector<HTMLElement>(`[data-pad='${key}']`);
      if (node) node.textContent = value;
    };
    set("total", pad(s.total, 3));
    set("combo", `×${pad(s.combo)}`);
    set("best", `×${pad(s.best)}`);
    set("name", name);

    const reduced = window.matchMedia(MQ.reduced).matches;

    // Shockwave ring
    const ring = document.createElement("span");
    ring.className = "pointer-events-none absolute block h-24 w-24 rounded-full border-2 border-amber";
    ring.style.left = `${x - 48}px`;
    ring.style.top = `${y - 48}px`;
    fx.appendChild(ring);
    gsap.fromTo(
      ring,
      { scale: 0.15, opacity: 0.95 },
      { scale: reduced ? 1 : 3.4, opacity: 0, duration: 0.7, ease: "power3.out", onComplete: () => ring.remove() },
    );

    // Strike call-out
    const tag = document.createElement("span");
    tag.className =
      "pointer-events-none absolute block whitespace-nowrap font-display text-3xl font-extrabold uppercase tracking-[-0.03em] text-titanium";
    tag.textContent = name;
    tag.style.left = `${x}px`;
    tag.style.top = `${y}px`;
    fx.appendChild(tag);
    gsap.fromTo(
      tag,
      { xPercent: -50, yPercent: -50, scale: 2.1, opacity: 0, rotate: gsap.utils.random(-9, 9) },
      { scale: 1, opacity: 1, duration: 0.16, ease: "power4.in" },
    );
    gsap.to(tag, { y: -46, opacity: 0, duration: 0.55, delay: 0.3, ease: "power2.in", onComplete: () => tag.remove() });

    if (!reduced) {
      gsap.fromTo(el, { x: gsap.utils.random(-7, 7), y: gsap.utils.random(-5, 5) }, { x: 0, y: 0, duration: 0.5, ease: "elastic.out(1.3, 0.3)" });
    }
    gsap.fromTo("[data-pad='total']", { scale: 1.35 }, { scale: 1, duration: 0.3, ease: "power3.out", overwrite: true });
    gsap.fromTo(".pad-flash", { opacity: 0.22 }, { opacity: 0, duration: 0.35, overwrite: true });
  };

  return (
    <button
      ref={pad_}
      type="button"
      onPointerDown={(event) => strike(event.clientX, event.clientY)}
      onKeyDown={(event) => {
        if (event.key === "Enter" || event.key === " ") {
          event.preventDefault();
          strike(null, null);
        }
      }}
      data-cursor="STRIKE"
      aria-label="Strike pad — click or press Enter to land a strike"
      className="carbon-weave relative block h-full min-h-[340px] w-full touch-manipulation select-none overflow-hidden rounded-[13px] text-left"
    >
      <span className="pad-flash pointer-events-none absolute inset-0 bg-amber opacity-0" aria-hidden="true" />
      {/* target */}
      <svg
        viewBox="0 0 400 400"
        className="pointer-events-none absolute left-1/2 top-1/2 h-[118%] -translate-x-1/2 -translate-y-1/2 opacity-70"
        fill="none"
        stroke="#E4E4E7"
        aria-hidden="true"
      >
        {[36, 78, 124, 172].map((r, i) => (
          <circle key={r} cx="200" cy="200" r={r} strokeOpacity={0.5 - i * 0.1} strokeDasharray={i === 2 ? "3 7" : undefined} />
        ))}
        <path d="M200 8V120M200 280V392M8 200H120M280 200H392" strokeOpacity="0.22" />
        <circle cx="200" cy="200" r="5" fill="#F59E0B" stroke="none" />
        <path d="M200 164V236M164 200H236" stroke="#F59E0B" strokeOpacity="0.8" />
      </svg>

      <span ref={layer} className="pointer-events-none absolute inset-0" aria-hidden="true" />

      <span className="telemetry pointer-events-none absolute inset-x-5 top-4 flex items-start justify-between text-fog">
        <span>
          <span className="text-amber">STRIKE PAD</span> {"//"} INTERACTIVE
        </span>
        <span className="text-right text-ash">
          COMBO <span data-pad="combo" className="text-titanium">×00</span>
          <br />
          BEST <span data-pad="best" className="text-titanium">×00</span>
        </span>
      </span>

      <span className="pointer-events-none absolute inset-x-5 bottom-4 flex items-end justify-between gap-4">
        <span className="block">
          <span className="telemetry block text-ash">STRIKES LANDED</span>
          <span
            data-pad="total"
            className="block origin-left font-display text-6xl font-extrabold leading-none tracking-[-0.04em] text-titanium tabular-nums"
          >
            000
          </span>
        </span>
        <span className="telemetry text-right text-ash">
          LAST <span data-pad="name" className="text-amber">—</span>
          <br />
          CLICK · TAP · ENTER
        </span>
      </span>
    </button>
  );
}

/**
 * SEC // 04 — high-energy impact section: typography slams (scale + clip-path),
 * kinetic strike counters with tally marks, an interactive strike pad and a
 * velocity-reactive marquee.
 */
export default function CombatArena({ media }: { media: ResolvedMedia[] }) {
  const root = useRef<HTMLElement>(null);
  const tiles = FEATURED_MEDIA.arena
    .map((id) => media.find((item) => item.id === id))
    .filter((item): item is ResolvedMedia => Boolean(item));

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

        /* Marquee — base drift, accelerated and reversed by scroll velocity */
        const rows = gsap.utils.toArray<HTMLElement>(".arena-marquee-row", section);
        const tweens = rows.map((row, index) =>
          gsap.fromTo(
            row,
            { xPercent: index % 2 === 0 ? 0 : -50 },
            { xPercent: index % 2 === 0 ? -50 : 0, duration: 36, ease: "none", repeat: -1 },
          ),
        );
        let scale = 1;
        const tick = () => {
          const velocity = getScrollVelocity();
          const target = 1 + Math.min(Math.abs(velocity) * 0.09, 7);
          scale += (target - scale) * 0.08;
          tweens.forEach((tween) => tween.timeScale(scale * (velocity < -0.5 ? -1 : 1)));
        };
        const visibility = ScrollTrigger.create({
          trigger: ".arena-marquee",
          start: "top bottom",
          end: "bottom top",
          onToggle: (self) => {
            if (self.isActive) gsap.ticker.add(tick);
            else gsap.ticker.remove(tick);
            tweens.forEach((tween) => tween.paused(!self.isActive));
          },
        });
        tweens.forEach((tween) => tween.paused(!visibility.isActive));
        return () => gsap.ticker.remove(tick);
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
      className="relative overflow-hidden py-28 lg:py-36"
      aria-labelledby="arena-title"
    >
      {/* backdrop: carbon weave with diagonal cuts + amber slashes */}
      <div
        className="carbon-weave pointer-events-none absolute inset-0 [clip-path:polygon(0_5vw,100%_0,100%_calc(100%-5vw),0_100%)]"
        aria-hidden="true"
      >
        <div className="absolute inset-0 bg-[radial-gradient(90%_60%_at_70%_20%,rgba(245,158,11,0.11),transparent_60%),linear-gradient(180deg,rgba(9,9,11,0.55),rgba(9,9,11,0.82))]" />
        <div className="absolute -left-[10%] top-[30%] h-28 w-[125%] -rotate-[7deg] bg-amber/[0.05]" />
        <div className="absolute -left-[10%] top-[36%] h-px w-[125%] -rotate-[7deg] bg-amber/40" />
        <div className="absolute -left-[10%] top-[71%] h-12 w-[125%] -rotate-[7deg] bg-white/[0.02]" />
        <div className="arena-flash absolute inset-0 bg-amber opacity-0" />
      </div>
      <span
        className="text-outline-dim pointer-events-none absolute -right-[2vw] top-[5vw] select-none font-display text-[34vw] font-extrabold leading-none tracking-[-0.06em]"
        aria-hidden="true"
      >
        04
      </span>

      <div className="arena-stage relative mx-auto max-w-[1480px] px-5 md:px-10">
        <SectionHeading id="arena-title" section="arena" lines={["THE ARENA"]} intro={ARENA.intro} size="xl" />

        {/* ── Slam ───────────────────────────────────────────────────── */}
        <div className="arena-slam mt-16 lg:mt-24">
          <p className="telemetry flex items-center gap-3 text-amber">
            <Trophy size={14} aria-hidden="true" /> TITLE {"//"} KICKBOXING
          </p>
          <h3 className="mt-3 font-display text-[clamp(2.3rem,9.7vw,10.2rem)] font-extrabold uppercase leading-[0.82] tracking-[-0.05em]">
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
        <GlowGroup className="arena-grid mt-16 grid gap-3 lg:mt-24 lg:grid-cols-12">
          {ARENA.stats.map((stat, index) => (
            <BentoCard
              key={stat.id}
              data-stat={stat.id}
              className={cn("arena-card", index === 0 ? "lg:col-span-5" : index === 1 ? "lg:col-span-4" : "lg:col-span-3")}
              innerClassName="flex h-full flex-col justify-between gap-8 p-6 md:p-7"
            >
              <div className="telemetry flex items-center justify-between text-ash">
                <span>
                  <span className="text-amber">CTR {pad(index + 1)}</span> {"//"} VERIFIED
                </span>
                <Zap size={13} aria-hidden="true" className="text-amber" />
              </div>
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
                    0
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
                          className="tally-chip inline-flex h-9 w-9 items-center justify-center rounded-md border border-white/12 text-steel"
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
                            "tally-rank telemetry inline-flex w-8 items-end justify-center rounded-sm border border-white/12 pb-1 text-steel",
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
                <span className="absolute inset-x-0 top-1/2 h-9 -translate-y-1/2 border-y border-white/15 bg-[#050506] shadow-[inset_0_6px_0_rgba(255,255,255,0.04),inset_0_-6px_0_rgba(0,0,0,0.6)]" />
                <span className="absolute inset-x-0 top-1/2 h-px -translate-y-[11px] border-t border-dashed border-white/15" />
                <span className="absolute inset-x-0 top-1/2 h-px translate-y-[10px] border-t border-dashed border-white/15" />
                <span className="absolute left-[18%] top-1/2 h-12 w-12 -translate-y-1/2 rotate-45 border border-white/20 bg-[#08080a]" />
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
                    className={cn("h-9 flex-1 rounded-sm", i < ARENA.training.days ? "bg-amber" : "border border-white/12")}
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

        {/* ── Strike pad + frames ────────────────────────────────────── */}
        <GlowGroup className="mt-3 grid gap-3 lg:grid-cols-12">
          <BentoCard className="arena-card lg:col-span-6" innerClassName="h-full">
            <StrikePad />
          </BentoCard>
          {tiles.map((item, index) => (
            <BentoCard key={item.id} className={cn("arena-card", index === 0 ? "lg:col-span-2" : "lg:col-span-2")} innerClassName="h-full">
              <figure className="group relative h-full min-h-[240px] overflow-hidden rounded-[13px] lg:min-h-[340px]">
                <div className="absolute inset-0 transition-transform duration-[1200ms] ease-expo group-hover:scale-[1.06]">
                  <MediaFrame item={item} sizes="(min-width: 1024px) 18vw, 92vw" />
                </div>
                <div className="absolute inset-0 bg-[linear-gradient(180deg,rgba(9,9,11,0)_40%,rgba(9,9,11,0.92))]" />
                <figcaption className="absolute inset-x-4 bottom-4">
                  <span className="telemetry block text-amber">{item.meta}</span>
                  <span className="mt-1 block font-display text-base font-bold uppercase leading-tight tracking-[-0.01em] text-titanium">
                    {item.title}
                  </span>
                </figcaption>
              </figure>
            </BentoCard>
          ))}
        </GlowGroup>
      </div>

      {/* ── Marquee ──────────────────────────────────────────────────── */}
      <div className="arena-marquee relative mt-20 -rotate-[2.2deg] space-y-2 lg:mt-28" aria-hidden="true">
        {[0, 1].map((row) => (
          <div key={row} className="overflow-hidden">
            <div className="arena-marquee-row flex w-max will-change-transform">
              {[0, 1].map((copy) => (
                <div key={copy} className="flex shrink-0 items-center">
                  {ARENA.marquee.map((word, index) => (
                    <span
                      key={word}
                      className={cn(
                        "flex items-center font-display text-[clamp(2.4rem,6vw,5.5rem)] font-extrabold uppercase leading-none tracking-[-0.04em]",
                        (index + row) % 2 === 0 ? "text-titanium" : "text-outline-amber",
                      )}
                    >
                      {word}
                      <span className="mx-[0.45em] inline-block h-[0.14em] w-[0.7em] bg-amber" />
                    </span>
                  ))}
                </div>
              ))}
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}
