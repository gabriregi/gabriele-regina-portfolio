"use client";

import { AnimatePresence, motion } from "framer-motion";
import { ArrowUpRight, Menu, X } from "lucide-react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";

import { SECTIONS } from "@/data/portfolio";
import { ScrollTrigger, useGSAP } from "@/lib/gsap";
import { cn } from "@/lib/math";
import { lockScroll, scrollToTarget, unlockScroll } from "@/lib/scroll";
import { appStore, useAppStore } from "@/lib/store";

import { ThemeToggle } from "./ThemeToggle";
import { Monogram } from "./ui/BrandIcons";

const EXPO = [0.16, 1, 0.3, 1] as const;

export default function Nav({ linkedin }: { linkedin: string | null }) {
  const header = useRef<HTMLElement>(null);
  const [open, setOpen] = useState(false);
  const active = useAppStore((s) => s.activeSection);
  const loaded = useAppStore((s) => s.loaded);
  const pathname = usePathname();
  const router = useRouter();
  const onHome = pathname === "/";

  // Scroll progress hairline + glass state + hide-on-scroll-down.
  useGSAP(
    () => {
      const el = header.current;
      if (!el) return;
      const bar = el.querySelector<HTMLElement>("[data-nav-progress]");
      ScrollTrigger.create({
        start: 0,
        end: "max",
        onUpdate: (self) => {
          const y = self.scroll();
          if (bar) bar.style.transform = `scaleX(${self.progress.toFixed(4)})`;
          el.classList.toggle("is-solid", y > 24);
          el.classList.toggle("is-hidden", y > 480 && self.direction === 1);
        },
      });
    },
    { scope: header },
  );

  // Active section = the one crossing the viewport centre.
  useEffect(() => {
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) appStore.set({ activeSection: entry.target.id });
        });
      },
      { rootMargin: "-48% 0px -48% 0px", threshold: 0 },
    );
    SECTIONS.forEach((section) => {
      const node = document.getElementById(section.id);
      if (node) observer.observe(node);
    });
    return () => observer.disconnect();
  }, []);

  // Lock scrolling + close on Escape while the mobile menu is open.
  useEffect(() => {
    if (!open) return;
    lockScroll();
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") setOpen(false);
    };
    window.addEventListener("keydown", onKey);
    return () => {
      unlockScroll();
      window.removeEventListener("keydown", onKey);
    };
  }, [open]);

  const go = (event: React.MouseEvent<HTMLAnchorElement>, id: string) => {
    event.preventDefault();
    setOpen(false);
    // Off the home page (e.g. /photography) the sections live on "/".
    if (!onHome) {
      router.push(id === "hero" ? "/" : `/#${id}`);
      return;
    }
    scrollToTarget(`#${id}`, { duration: 1.6 });
    history.replaceState(null, "", id === "hero" ? location.pathname : `#${id}`);
  };

  return (
    <>
      <header
        ref={header}
        className={cn(
          "group/nav fixed inset-x-0 top-0 z-50 transition-[transform,opacity] duration-700 ease-expo",
          "[&.is-hidden]:-translate-y-full",
          loaded ? "opacity-100" : "opacity-0",
        )}
      >
        <div
          className="absolute inset-0 border-b border-titanium/[0.07] bg-obsidian/70 opacity-0 backdrop-blur-xl transition-opacity duration-500 group-[.is-solid]/nav:opacity-100"
          aria-hidden="true"
        />
        <div
          data-nav-progress
          className="absolute inset-x-0 bottom-0 h-px origin-left bg-amber"
          style={{ transform: "scaleX(0)" }}
          aria-hidden="true"
        />

        <div className="relative mx-auto flex h-16 max-w-[1680px] items-center justify-between px-5 md:px-10">
          <a
            href="#hero"
            onClick={(e) => go(e, "hero")}
            className="flex items-center gap-3 text-titanium"
            data-cursor="TOP"
            aria-label="Gabriele Regina — back to top"
          >
            <Monogram size={34} />
            <span className="telemetry hidden sm:block">GABRIELE REGINA</span>
          </a>

          <nav className="hidden items-center lg:flex" aria-label="Sections">
            {SECTIONS.map((section) => {
              const isActive = active === section.id;
              return (
                <a
                  key={section.id}
                  href={`#${section.id}`}
                  onClick={(e) => go(e, section.id)}
                  aria-current={isActive ? "true" : undefined}
                  className={cn(
                    "telemetry relative px-3 py-2 transition-colors duration-300",
                    isActive ? "text-titanium" : "text-ash hover:text-titanium",
                  )}
                >
                  <span className={cn("mr-1.5", isActive ? "text-amber" : "text-steel")}>{section.code}</span>
                  {section.nav}
                  <span
                    className={cn(
                      "absolute inset-x-3 -bottom-px h-px origin-left bg-amber transition-transform duration-500 ease-expo",
                      isActive ? "scale-x-100" : "scale-x-0",
                    )}
                    aria-hidden="true"
                  />
                </a>
              );
            })}
          </nav>

          <div className="flex items-center gap-2">
            <Link
              href="/photography"
              data-cursor="ALBUM"
              aria-current={pathname === "/photography" ? "page" : undefined}
              className={cn(
                "telemetry hidden px-2 transition-colors duration-300 xl:inline",
                pathname === "/photography" ? "text-amber" : "text-ash hover:text-titanium",
              )}
            >
              ALBUM
            </Link>
            <ThemeToggle />
            {linkedin ? (
            <a
              href={linkedin}
              target="_blank"
              rel="noopener noreferrer"
              data-magnetic
              data-cursor="LINKEDIN"
              className="telemetry hidden h-9 items-center gap-2 rounded-full border border-titanium/15 bg-titanium/[0.04] px-4 text-titanium transition-colors duration-300 hover:border-amber/70 hover:text-amber md:inline-flex"
            >
              LINKEDIN <ArrowUpRight size={13} strokeWidth={2} aria-hidden="true" />
            </a>
            ) : null}
            <button
              type="button"
              onClick={() => setOpen((v) => !v)}
              aria-expanded={open}
              aria-controls="mobile-menu"
              aria-label={open ? "Close menu" : "Open menu"}
              className="relative z-[60] inline-flex h-10 w-10 items-center justify-center rounded-full border border-titanium/15 bg-titanium/[0.04] text-titanium lg:hidden"
            >
              {open ? <X size={17} aria-hidden="true" /> : <Menu size={17} aria-hidden="true" />}
            </button>
          </div>
        </div>
      </header>

      <AnimatePresence>
        {open && (
          <motion.div
            id="mobile-menu"
            role="dialog"
            aria-modal="true"
            aria-label="Site navigation"
            className="carbon-weave fixed inset-0 z-40 flex flex-col justify-between px-6 pb-10 pt-28 lg:hidden"
            initial={{ clipPath: "inset(0 0 100% 0)" }}
            animate={{ clipPath: "inset(0 0 0% 0)" }}
            exit={{ clipPath: "inset(0 0 100% 0)" }}
            transition={{ duration: 0.7, ease: EXPO }}
          >
            <nav aria-label="Sections (mobile)">
              <ul className="space-y-1">
                {SECTIONS.map((section, index) => (
                  <motion.li
                    key={section.id}
                    initial={{ opacity: 0, y: 28 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0 }}
                    transition={{ duration: 0.6, ease: EXPO, delay: 0.12 + index * 0.045 }}
                  >
                    <a
                      href={`#${section.id}`}
                      onClick={(e) => go(e, section.id)}
                      className="flex items-baseline gap-4 border-b border-titanium/[0.07] py-3"
                    >
                      <span className="telemetry text-amber">{section.code}</span>
                      <span
                        className={cn(
                          "font-display text-4xl font-extrabold uppercase tracking-[-0.03em]",
                          active === section.id ? "text-titanium" : "text-fog",
                        )}
                      >
                        {section.nav}
                      </span>
                    </a>
                  </motion.li>
                ))}
              </ul>
            </nav>
            <div className="flex flex-col gap-3">
              <Link
                href="/photography"
                onClick={() => setOpen(false)}
                className="telemetry inline-flex h-12 items-center justify-center rounded-full border border-titanium/15 text-titanium"
              >
                PHOTO ALBUM
              </Link>
              {linkedin ? (
                <a
                  href={linkedin}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="telemetry inline-flex h-12 items-center justify-center gap-2 rounded-full bg-amber font-semibold text-obsidian"
                >
                  CONNECT ON LINKEDIN <ArrowUpRight size={14} aria-hidden="true" />
                </a>
              ) : null}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
