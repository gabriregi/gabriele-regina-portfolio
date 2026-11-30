"use client";

import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";

import { BASE_LOCATION, SITE } from "@/data/portfolio";
import { formatLatLon } from "@/lib/geo";
import { EASE, gsap, MQ, useGSAP } from "@/lib/gsap";
import { pad } from "@/lib/math";
import { lockScroll, unlockScroll } from "@/lib/scroll";
import { appStore } from "@/lib/store";

const SLATS = 8;

const BOOT_LOG = [
  { at: 6, text: "INIT KINEMATICS SOLVER" },
  { at: 28, text: "LOAD INVOLUTE GEAR PROFILES" },
  { at: 52, text: "CALIBRATE SPRING–MASS–DAMPER" },
  { at: 74, text: "SYNC TELEMETRY CHANNELS" },
  { at: 96, text: "OPEN SHUTTER" },
] as const;

const wait = (ms: number) => new Promise<void>((resolve) => window.setTimeout(resolve, ms));

/**
 * Boot screen. Counts up while fonts + the WebGL centerpiece come online, then
 * reveals the site with a mechanical louvre shutter: eight slats that rotate
 * shut (scaleY → 0) in sequence. Transform/opacity only.
 */
/**
 * The boot shutter only plays on a first visit to the home page (where it waits
 * for the 3D hero). Other entry routes, e.g. /photography, open immediately.
 */
export default function Preloader() {
  const pathname = usePathname();
  const [boot] = useState(() => pathname === "/");
  return boot ? <BootShutter /> : <SkipBoot />;
}

function SkipBoot() {
  useEffect(() => {
    appStore.set({ loaded: true, heroReady: true });
  }, []);
  return null;
}

function BootShutter() {
  const root = useRef<HTMLDivElement>(null);
  const [done, setDone] = useState(false);

  useGSAP(
    (_context, contextSafe) => {
      const el = root.current;
      if (!el || !contextSafe) return;

      const counter = el.querySelector<HTMLElement>("[data-pl-counter]");
      const bar = el.querySelector<HTMLElement>("[data-pl-bar]");
      const logLines = Array.from(el.querySelectorAll<HTMLElement>("[data-pl-log]"));
      const reduced = window.matchMedia(MQ.reduced).matches;
      const progress = { value: 0 };

      const render = () => {
        const v = progress.value;
        if (counter) counter.textContent = pad(v, 3);
        if (bar) bar.style.transform = `scaleX(${(v / 100).toFixed(4)})`;
        logLines.forEach((line) => {
          const on = v >= Number(line.dataset.plLog);
          line.style.opacity = on ? "1" : "0";
          line.style.transform = on ? "none" : "translate3d(-8px, 0, 0)";
        });
      };

      let locked = true;
      lockScroll();
      const release = () => {
        if (!locked) return;
        locked = false;
        unlockScroll();
      };

      window.scrollTo(0, 0);
      render();
      gsap.to(progress, { value: 78, duration: reduced ? 0.3 : 1.5, ease: "power2.out", onUpdate: render });

      const open = contextSafe(() => {
        const tl = gsap.timeline({
          onComplete: () => {
            release();
            setDone(true);
          },
        });
        tl.to(progress, {
          value: 100,
          duration: reduced ? 0.2 : 0.6,
          ease: "power2.inOut",
          overwrite: true,
          onUpdate: render,
        });

        if (reduced) {
          tl.add(() => appStore.set({ loaded: true })).to(el, { opacity: 0, duration: 0.4 });
          return;
        }

        tl.to("[data-pl-content]", { opacity: 0, y: -14, duration: 0.4, ease: "power2.in" }, "+=0.2")
          .add(() => appStore.set({ loaded: true }), ">-0.05")
          .to(
            ".pl-slat",
            { scaleY: 0, duration: 0.95, ease: EASE.inOut, stagger: { each: 0.06, from: "start" } },
            "<",
          )
          .to("[data-pl-edge]", { opacity: 0, duration: 0.3 }, "<0.5");
      });

      let cancelled = false;
      const ready = Promise.all([document.fonts.ready, appStore.when((s) => s.heroReady)]);
      Promise.all([Promise.race([ready, wait(4200)]), wait(reduced ? 200 : 1100)]).then(() => {
        if (!cancelled) open();
      });

      return () => {
        cancelled = true;
        release();
      };
    },
    { scope: root },
  );

  if (done) return null;

  return (
    <div ref={root} className="preloader fixed inset-0 z-[100] overflow-hidden" aria-hidden="true">
      {Array.from({ length: SLATS }, (_, i) => (
        <div
          key={i}
          className="pl-slat"
          style={{ top: `${(i * 100) / SLATS}%`, height: `calc(${100 / SLATS}% + 1px)` }}
        />
      ))}

      <div data-pl-edge className="pointer-events-none absolute inset-3 border border-titanium/[0.07] md:inset-5" />

      <div data-pl-content className="absolute inset-0 flex flex-col justify-between p-6 md:p-10">
        <div className="telemetry flex items-start justify-between text-fog">
          <span>
            <span className="text-amber">GR</span> {"// BOOT SEQUENCE"}
          </span>
          <span className="text-right">
            {SITE.revision} · PORTFOLIO
            <br />
            <span className="text-ash">{formatLatLon(BASE_LOCATION)}</span>
          </span>
        </div>

        <div className="flex flex-col items-start gap-5">
          <div className="flex items-end gap-3 font-display font-extrabold leading-[0.8] tracking-[-0.04em] text-titanium">
            <span data-pl-counter className="text-[clamp(5.5rem,22vw,17rem)] tabular-nums">
              000
            </span>
            <span className="mb-[0.5em] font-mono text-sm font-medium tracking-[0.2em] text-amber">%</span>
          </div>
          <div className="h-px w-full max-w-[720px] bg-titanium/10">
            <div data-pl-bar className="h-full origin-left bg-amber" style={{ transform: "scaleX(0)" }} />
          </div>
        </div>

        <div className="telemetry flex items-end justify-between gap-6 text-ash">
          <ul className="space-y-1">
            {BOOT_LOG.map((line) => (
              <li
                key={line.text}
                data-pl-log={line.at}
                className="transition-[opacity,transform] duration-300"
                style={{ opacity: 0 }}
              >
                <span className="text-amber">&gt;</span> {line.text} <span className="text-fog">… OK</span>
              </li>
            ))}
          </ul>
          <span className="hidden text-right sm:block">
            PRECISION
            <br />
            IN MOTION
          </span>
        </div>
      </div>
    </div>
  );
}
