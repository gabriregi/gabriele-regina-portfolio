import { ArrowDown, ArrowUpRight } from "lucide-react";

import type { Profile } from "@/lib/content.server";

import { ExternalLink } from "../ExternalLink";
import { ImageSlot } from "../ImageSlot";

export function Hero({ profile }: { profile: Profile }) {
  return (
    <section aria-label="Introduction" className="mx-auto max-w-6xl px-5 pb-20 pt-14 md:px-8 md:pb-28 md:pt-24">
      <div className="grid gap-12 md:grid-cols-12 md:gap-10">
        <div className="flex flex-col md:col-span-7">
          <p className="label">
            {profile.location} <span className="text-faint">/</span> {profile.origin}
          </p>
          <h1 className="mt-6 text-[clamp(3rem,10vw,7.5rem)] font-semibold leading-[0.9] tracking-[-0.05em]">
            {profile.name.split(" ").map((part) => (
              <span key={part} className="block">
                {part}
              </span>
            ))}
          </h1>
          <ul className="mt-8 flex flex-wrap gap-x-3 gap-y-1 text-lg text-fg md:text-xl">
            {profile.roles.map((role, index) => (
              <li key={role} className="flex items-center gap-3">
                {index > 0 ? <span className="text-faint" aria-hidden="true">/</span> : null}
                {role}
              </li>
            ))}
          </ul>
          <p className="mt-6 max-w-xl leading-relaxed text-muted">{profile.bio}</p>

          <div className="mt-10 flex flex-wrap gap-3 md:mt-auto md:pt-10">
            {profile.linkedin ? (
              <ExternalLink
                href={profile.linkedin}
                className="inline-flex h-12 items-center gap-2 rounded-full bg-fg px-6 text-sm font-medium text-bg transition-opacity hover:opacity-85"
              >
                Connect on LinkedIn <ArrowUpRight size={15} aria-hidden="true" />
              </ExternalLink>
            ) : null}
            <a
              href="#projects"
              className="inline-flex h-12 items-center gap-2 rounded-full border border-line-strong px-6 text-sm font-medium transition-colors hover:border-fg"
            >
              View projects <ArrowDown size={15} aria-hidden="true" />
            </a>
          </div>
        </div>

        <div className="md:col-span-5">
          <ImageSlot
            image={profile.portrait.image}
            hint={profile.portrait.hint}
            alt={`Portrait of ${profile.name}`}
            aspect="4 / 5"
            sizes="(min-width: 768px) 40vw, 100vw"
            priority
          />
          {profile.status ? (
            <p className="mt-4 flex items-center gap-3 text-sm text-muted">
              <span className="pulse" aria-hidden="true" />
              {profile.status}
            </p>
          ) : null}
        </div>
      </div>
    </section>
  );
}
