"use client";

import { ArrowUpRight, Menu, X } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";

import { cn } from "@/lib/cn";

import { ExternalLink } from "./ExternalLink";
import { ThemeToggle } from "./ThemeToggle";

const LINKS = [
  { href: "/#projects", label: "Projects" },
  { href: "/#experience", label: "Experience" },
  { href: "/#martial-arts", label: "Martial arts" },
  { href: "/#travel", label: "Travel" },
  { href: "/photography", label: "Photography" },
  { href: "/#music", label: "Music" },
] as const;

export function Nav({ name, linkedin }: { name: string; linkedin: string | null }) {
  const [open, setOpen] = useState(false);
  const pathname = usePathname();

  // Close the mobile menu on navigation and on Escape.
  useEffect(() => {
    if (!open) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") setOpen(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  return (
    <header className="sticky top-0 z-40 border-b border-line bg-bg/85 backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-6 px-5 md:px-8">
        <Link href="/" className="text-sm font-semibold tracking-[-0.01em]" onClick={() => setOpen(false)}>
          {name}
        </Link>

        <nav aria-label="Main" className="hidden lg:block">
          <ul className="flex items-center gap-7 text-sm text-muted">
            {LINKS.map((link) => (
              <li key={link.href}>
                <Link
                  href={link.href}
                  aria-current={pathname === link.href ? "page" : undefined}
                  className={cn("link transition-colors hover:text-fg", pathname === link.href && "text-fg")}
                >
                  {link.label}
                </Link>
              </li>
            ))}
          </ul>
        </nav>

        <div className="flex items-center gap-2">
          {linkedin ? (
            <ExternalLink
              href={linkedin}
              className="hidden h-9 items-center gap-1.5 rounded-full bg-fg px-4 text-sm font-medium text-bg transition-opacity hover:opacity-85 sm:inline-flex"
            >
              LinkedIn <ArrowUpRight size={14} aria-hidden="true" />
            </ExternalLink>
          ) : null}
          <ThemeToggle />
          <button
            type="button"
            onClick={() => setOpen((value) => !value)}
            aria-expanded={open}
            aria-controls="mobile-nav"
            aria-label={open ? "Close menu" : "Open menu"}
            className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-line lg:hidden"
          >
            {open ? <X size={16} aria-hidden="true" /> : <Menu size={16} aria-hidden="true" />}
          </button>
        </div>
      </div>

      <nav
        id="mobile-nav"
        aria-label="Main (mobile)"
        hidden={!open}
        className="border-t border-line bg-bg px-5 pb-6 pt-2 lg:hidden"
      >
        <ul>
          {LINKS.map((link) => (
            <li key={link.href} className="border-b border-line">
              <Link href={link.href} onClick={() => setOpen(false)} className="block py-3 text-lg">
                {link.label}
              </Link>
            </li>
          ))}
        </ul>
        {linkedin ? (
          <ExternalLink
            href={linkedin}
            className="mt-5 inline-flex h-11 w-full items-center justify-center gap-1.5 rounded-full bg-fg text-sm font-medium text-bg"
          >
            Connect on LinkedIn <ArrowUpRight size={14} aria-hidden="true" />
          </ExternalLink>
        ) : null}
      </nav>
    </header>
  );
}
