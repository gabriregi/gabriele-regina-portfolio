import { ArrowUpRight, Mail } from "lucide-react";
import Link from "next/link";
import type { ComponentType } from "react";

import { socialLinks, type Profile, type SocialLink } from "@/lib/content.server";

import { ExternalLink } from "./ExternalLink";
import { GithubIcon, InstagramIcon, LinkedinIcon } from "./ui/BrandIcons";

const ICONS: Record<SocialLink["id"], ComponentType<{ size?: number }>> = {
  linkedin: LinkedinIcon,
  github: GithubIcon,
  instagram: InstagramIcon,
  email: Mail,
};

function LinkLabel({ link }: { link: SocialLink }) {
  const Icon = ICONS[link.id];
  return (
    <span className="flex items-center gap-3">
      <Icon size={16} />
      {link.label}
    </span>
  );
}

export function Footer({ profile }: { profile: Profile }) {
  const links = socialLinks(profile);
  const year = process.env.NEXT_PUBLIC_BUILD_YEAR ?? "";

  return (
    <footer id="contact" className="border-t border-line">
      <div className="mx-auto grid max-w-6xl gap-x-10 gap-y-12 px-5 py-20 md:grid-cols-12 md:px-8 md:py-28">
        <div className="md:col-span-3">
          <p className="label">Contact</p>
        </div>
        <div className="md:col-span-9">
          <h2 className="max-w-3xl text-3xl font-semibold tracking-[-0.03em] md:text-5xl">
            Let&rsquo;s build something precise.
          </h2>
          {profile.status ? (
            <p className="mt-5 flex items-center gap-3 text-muted">
              <span className="pulse" aria-hidden="true" />
              {profile.status}
            </p>
          ) : null}

          <div className="mt-10 flex flex-wrap gap-3">
            {profile.linkedin ? (
              <ExternalLink
                href={profile.linkedin}
                className="inline-flex h-12 items-center gap-2 rounded-full bg-fg px-6 text-sm font-medium text-bg transition-opacity hover:opacity-85"
              >
                Connect on LinkedIn <ArrowUpRight size={15} aria-hidden="true" />
              </ExternalLink>
            ) : null}
            <Link
              href="/cv"
              className="inline-flex h-12 items-center rounded-full border border-line-strong px-6 text-sm font-medium transition-colors hover:border-fg"
            >
              Curriculum vitae
            </Link>
          </div>

          <ul className="mt-16 grid border-l border-t border-line sm:grid-cols-2 lg:grid-cols-4">
            {links.map((link) => (
              <li key={link.id} className="border-b border-r border-line">
                {link.external ? (
                  <ExternalLink href={link.href} className="group flex items-center justify-between p-5 text-sm">
                    <LinkLabel link={link} />
                    <ArrowUpRight size={14} aria-hidden="true" className="text-faint transition-colors group-hover:text-fg" />
                  </ExternalLink>
                ) : (
                  <a href={link.href} className="group flex items-center justify-between p-5 text-sm">
                    <LinkLabel link={link} />
                    <ArrowUpRight size={14} aria-hidden="true" className="text-faint transition-colors group-hover:text-fg" />
                  </a>
                )}
              </li>
            ))}
          </ul>

          <div className="mt-16 flex flex-col justify-between gap-3 text-sm text-faint sm:flex-row">
            <span>
              © {year} {profile.name}
            </span>
            <span>{profile.location}</span>
          </div>
        </div>
      </div>
    </footer>
  );
}
