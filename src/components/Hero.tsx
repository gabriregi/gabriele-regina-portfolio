"use client";

import { ArrowDown, ArrowRight, ArrowUpRight } from "lucide-react";
import dynamic from "next/dynamic";
import { useEffect, useRef, useState } from "react";

import { HERO } from "@/data/portfolio";
import { formatLatLon } from "@/lib/geo";
import { EASE, gsap, MQ, useGSAP } from "@/lib/gsap";
import { cn } from "@/lib/math";
import { scrollToTarget } from "@/lib/scroll";
import { appStore, heroRuntime, useAppStore, useMediaQuery } from "@/lib/store";
import { useWebGLSupport } from "@/lib/webgl";
import { BILL_OF_MATERIALS } from "@/three/mech/spec";

import { HeroFallback } from "./hero/HeroFallback";
import { MagneticButton } from "./ui/MagneticButton";
import { SplitChars } from "./ui/SplitChars";
import { TitleBlock } from "./ui/TitleBlock";

const HeroCanvas3D = dynamic(() => import("./hero/HeroCanvas3D"), { ssr: false });

interface HeroProps {
  /** From the CMS profile (/keystatic → Profile & Bio). */
  name: string;
  roles: readonly string[];
  bio: string;
  linkedin: string | null;
}

export default function Hero({ name, roles, bio, linkedin }: HeroProps) {
  const [firstName, ...rest] = name.toUpperCase().split(" ");
  const lastName = rest.join(" ");
  const root = useRef<HTMLElement>(null);
  const stage = useRef<HTMLDivElement>(null);
  const loaded = useAppStore((s) => s.loaded);
  const heroReady = useAppStore((s) => s.heroReady);
  const reducedMotion = useMediaQuery(MQ.reduced);
  const webgl = useWebGLSupport();
  const [contextLost, setContextLost] = useState(false);
  const [inView, setInView] = useState(true);

  const show3D = webgl === true && !contextLost;

  // Without WebGL the static blueprint *is* the hero visual → unblock the preloader.
  useEffect(() => {
    if (webgl === false || contextLost) appStore.set({ heroReady: true });
  }, [webgl, contextLost]);

  // Pause the render loop while the hero is off screen or the tab is hidden.
  useEffect(() => {
    const node = stage.current;
    if (!node) return;
    let intersecting = true;
    const sync = () => setInView(intersecting && document.visibilityState === "visible");
    const observer = new IntersectionObserver(
      ([entry]) => {
        intersecting = entry.isIntersecting;
        sync();
      },
      { rootMargin: "120px" },
    );
    observer.observe(node);
    document.addEventListener("visibilitychange", sync);
    return () => {
      observer.disconnect();
      document.removeEventListener("visibilitychange", sync);
    };
  }, []);

  // Scroll choreography + pre-intro states.
  useGSAP(
    () => {
      const mm = gsap.matchMedia();

      mm.add(MQ.motion, () => {
        gsap.set(".hero-block", { clipPath: "inset(0 100% 0 0)" });
        gsap.set(".hero-name .split-char", { yPercent: 122, rotate: 7 });
        gsap.set(".hero-reveal", { opacity: 0, y: 26 });
        gsap.set(".hero-hud", { opacity: 0 });
      });

      // Desktop: the hero is pinned (CSS sticky) while the type clears the
      // stage and the assembly explodes into a blueprint parts drawing.
      mm.add(`${MQ.desktop} and ${MQ.motion}`, () => {
        const tl = gsap.timeline({
          defaults: { ease: "none" },
          scrollTrigger: {
            trigger: root.current,
            start: "top top",
            end: "bottom bottom",
            scrub: true,
            onUpdate: (self) => {
              heroRuntime.scroll = self.progress;
            },
          },
        });
        tl.to(".hero-copy", { autoAlpha: 0, y: -46, duration: 0.26 }, 0)
          .to(".hero-scroll-hint", { autoAlpha: 0, duration: 0.1 }, 0)
          .to(".hero-name-first", { xPercent: -16, autoAlpha: 0, duration: 0.42, ease: "power1.in" }, 0.04)
          .to(".hero-name-last", { xPercent: 16, autoAlpha: 0, duration: 0.42, ease: "power1.in" }, 0.04)
          .fromTo(
            ".hero-bom",
            { autoAlpha: 0, x: -28 },
            { autoAlpha: 1, x: 0, duration: 0.22, ease: "power2.out" },
            0.6,
          )
          .fromTo(
            ".hero-bom-row",
            { opacity: 0, x: -16 },
            { opacity: 1, x: 0, duration: 0.1, stagger: 0.022, ease: "power2.out" },
            0.64,
          )
          // pad the timeline to exactly 1 "second" so positions read as scroll fractions
          .to({ pad: 0 }, { pad: 1, duration: 0.001 }, 0.999);
      });

      // Everything else: simple progress over the hero's natural height.
      mm.add(`${MQ.mobile}, ${MQ.reduced}`, () => {
        gsap.to(heroRuntime, {
          scroll: 0.8,
          ease: "none",
          scrollTrigger: { trigger: root.current, start: "top top", end: "bottom top", scrub: true },
        });
      });
    },
    { scope: root },
  );

  // Intro — starts the moment the preloader shutter opens.
  useGSAP(
    () => {
      if (!loaded) return;

      if (window.matchMedia(MQ.reduced).matches) {
        heroRuntime.intro = 1;
        return;
      }

      gsap
        .timeline({ defaults: { ease: EASE.out } })
        .to(heroRuntime, { intro: 1, duration: 3.6, ease: "power2.inOut" }, 0)
        .to(".hero-block", { clipPath: "inset(0 0% 0 0)", duration: 1, ease: EASE.inOut }, 0.15)
        .to(".hero-name .split-char", { yPercent: 0, rotate: 0, duration: 1.3, stagger: 0.04 }, 0.25)
        .to(".hero-reveal", { opacity: 1, y: 0, duration: 1, stagger: 0.09 }, 0.95)
        .to(".hero-hud", { opacity: 1, duration: 1.4, stagger: 0.12, ease: "power1.out" }, 1.6);
    },
    { scope: root, dependencies: [loaded] },
  );

  const explore = () => scrollToTarget(HERO.cta.primary.target, { duration: 2 });

  return (
    <section id="hero" ref={root} className="relative lg:h-[165svh]" aria-label="Introduction">
      <div className="relative overflow-hidden lg:sticky lg:top-0 lg:h-svh lg:min-h-[640px]">
        {/* ── 3D stage ─────────────────────────────────────────────────── */}
        <div
          ref={stage}
          className="absolute inset-x-0 top-0 z-[5] h-[66svh] [mask-image:linear-gradient(to_bottom,black_72%,transparent)] lg:inset-0 lg:h-auto lg:[mask-image:none]"
        >
          <div
            className={cn(
              "absolute inset-0 flex items-center justify-center p-10 transition-opacity duration-1000 lg:left-[44%] lg:p-20",
              show3D && heroReady ? "opacity-0" : "opacity-60",
            )}
            aria-hidden={show3D && heroReady}
          >
            <HeroFallback className="max-h-full" />
          </div>
          {show3D && (
            <div
              className={cn(
                "absolute inset-0 transition-opacity duration-[1200ms]",
                heroReady ? "opacity-100" : "opacity-0",
              )}
            >
              <HeroCanvas3D
                active={inView}
                reducedMotion={reducedMotion}
                onContextLost={() => setContextLost(true)}
              />
            </div>
          )}
        </div>

        {/* ── Parts list (exploded end state) ──────────────────────────── */}
        <div
          className="hero-bom telemetry invisible absolute left-10 top-1/2 z-10 hidden w-[min(30vw,430px)] -translate-y-1/2 border border-titanium/10 bg-obsidian/60 text-fog backdrop-blur-md lg:block"
          aria-hidden="true"
        >
          <div className="flex items-center justify-between border-b border-titanium/10 px-3 py-2 text-titanium">
            <span>
              <span className="text-amber">EXPLODED VIEW</span> — PARTS LIST
            </span>
            <span className="text-ash">SCALE 1 : 2</span>
          </div>
          <div className="grid grid-cols-[2.6rem_1fr_2.4rem] border-b border-titanium/10 px-3 py-1.5 text-ash">
            <span>ITEM</span>
            <span>PART</span>
            <span className="text-right">QTY</span>
          </div>
          {BILL_OF_MATERIALS.map((row) => (
            <div
              key={row.item}
              className="hero-bom-row grid grid-cols-[2.6rem_1fr_2.4rem] items-baseline border-b border-titanium/[0.06] px-3 py-1.5 last:border-b-0"
            >
              <span className="text-amber">{row.item}</span>
              <span className="normal-case text-titanium">
                {row.part}
                <span className="ml-2 hidden text-ash xl:inline">{row.note}</span>
              </span>
              <span className="text-right">{row.qty}×</span>
            </div>
          ))}
        </div>

        {/* ── Copy ─────────────────────────────────────────────────────── */}
        <div className="relative mx-auto flex min-h-svh max-w-[1680px] flex-col px-5 pb-7 pt-[40svh] md:px-10 lg:h-full lg:min-h-0 lg:pt-24">
          <div className="relative z-10 flex flex-wrap items-start justify-between gap-x-6 gap-y-3">
            <TitleBlock section="hero" className="hero-block" />

          </div>

          <div className="mt-8 lg:mt-auto">
            <h1 className="hero-name relative z-[1] font-display text-[clamp(2rem,10.7vw,5.4rem)] font-extrabold uppercase leading-[0.86] tracking-[-0.045em] text-titanium lg:text-[min(8.5vw,17svh)]">
              <span className="hero-name-first block">
                <SplitChars text={firstName} />
              </span>
              <span className="hero-name-last block">
                <SplitChars text={lastName} className="text-outline" />
              </span>
            </h1>

            <div className="hero-copy relative z-10 mt-6 max-w-[44rem] lg:mt-[3.2svh]">
              <p className="hero-reveal telemetry flex flex-wrap items-center gap-x-2.5 gap-y-1 !text-[0.72rem] text-titanium md:!text-[0.78rem]">
                {roles.map((part, index) => (
                  <span key={part} className="flex items-center gap-2.5">
                    {index > 0 && (
                      <span className="text-amber" aria-hidden="true">
                        •
                      </span>
                    )}
                    {part}
                  </span>
                ))}
              </p>

              <p className="hero-reveal telemetry mt-4 inline-flex flex-wrap items-center gap-x-2.5 gap-y-1 rounded-2xl border border-titanium/10 bg-titanium/[0.035] px-3.5 py-2 text-fog backdrop-blur-md sm:rounded-full">
                <span className="live-dot mr-0.5" aria-hidden="true" />
                <span>
                  LOC: <span className="text-titanium">{formatLatLon(HERO.telemetry.loc)}</span> (
                  {HERO.telemetry.loc.label})
                </span>
                <span className="text-steel" aria-hidden="true">
                  {"//"}
                </span>
                <span className="inline-flex items-center gap-1.5">
                  ORIGIN: {HERO.telemetry.origin[0]}
                  <ArrowRight size={11} strokeWidth={2.2} className="text-amber" aria-label="to" />
                  {HERO.telemetry.origin[1]}
                </span>
              </p>

              <p className="hero-reveal mt-5 max-w-[40rem] text-[15px] leading-relaxed text-fog lg:text-base">
                {bio}
              </p>

              <div className="hero-reveal mt-6 flex flex-col gap-3 sm:flex-row sm:items-center">
                <MagneticButton variant="primary" onClick={explore} cursorLabel="ENTER LAB" className="h-[52px] px-7">
                  {HERO.cta.primary.label}
                  <ArrowDown size={15} strokeWidth={2.4} aria-hidden="true" />
                </MagneticButton>
                {linkedin ? (
                  <MagneticButton variant="glass" href={linkedin} external cursorLabel="OPEN LINKEDIN" className="h-[52px] px-7">
                    {HERO.cta.secondary.label}
                    <ArrowUpRight size={15} strokeWidth={2.2} aria-hidden="true" />
                  </MagneticButton>
                ) : null}
              </div>
            </div>
          </div>

          <div className="hero-hud telemetry relative z-10 mt-8 flex items-end justify-between gap-6 text-ash lg:mt-[3.4svh]">
            <span className="hero-scroll-hint flex items-center gap-2">
              <span className="relative block h-7 w-px overflow-hidden bg-titanium/15">
                <span className="absolute inset-0 animate-[scan-y_1.8s_ease-in-out_infinite] bg-amber" />
              </span>
              SCROLL TO DISASSEMBLE
            </span>
                        <span className="text-right">
              <span className="text-fog">DRAG CURSOR / CLICK TO EXCITE</span>
            </span>
          </div>
        </div>
      </div>
    </section>
  );
}
