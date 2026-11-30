import { ArrowUpRight } from "lucide-react";

import type { getEducation, getExperience, Profile } from "@/lib/content.server";

import { ExternalLink } from "../ExternalLink";
import { Section } from "../Section";

interface ExperienceProps {
  profile: Profile;
  experience: Awaited<ReturnType<typeof getExperience>>;
  education: Awaited<ReturnType<typeof getEducation>>;
}

function Row({ period, title, meta, body }: { period: string; title: string; meta: string; body?: string }) {
  return (
    <li className="grid gap-2 border-b border-line py-6 md:grid-cols-[10rem_1fr] md:gap-8">
      <p className="label pt-1">{period}</p>
      <div>
        <h4 className="text-lg font-medium tracking-[-0.01em]">{title}</h4>
        <p className="text-sm text-muted">{meta}</p>
        {body ? <p className="mt-3 max-w-2xl leading-relaxed text-muted">{body}</p> : null}
      </div>
    </li>
  );
}

export function Experience({ profile, experience, education }: ExperienceProps) {
  return (
    <Section
      id="experience"
      index="02 — Experience & education"
      title="Experience"
      aside={
        profile.linkedin ? (
          <ExternalLink href={profile.linkedin} className="link inline-flex items-center gap-1 text-sm text-muted hover:text-fg">
            Full record on LinkedIn <ArrowUpRight size={14} aria-hidden="true" />
          </ExternalLink>
        ) : null
      }
    >
      <ul className="border-t border-line">
        {experience.map((item) => (
          <Row
            key={item.slug}
            period={`${item.start} — ${item.end || "Present"}`}
            title={item.role}
            meta={`${item.company} · ${item.location}`}
            body={item.summary}
          />
        ))}
      </ul>

      <h3 className="mt-20 text-2xl font-semibold tracking-[-0.02em]">Education</h3>
      <ul className="mt-6 border-t border-line">
        {education.map((item) => (
          <Row
            key={item.slug}
            period={item.status}
            title={item.degree}
            meta={`${item.school} · ${item.location}`}
            body={item.note}
          />
        ))}
      </ul>

      <h3 className="mt-20 text-2xl font-semibold tracking-[-0.02em]">Toolchain</h3>
      <ul className="mt-6 grid gap-px border border-line bg-line sm:grid-cols-2 lg:grid-cols-3">
        {profile.skills.map((skill) => (
          <li key={skill.name} className="flex items-center justify-between gap-4 bg-bg p-5">
            <div>
              <p className="font-medium">{skill.name}</p>
              <p className="text-sm text-muted">{skill.domain}</p>
            </div>
            {skill.level === "certified" ? (
              <span className="label rounded-full border border-fg px-2.5 py-1 !text-fg">Certified</span>
            ) : null}
          </li>
        ))}
      </ul>
    </Section>
  );
}
