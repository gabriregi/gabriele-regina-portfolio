"use client";

import { AnimatePresence, motion } from "framer-motion";
import { ArrowDown, ArrowRight, BadgeCheck, GraduationCap, Minus, Plus, X } from "lucide-react";
import Image from "next/image";
import { useEffect, useRef, useState } from "react";

import { LAB, sectionById, type BlueprintKind } from "@/data/portfolio";
import type { Education, Profile, Project } from "@/lib/content.server";
import { EASE, gsap, MQ, useGSAP } from "@/lib/gsap";
import { cn, pad } from "@/lib/math";

import { BentoCard, GlowGroup } from "./ui/Bento";
import { ImageSlot } from "./ImageSlot";
import { SectionHeading } from "./ui/SectionHeading";
import { GearPairGlyph, ProjectBlueprint } from "./visuals/ProjectBlueprints";

const EXPO = [0.16, 1, 0.3, 1] as const;

interface ProjectCardProps {
  project: Project;
  /** Display code, e.g. "PRJ-01". */
  code: string;
  total: number;
  open: boolean;
  onToggle: () => void;
}

function ProjectCard({ project, code, total, open, onToggle }: ProjectCardProps) {
  const drawerId = `spec-${project.slug}`;
  const photo = project.cover.image;
  const blueprint: BlueprintKind | null = project.blueprint === "none" ? null : project.blueprint;

  return (
    <BentoCard
      as="article"
      className="lab-card h-[min(74svh,660px)] min-h-[520px] w-[84vw] max-w-[440px] shrink-0 snap-center lg:w-[clamp(380px,31vw,500px)] lg:max-w-none"
      innerClassName="relative flex h-full flex-col overflow-hidden"
    >
      <header className="telemetry flex items-center justify-between gap-4 px-5 pt-4 text-ash">
        <span className="text-amber">{code}</span>
        <span className="truncate text-right">{project.context}</span>
      </header>

      <div className="relative mx-5 mt-3 aspect-[16/10] shrink-0 overflow-hidden rounded-lg border border-titanium/10 bg-ink">
        <div className="lab-visual absolute -inset-[4%]">
          {photo ? (
            <Image src={photo.src} alt={project.title} fill sizes="(min-width: 1024px) 34vw, 84vw" className="object-cover" />
          ) : blueprint ? (
            <ProjectBlueprint kind={blueprint} code={code} title={project.title} />
          ) : (
            <ImageSlot image={null} hint={project.cover.hint} alt={project.title} sizes="34vw" className="!absolute inset-0 rounded-none border-0" />
          )}
        </div>
        <span className="telemetry absolute left-2.5 top-2.5 bg-obsidian/80 px-2 py-1 text-[0.6rem] text-fog backdrop-blur">
          {photo ? "PHOTO" : "FIG."} {code.replace("PRJ-", "")}
        </span>
        {!photo && blueprint ? (
          <span
            className="telemetry absolute bottom-2.5 right-2.5 max-w-[80%] truncate bg-obsidian/80 px-2 py-1 text-[0.55rem] normal-case tracking-normal text-ash backdrop-blur"
            title={`Add a photo at public/${project.cover.hint}`}
          >
            + {project.cover.hint}
          </span>
        ) : null}
      </div>

      <div className="flex min-h-0 flex-1 flex-col px-5 pb-5 pt-4">
        <h3 className="font-display text-[clamp(1.05rem,5.2vw,1.55rem)] font-bold uppercase leading-[0.98] tracking-[-0.025em] text-titanium">
          {project.title}
        </h3>
        {project.role ? (
          <p className="telemetry mt-2.5 flex items-center gap-2 text-amber">
            <span className="h-px w-5 bg-amber" aria-hidden="true" />
            {project.role}
          </p>
        ) : null}
        <p className="mt-3 text-[14px] leading-relaxed text-fog">{project.summary}</p>

        <ul className="mt-auto flex flex-wrap gap-1.5 pt-4" aria-label="Tags">
          {project.tags.map((tag) => (
            <li key={tag} className="telemetry rounded-full border border-titanium/10 px-2.5 py-1 text-[0.6rem] text-fog">
              {tag}
            </li>
          ))}
        </ul>

        <button
          type="button"
          onClick={onToggle}
          aria-expanded={open}
          aria-controls={drawerId}
          data-cursor="OPEN SPEC"
          className="telemetry group mt-4 flex h-11 items-center justify-between rounded-md border border-titanium/12 bg-titanium/[0.03] px-4 text-titanium transition-colors duration-300 hover:border-amber/70 hover:text-amber"
        >
          TECHNICAL SPEC SHEET
          <Plus size={15} aria-hidden="true" className="transition-transform duration-500 ease-expo group-hover:rotate-90" />
        </button>
      </div>

      {/* Expandable technical spec drawer — slides up over the card (transform only) */}
      <AnimatePresence>
        {open && (
          <motion.div
            id={drawerId}
            role="region"
            aria-label={`Technical specification — ${project.title}`}
            className="carbon-weave absolute inset-0 z-10 flex flex-col"
            initial={{ y: "102%" }}
            animate={{ y: 0 }}
            exit={{ y: "102%" }}
            transition={{ duration: 0.7, ease: EXPO }}
          >
            <header className="telemetry flex items-center justify-between border-b border-titanium/10 bg-obsidian/60 px-5 py-3.5">
              <span className="text-titanium">
                <span className="text-amber">SPEC {"//"}</span> {code}
              </span>
              <button
                type="button"
                onClick={onToggle}
                aria-label="Close technical spec"
                data-cursor="CLOSE"
                className="inline-flex h-8 w-8 items-center justify-center rounded-full border border-titanium/15 text-titanium transition-colors hover:border-amber hover:text-amber"
              >
                <X size={14} aria-hidden="true" />
              </button>
            </header>

            <div className="flex-1 overflow-y-auto px-5 py-4" data-lenis-prevent>
              <p className="font-display text-lg font-bold uppercase leading-tight tracking-[-0.02em] text-titanium">
                {project.title}
              </p>
              <dl className="mt-4">
                {project.details.map(({ label, value }, index) => (
                  <motion.div
                    key={label}
                    className="grid grid-cols-[7.5rem_1fr] gap-3 border-b border-titanium/[0.07] py-2.5"
                    initial={{ opacity: 0, x: 18 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ duration: 0.55, ease: EXPO, delay: 0.22 + index * 0.055 }}
                  >
                    <dt className="telemetry pt-0.5 text-ash">{label}</dt>
                    <dd className="text-[13.5px] leading-snug text-titanium">{value}</dd>
                  </motion.div>
                ))}
              </dl>
            </div>

            <footer className="telemetry flex items-center justify-between border-t border-titanium/10 bg-obsidian/60 px-5 py-3 text-ash">
              <span>
                SHEET {code.replace("PRJ-", "")} / {pad(total)}
              </span>
              <button
                type="button"
                onClick={onToggle}
                className="inline-flex items-center gap-2 text-fog transition-colors hover:text-amber"
              >
                <Minus size={13} aria-hidden="true" /> COLLAPSE
              </button>
            </footer>
          </motion.div>
        )}
      </AnimatePresence>
    </BentoCard>
  );
}

/**
 * SEC // 02 — pinned horizontal showcase.
 *
 * Desktop: the section pins and vertical scroll drives the track sideways
 * (1 px of scroll = 1 px of travel, so nothing jumps on refresh). Cards rise
 * into place through `containerAnimation` triggers.
 * Touch / small screens / reduced motion: the same markup becomes a native
 * scroll-snap carousel — no pinning.
 */
interface EngineeringHorizontalProps {
  projects: Project[];
  education: Education[];
  skills: Profile["skills"];
  portrait: Profile["portrait"];
  name: string;
}

export default function EngineeringHorizontal({ projects, education, skills, portrait, name }: EngineeringHorizontalProps) {
  const root = useRef<HTMLElement>(null);
  const [openId, setOpenId] = useState<string | null>(null);
  const next = sectionById("career");

  useEffect(() => {
    if (!openId) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") setOpenId(null);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [openId]);

  useGSAP(
    () => {
      const section = root.current;
      if (!section) return;
      const pin = section.querySelector<HTMLElement>(".lab-pin");
      const track = section.querySelector<HTMLElement>(".lab-track");
      if (!pin || !track) return;

      const mm = gsap.matchMedia();

      mm.add(`${MQ.desktop} and ${MQ.motion}`, () => {
        const bar = section.querySelector<HTMLElement>(".lab-progress");
        const count = section.querySelector<HTMLElement>(".lab-count");
        const cards = gsap.utils.toArray<HTMLElement>(".lab-card", section);
        const distance = () => Math.max(0, track.scrollWidth - window.innerWidth);
        let lastCount = -1;
        const updateCount = (progress: number) => {
          const x = -progress * distance();
          let active = 0;
          cards.forEach((card, index) => {
            if (card.offsetLeft + x < window.innerWidth * 0.6) active = index + 1;
          });
          if (active !== lastCount && count) {
            lastCount = active;
            count.textContent = pad(active);
          }
        };

        const travel = gsap.to(track, {
          x: () => -distance(),
          ease: "none",
          scrollTrigger: {
            trigger: pin,
            start: "top top",
            end: () => `+=${distance()}`,
            pin: true,
            scrub: true,
            anticipatePin: 1,
            invalidateOnRefresh: true,
            onUpdate: (self) => {
              if (bar) bar.style.transform = `scaleX(${self.progress.toFixed(4)})`;
              updateCount(self.progress);
            },
          },
        });

        gsap.to(".lab-ghost", {
          xPercent: -32,
          ease: "none",
          scrollTrigger: { trigger: pin, start: "top bottom", end: () => `+=${distance() + window.innerHeight}`, scrub: true },
        });

        cards.forEach((card) => {
          gsap.fromTo(
            card,
            { y: 90, rotate: 2.2, opacity: 0.2 },
            {
              y: 0,
              rotate: 0,
              opacity: 1,
              ease: "power2.out",
              scrollTrigger: { trigger: card, containerAnimation: travel, start: "left 98%", end: "left 62%", scrub: true },
            },
          );
          const visual = card.querySelector(".lab-visual");
          if (visual) {
            gsap.fromTo(
              visual,
              { xPercent: -3 },
              {
                xPercent: 3,
                ease: "none",
                scrollTrigger: { trigger: card, containerAnimation: travel, start: "left right", end: "right left", scrub: true },
              },
            );
          }
        });

        gsap.from(".lab-outro > *", {
          opacity: 0,
          x: 60,
          stagger: 0.08,
          ease: "power2.out",
          scrollTrigger: { trigger: ".lab-outro", containerAnimation: travel, start: "left 92%", end: "left 55%", scrub: true },
        });
      });

      mm.add(MQ.motion, () => {
        gsap.from(".lab-plate", {
          opacity: 0,
          y: 34,
          duration: 0.9,
          ease: EASE.out,
          stagger: 0.07,
          scrollTrigger: { trigger: ".lab-plates", start: "top 84%", once: true },
        });
      });

      mm.add(`${MQ.mobile} and ${MQ.motion}`, () => {
        gsap.from(".lab-card", {
          opacity: 0,
          y: 50,
          duration: 0.9,
          ease: EASE.out,
          stagger: 0.08,
          scrollTrigger: { trigger: ".lab-scroller", start: "top 82%", once: true },
        });
      });
    },
    { scope: root },
  );

  return (
    <section id="lab" ref={root} className="relative" aria-labelledby="lab-title">
      <div className="lab-pin relative overflow-hidden lg:h-svh lg:min-h-[640px]">
        <div
          className="lab-ghost text-outline-dim pointer-events-none absolute left-0 top-1/2 hidden -translate-y-1/2 select-none whitespace-nowrap font-display text-[25vw] font-extrabold uppercase leading-none tracking-[-0.04em] lg:block"
          aria-hidden="true"
        >
          Engineering Lab — CAD / FEM — Mechatronics —
        </div>

        <div className="lab-track relative flex flex-col lg:h-full lg:w-max lg:flex-row lg:items-center lg:gap-9 lg:pl-10 lg:pr-[9vw] lg:will-change-transform">
          {/* ── Panel 0: section title ────────────────────────────────── */}
          <div className="shrink-0 px-5 pt-28 md:px-10 lg:w-[64vw] lg:px-0 lg:pt-0">
            <div>
              <SectionHeading
                id="lab-title"
                section="lab"
                lines={LAB.headline}
                outlineLine={1}
                intro={LAB.intro}
                titleClassName="lg:text-[min(5.2vw,11.5svh)]"
              />
              <p className="telemetry mt-8 hidden items-center gap-3 text-ash lg:flex">
                <span className="relative block h-px w-12 overflow-hidden bg-titanium/15">
                  <span className="absolute inset-0 animate-[scan-x_1.8s_ease-in-out_infinite] bg-amber" />
                </span>
                KEEP SCROLLING — 05 BUILDS AHEAD
                <ArrowRight size={13} aria-hidden="true" className="text-amber" />
              </p>
            </div>

          </div>

          {/* ── Panel 1: academic & technical profile ─────────────────── */}
          <div className="mt-10 shrink-0 px-5 md:px-10 lg:mt-0 lg:w-[min(58vw,820px)] lg:px-0">
            <p className="telemetry mb-4 text-ash">
              <span className="text-amber">A //</span> ACADEMIC &amp; TECHNICAL PROFILE
            </p>
            <div className="grid gap-3 sm:grid-cols-[minmax(0,190px)_1fr] sm:items-start">
            <ImageSlot
              image={portrait.image}
              hint={portrait.hint}
              alt={`Portrait of ${name}`}
              aspect="4 / 5"
              sizes="(min-width: 640px) 190px, 60vw"
              tag="PORTRAIT"
              className="lab-plate max-w-[240px] sm:max-w-none"
            />
            <GlowGroup className="lab-plates grid gap-3 sm:grid-cols-2">
              {education.map((edu) => (
                <BentoCard key={edu.slug} className="lab-plate sm:col-span-2" innerClassName="flex items-start gap-4 p-5">
                  <span className="mt-0.5 inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-md border border-titanium/10 bg-titanium/[0.03] text-amber">
                    <GraduationCap size={18} aria-hidden="true" />
                  </span>
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
                      <h3 className="font-display text-xl font-bold uppercase leading-none tracking-[-0.02em] text-titanium">
                        {edu.degree}
                      </h3>
                      <span className={cn("telemetry", /progress/i.test(edu.status) ? "text-amber" : "text-ash")}>
                        {edu.status}
                      </span>
                    </div>
                    <p className="mt-2 text-sm text-fog">
                      {edu.school} — {edu.location}
                    </p>
                    <p className="telemetry mt-2 text-ash">{edu.note}</p>
                  </div>
                </BentoCard>
              ))}

              {skills.map((tool) => {
                const certified = tool.level === "certified";
                return (
                  <BentoCard key={tool.name} className="lab-plate" innerClassName="flex items-center justify-between gap-3 px-4 py-3.5">
                    <div className="min-w-0">
                      <p className="truncate font-display text-[15px] font-bold uppercase tracking-[-0.01em] text-titanium">
                        {tool.name}
                      </p>
                      <p className="telemetry mt-1 text-ash">{tool.domain}</p>
                    </div>
                    <span
                      className={cn(
                        "telemetry inline-flex shrink-0 items-center gap-1.5 rounded-full px-2.5 py-1 text-[0.6rem]",
                        certified ? "bg-amber text-obsidian" : "border border-titanium/12 text-fog",
                      )}
                    >
                      {certified ? <BadgeCheck size={12} aria-hidden="true" /> : null}
                      {tool.level.toUpperCase()}
                    </span>
                  </BentoCard>
                );
              })}
            </GlowGroup>
            </div>
          </div>

          {/* ── Project cards ─────────────────────────────────────────── */}
          <GlowGroup
            className="lab-scroller mt-12 flex snap-x snap-mandatory gap-4 overflow-x-auto px-5 pb-6 md:px-10 lg:contents"
            reach={200}
          >
            {projects.map((project, index) => (
              <ProjectCard
                key={project.slug}
                project={project}
                code={`PRJ-${pad(index + 1)}`}
                total={projects.length}
                open={openId === project.slug}
                onToggle={() => setOpenId((current) => (current === project.slug ? null : project.slug))}
              />
            ))}
          </GlowGroup>

          {/* ── Outro panel ───────────────────────────────────────────── */}
          <div className="lab-outro hidden shrink-0 flex-col items-start gap-5 pl-6 lg:flex lg:w-[34vw]">
            <GearPairGlyph className="w-40" />
            <p className="telemetry text-ash">END OF SHEET 02</p>
            <p className="font-display text-[clamp(2rem,3.6vw,3.6rem)] font-extrabold uppercase leading-[0.92] tracking-[-0.03em] text-titanium">
              Next:
              <br />
              <span className="text-outline">{next.title.split(" & ")[0]}</span>
            </p>
            <p className="telemetry flex items-center gap-2 text-amber">
              SEC {"//"} {next.code} <ArrowDown size={13} aria-hidden="true" />
            </p>
          </div>
        </div>

        {/* ── Travel HUD ──────────────────────────────────────────────── */}
        <div className="telemetry pointer-events-none absolute inset-x-10 bottom-7 hidden items-center gap-5 text-ash lg:flex" aria-hidden="true">
          <span>
            <span className="text-amber">SEC {"//"} 02</span> · TRAVEL
          </span>
          <span className="relative h-px flex-1 bg-titanium/10">
            <span className="lab-progress absolute inset-0 origin-left bg-amber" style={{ transform: "scaleX(0)" }} />
            <span className="ruler-x absolute inset-x-0 -top-2 h-2 opacity-50" />
          </span>
          <span>
            PRJ <span className="lab-count text-titanium">00</span> / {pad(projects.length)}
          </span>
        </div>
      </div>
    </section>
  );
}
