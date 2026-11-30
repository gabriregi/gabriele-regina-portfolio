import type { Metadata } from "next";
import Link from "next/link";
import type { ReactNode } from "react";

import { getEducation, getExperience, getMartialArts, getProfile, getProjects } from "@/lib/content.server";

import { PrintButton } from "./PrintButton";

export const metadata: Metadata = {
  title: "Curriculum Vitae",
  robots: { index: false, follow: true },
};

function Block({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="break-inside-avoid">
      <h2 className="mb-1.5 flex items-center gap-2 font-mono text-[8pt] font-semibold uppercase tracking-[0.16em] text-zinc-500">
        {title}
        <span className="h-px flex-1 bg-zinc-300" aria-hidden="true" />
      </h2>
      {children}
    </section>
  );
}

const display = (url: string | null) => url?.replace(/^https?:\/\/(www\.)?/, "").replace(/\/$/, "") ?? null;

/**
 * Print-ready CV built from the same Keystatic content as the site.
 * `npm run cv:pdf` prints it to /public/cv/Gabriele-Regina-CV.pdf.
 */
export default async function CvPage() {
  const [profile, experience, education, projects, martialArts] = await Promise.all([
    getProfile(),
    getExperience(),
    getEducation(),
    getProjects(),
    getMartialArts(),
  ]);
  const contact = [profile.location, display(profile.linkedin), profile.email || null, display(profile.github)].filter(Boolean);
  const certified = profile.skills.filter((skill) => skill.level === "certified");
  const experienced = profile.skills.filter((skill) => skill.level !== "certified");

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
          <h1 className="text-[26pt] font-semibold leading-none tracking-[-0.04em]">{profile.name}</h1>
          <p className="mt-2 text-[9.5pt] font-medium">{profile.roles.join("  ·  ")}</p>
          <p className="mt-1 font-mono text-[7.8pt] text-zinc-600">{contact.join("   |   ")}</p>
        </header>

        <div className="mt-3 grid grid-cols-[1.62fr_1fr] gap-x-7">
          <div className="space-y-3">
            <Block title="Profile">
              <p>{profile.bio}</p>
              {profile.status ? <p className="mt-1 font-medium">{profile.status}</p> : null}
            </Block>

            <Block title="Experience">
              <ul className="space-y-1.5">
                {experience.map((item) => (
                  <li key={item.slug} className="break-inside-avoid">
                    <div className="flex items-baseline justify-between gap-3">
                      <h3 className="font-semibold">
                        {item.role} <span className="font-normal text-zinc-600">— {item.company}</span>
                      </h3>
                      <span className="shrink-0 font-mono text-[7.4pt] text-zinc-600">
                        {item.end === item.start ? item.start : `${item.start} – ${item.end || "Present"}`}
                      </span>
                    </div>
                    <p className="font-mono text-[7.4pt] text-zinc-500">{item.location}</p>
                    <p className="mt-0.5">{item.summary}</p>
                  </li>
                ))}
              </ul>
            </Block>

            <Block title="Engineering projects">
              <ul className="space-y-1.5">
                {projects.map((project) => (
                  <li key={project.slug} className="break-inside-avoid">
                    <h3 className="font-semibold">
                      {project.title}
                      {project.role ? <span className="font-normal text-zinc-600"> — {project.role}</span> : null}
                    </h3>
                    <p className="font-mono text-[7.4pt] text-zinc-500">{project.context}</p>
                    <p className="mt-0.5">{project.summary}</p>
                  </li>
                ))}
              </ul>
            </Block>
          </div>

          <div className="space-y-3">
            <Block title="Education">
              <ul className="space-y-2">
                {education.map((item) => (
                  <li key={item.slug}>
                    <h3 className="font-semibold">{item.degree}</h3>
                    <p className="text-zinc-700">
                      {item.school} — {item.location}
                    </p>
                    <p className="font-mono text-[7.4pt] text-zinc-500">{item.note}</p>
                  </li>
                ))}
              </ul>
            </Block>

            <Block title="Toolchain">
              <p className="font-mono text-[7.4pt] font-semibold uppercase tracking-[0.08em] text-zinc-500">Certified</p>
              <p className="font-medium">{certified.map((skill) => skill.name).join(" · ")}</p>
              <p className="mt-1.5 font-mono text-[7.4pt] font-semibold uppercase tracking-[0.08em] text-zinc-500">Experienced</p>
              <p>{experienced.map((skill) => skill.name).join(" · ")}</p>
            </Block>

            <Block title="Kickboxing & Muay Thai">
              <ul className="space-y-1">
                {martialArts.map((item) => (
                  <li key={item.slug}>
                    <span className="font-semibold">{item.title}</span>
                    {item.subtitle ? <span className="text-zinc-600"> — {item.subtitle}</span> : null}
                  </li>
                ))}
              </ul>
            </Block>

            {profile.music ? (
              <Block title="Music">
                <p>{profile.music}</p>
              </Block>
            ) : null}
          </div>
        </div>

        <footer className="mt-4 border-t border-zinc-300 pt-2 font-mono text-[7pt] uppercase tracking-[0.1em] text-zinc-400">
          Generated from portfolio content{profile.linkedin ? ` · ${display(profile.linkedin)}` : ""}
        </footer>
      </main>
    </div>
  );
}
