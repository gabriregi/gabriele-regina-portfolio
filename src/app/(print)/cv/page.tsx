import type { Metadata } from "next";
import Link from "next/link";
import type { ReactNode } from "react";

import {
  ARENA,
  BASE_LOCATION,
  CAREER,
  HERO,
  LAB,
  LINKEDIN_DISPLAY,
  PROJECTS,
  SITE,
  SOCIAL_LINKS,
  SONIC,
} from "@/data/portfolio";

import { PrintButton } from "./PrintButton";

export const metadata: Metadata = {
  title: "Curriculum Vitae",
  description: `Curriculum vitae of ${SITE.name}.`,
  robots: { index: false, follow: true },
};

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="break-inside-avoid">
      <h2 className="mb-1.5 flex items-center gap-2 font-mono text-[8pt] font-semibold uppercase tracking-[0.18em] text-copper">
        {title}
        <span className="h-px flex-1 bg-zinc-300" aria-hidden="true" />
      </h2>
      {children}
    </section>
  );
}

/**
 * Print-ready CV generated from the same data as the site (src/data/portfolio.ts).
 * `npm run cv:pdf` prints this page to /public/cv/Gabriele-Regina-CV.pdf — or
 * simply replace that PDF with your own document.
 */
export default function CvPage() {
  const certified = LAB.toolchain.filter((tool) => tool.level === "CERTIFIED");
  const experienced = LAB.toolchain.filter((tool) => tool.level !== "CERTIFIED");
  const contact = [
    BASE_LOCATION.label,
    LINKEDIN_DISPLAY,
    SOCIAL_LINKS.email,
    SOCIAL_LINKS.github?.replace(/^https?:\/\/(www\.)?/, ""),
  ].filter(Boolean);

  return (
    <div className="min-h-screen bg-zinc-200 py-8 font-sans text-zinc-900 print:bg-white print:py-0">
      <style>{`@page{size:A4;margin:0}html{background:#e4e4e7;color-scheme:light}@media print{html{background:#fff}}`}</style>

      <div className="mx-auto mb-4 flex w-[210mm] max-w-full items-center justify-between px-4 print:hidden">
        <Link href="/" className="font-mono text-[11px] uppercase tracking-[0.14em] text-zinc-600 hover:text-zinc-900">
          ← Back to portfolio
        </Link>
        <PrintButton />
      </div>

      <main className="mx-auto min-h-[296mm] w-[210mm] max-w-full bg-white px-[13mm] py-[10mm] text-[8.8pt] leading-[1.36] shadow-xl print:shadow-none">
        <header className="border-b-2 border-zinc-900 pb-3">
          <h1 className="font-display text-[27pt] font-extrabold uppercase leading-[0.9] tracking-[-0.03em]">{SITE.name}</h1>
          <p className="mt-2 font-mono text-[8.5pt] font-medium uppercase tracking-[0.12em] text-copper">
            {HERO.tagline.join("  ·  ")}
          </p>
          <p className="mt-1.5 font-mono text-[8pt] text-zinc-600">{contact.join("   |   ")}</p>
        </header>

        <div className="mt-3 grid grid-cols-[1.62fr_1fr] gap-x-7">
          <div className="space-y-3">
            <Section title="Profile">
              <p>{HERO.bio}</p>
              <p className="mt-1.5 font-mono text-[8pt] font-medium uppercase tracking-[0.06em] text-zinc-700">
                Status: {SITE.status}
              </p>
            </Section>

            <Section title="Experience">
              <ul className="space-y-1.5">
                {CAREER.map((entry) => (
                  <li key={entry.id} className="break-inside-avoid">
                    <div className="flex items-baseline justify-between gap-3">
                      <h3 className="font-semibold">
                        {entry.role} <span className="font-normal text-zinc-600">— {entry.company}</span>
                      </h3>
                      <span className="shrink-0 font-mono text-[7.6pt] uppercase tracking-[0.06em] text-zinc-600">
                        {entry.period}
                      </span>
                    </div>
                    <p className="font-mono text-[7.6pt] uppercase tracking-[0.06em] text-zinc-500">{entry.location}</p>
                    <p className="mt-0.5">{entry.summary}</p>
                  </li>
                ))}
              </ul>
            </Section>

            <Section title="Engineering projects">
              <ul className="space-y-1.5">
                {PROJECTS.map((project) => (
                  <li key={project.id} className="break-inside-avoid">
                    <h3 className="font-semibold">
                      {project.title}
                      {project.role ? <span className="font-normal text-zinc-600"> — {project.role}</span> : null}
                    </h3>
                    <p className="font-mono text-[7.6pt] uppercase tracking-[0.06em] text-zinc-500">{project.context}</p>
                    <p className="mt-0.5">{project.summary}</p>
                  </li>
                ))}
              </ul>
            </Section>
          </div>

          <div className="space-y-3">
            <Section title="Education">
              <ul className="space-y-2">
                {LAB.education.map((edu) => (
                  <li key={edu.id}>
                    <h3 className="font-semibold">{edu.degree}</h3>
                    <p className="text-zinc-700">
                      {edu.school} — {edu.place}
                    </p>
                    <p className="font-mono text-[7.6pt] uppercase tracking-[0.05em] text-zinc-500">{edu.note}</p>
                  </li>
                ))}
              </ul>
            </Section>

            <Section title="Toolchain">
              <p className="font-mono text-[7.6pt] font-semibold uppercase tracking-[0.08em] text-zinc-500">Certified</p>
              <p className="font-medium">{certified.map((tool) => tool.name).join(" · ")}</p>
              <p className="mt-1.5 font-mono text-[7.6pt] font-semibold uppercase tracking-[0.08em] text-zinc-500">Experienced</p>
              <p>{experienced.map((tool) => tool.name).join(" · ")}</p>
            </Section>

            <Section title="Combat sports">
              <ul className="space-y-1">
                <li className="font-semibold">
                  {ARENA.headline.join(" ")} <span className="font-normal text-zinc-600">— {ARENA.headlineNote}</span>
                </li>
                {ARENA.stats.map((stat) => (
                  <li key={stat.id}>
                    <span className="font-semibold">
                      {stat.value}
                      {stat.suffix.toLowerCase()}
                    </span>{" "}
                    <span>{stat.plain}</span>
                    <span className="text-zinc-600"> — {stat.detail}</span>
                  </li>
                ))}
                <li>
                  <span className="font-semibold">Black belt</span> — {ARENA.rank.detail}
                </li>
                <li className="text-zinc-700">
                  Active with {ARENA.camp.teams.map((team) => team.replace(/\b(\w)(\w*)/g, (_, a: string, b: string) => a + b.toLowerCase())).join(" / ")},{" "}
                  Eindhoven · {ARENA.training.detail.toLowerCase()}
                </li>
              </ul>
            </Section>

            <Section title="Music">
              <p>
                <span className="font-semibold">{SONIC.trumpet.years} years of trumpet</span> — {SONIC.trumpet.detail}
              </p>
            </Section>
          </div>
        </div>

        <footer className="mt-4 border-t border-zinc-300 pt-2 font-mono text-[7pt] uppercase tracking-[0.1em] text-zinc-400">
          Generated from portfolio data · {LINKEDIN_DISPLAY}
        </footer>
      </main>
    </div>
  );
}
