import { ArrowUpRight, Plus } from "lucide-react";

import type { Project } from "@/lib/content.server";

import { ExternalLink } from "../ExternalLink";
import { ImageSlot } from "../ImageSlot";
import { Section } from "../Section";

export function Projects({ projects, intro }: { projects: Project[]; intro: string }) {
  return (
    <Section id="projects" index="01 — Engineering" title="Projects" intro={intro}>
      <ul className="grid gap-x-8 gap-y-16 md:grid-cols-2">
        {projects.map((project) => (
          <li key={project.slug} className="group flex flex-col">
            <ImageSlot
              image={project.cover.image}
              hint={project.cover.hint}
              alt={project.title}
              aspect="16 / 10"
              sizes="(min-width: 768px) 36vw, 100vw"
            />
            <p className="label mt-5">{project.context}</p>
            <h3 className="mt-2 text-xl font-medium tracking-[-0.02em]">{project.title}</h3>
            {project.role ? <p className="mt-1 text-sm text-fg">{project.role}</p> : null}
            <p className="mt-3 leading-relaxed text-muted">{project.summary}</p>

            <ul className="mt-4 flex flex-wrap gap-1.5" aria-label="Tags">
              {project.tags.map((tag) => (
                <li key={tag} className="rounded-full border border-line px-2.5 py-0.5 text-xs text-muted">
                  {tag}
                </li>
              ))}
            </ul>

            {project.details.length > 0 ? (
              <details className="group/details mt-5 border-t border-line">
                <summary className="flex cursor-pointer list-none items-center justify-between py-3 text-sm [&::-webkit-details-marker]:hidden">
                  Technical details
                  <Plus size={14} aria-hidden="true" className="transition-transform duration-300 group-open/details:rotate-45" />
                </summary>
                <dl className="pb-2">
                  {project.details.map((detail) => (
                    <div key={detail.label} className="grid grid-cols-[8.5rem_1fr] gap-4 border-t border-line py-2.5 text-sm">
                      <dt className="text-muted">{detail.label}</dt>
                      <dd>{detail.value}</dd>
                    </div>
                  ))}
                </dl>
              </details>
            ) : null}

            {project.links.length > 0 ? (
              <ul className="mt-4 flex flex-wrap gap-4 text-sm">
                {project.links
                  .filter((link): link is { label: string; url: string } => Boolean(link.url))
                  .map((link) => (
                    <li key={link.url}>
                      <ExternalLink href={link.url} className="link inline-flex items-center gap-1">
                        {link.label} <ArrowUpRight size={13} aria-hidden="true" />
                      </ExternalLink>
                    </li>
                  ))}
              </ul>
            ) : null}
          </li>
        ))}
      </ul>
    </Section>
  );
}
