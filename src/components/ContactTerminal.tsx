"use client";

import { ArrowUp, ArrowUpRight, Check, Copy, Download, Mail } from "lucide-react";
import { useEffect, useRef, useState, useSyncExternalStore, type ComponentType } from "react";

import { BASE_LOCATION, CONTACT } from "@/data/portfolio";
import { EASE, gsap, MQ, useGSAP } from "@/lib/gsap";
import { cn } from "@/lib/math";
import { scrollToTarget } from "@/lib/scroll";

import { BentoCard, GlowGroup } from "./ui/Bento";
import { GithubIcon, InstagramIcon, LinkedinIcon } from "./ui/BrandIcons";
import { MagneticButton } from "./ui/MagneticButton";
import { SectionHeading } from "./ui/SectionHeading";

/* ── Live Eindhoven clock (hydration-safe external store, 1 Hz) ──────────── */
const clockFormat = new Intl.DateTimeFormat("en-GB", {
  timeZone: BASE_LOCATION.timeZone,
  hour: "2-digit",
  minute: "2-digit",
  second: "2-digit",
  hour12: false,
  timeZoneName: "short",
});

const subscribeClock = (onTick: () => void) => {
  const id = window.setInterval(onTick, 1000);
  return () => window.clearInterval(id);
};
const readClock = () => clockFormat.format(new Date());
const CLOCK_PLACEHOLDER = "--:--:-- CET";

function EindhovenClock({ className }: { className?: string }) {
  const time = useSyncExternalStore(subscribeClock, readClock, () => CLOCK_PLACEHOLDER);
  return (
    <time className={cn("tabular-nums", className)} aria-label={`Local time in Eindhoven: ${time}`} suppressHydrationWarning>
      {time}
    </time>
  );
}

/* ── Channels ────────────────────────────────────────────────────────────── */
interface Channel {
  id: string;
  label: string;
  href: string | null;
  icon: ComponentType<{ size?: number }>;
  external: boolean;
}

export interface ContactLinks {
  linkedin: string | null;
  github: string | null;
  instagram: string | null;
  email: string | null;
}

/** Channels come from the CMS profile (/keystatic → Profile & Bio). */
function channelsFor(links: ContactLinks): Channel[] {
  return [
    { id: "linkedin", label: "LINKEDIN", href: links.linkedin, icon: LinkedinIcon, external: true },
    { id: "github", label: "GITHUB", href: links.github, icon: GithubIcon, external: true },
    { id: "email", label: "EMAIL", href: links.email ? `mailto:${links.email}` : null, icon: Mail, external: false },
    { id: "instagram", label: "INSTAGRAM", href: links.instagram, icon: InstagramIcon, external: true },
  ];
}

function PendingChip({ label, icon: Icon }: { label: string; icon: ComponentType<{ size?: number }> }) {
  return (
    <span
      aria-disabled="true"
      title="Not configured yet — add it in /keystatic → Profile & Bio"
      className="telemetry inline-flex h-12 items-center gap-2.5 rounded-full border border-dashed border-titanium/12 px-5 text-steel"
    >
      <Icon size={15} />
      {label}
      <span className="text-[0.55rem] text-ash">PENDING</span>
    </span>
  );
}

function Prompt() {
  return (
    <span className="select-none text-amber" aria-hidden="true">
      {CONTACT.prompt}
      <span className="text-ash">:~$</span>{" "}
    </span>
  );
}

/**
 * SEC // 07 — terminal-style contact footer with the featured LinkedIn card.
 * `cv` is resolved on the server: the download trigger only becomes a link
 * when the PDF really exists in /public.
 */
interface ContactTerminalProps {
  cv: string | null;
  name: string;
  status: string;
  links: ContactLinks;
}

export default function ContactTerminal({ cv, name, status, links }: ContactTerminalProps) {
  const channels = channelsFor(links);
  const linkedinDisplay = links.linkedin?.replace(/^https?:\/\/(www\.)?/, "").replace(/\/$/, "") ?? "";
  const root = useRef<HTMLElement>(null);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!copied) return;
    const id = window.setTimeout(() => setCopied(false), 2200);
    return () => window.clearTimeout(id);
  }, [copied]);

  const copyProfile = async () => {
    try {
      if (!links.linkedin) return;
      await navigator.clipboard.writeText(links.linkedin);
    } catch {
      // Clipboard API unavailable (insecure context / old browser): legacy path.
      const field = document.createElement("textarea");
      field.value = links.linkedin ?? "";
      field.setAttribute("readonly", "");
      field.style.position = "fixed";
      field.style.opacity = "0";
      document.body.appendChild(field);
      field.select();
      document.execCommand("copy");
      field.remove();
    }
    setCopied(true);
  };

  useGSAP(
    () => {
      const mm = gsap.matchMedia();

      mm.add(MQ.motion, () => {
        // Type each command, then reveal its output.
        const commands = gsap.utils.toArray<HTMLElement>(".term-cmd");
        const outputs = gsap.utils.toArray<HTMLElement>(".term-out");
        const texts = commands.map((el) => el.textContent ?? "");
        commands.forEach((el) => {
          el.textContent = "";
        });
        gsap.set(outputs, { opacity: 0, y: 6 });
        gsap.set(".term-prompt", { opacity: 0 });

        const tl = gsap.timeline({ scrollTrigger: { trigger: ".term-body", start: "top 78%", once: true } });
        commands.forEach((el, index) => {
          const text = texts[index];
          const counter = { n: 0 };
          const prompt = el.closest(".term-line")?.querySelector(".term-prompt") ?? null;
          if (prompt) tl.to(prompt, { opacity: 1, duration: 0.01 });
          tl.to(counter, {
            n: text.length,
            duration: Math.max(0.25, text.length * 0.035),
            ease: "none",
            onUpdate: () => {
              el.textContent = text.slice(0, Math.round(counter.n));
            },
          });
          if (outputs[index]) tl.to(outputs[index], { opacity: 1, y: 0, duration: 0.45, ease: EASE.out }, "+=0.12");
        });

        gsap.from(".contact-card", {
          opacity: 0,
          y: 56,
          duration: 1,
          ease: EASE.out,
          stagger: 0.1,
          scrollTrigger: { trigger: ".contact-grid", start: "top 82%", once: true },
        });

        gsap.fromTo(
          ".contact-wordmark",
          { yPercent: 38, opacity: 0.2 },
          {
            yPercent: 0,
            opacity: 1,
            ease: "none",
            scrollTrigger: { trigger: ".contact-wordmark", start: "top bottom", end: "bottom bottom", scrub: true },
          },
        );
      });
    },
    { scope: root },
  );

  const year = process.env.NEXT_PUBLIC_BUILD_YEAR ?? "2026";

  return (
    <footer id="contact" ref={root} className="relative overflow-hidden px-5 pt-32 md:px-10 lg:pt-44" aria-labelledby="contact-title">
      <div className="mx-auto max-w-[1480px]">
        <SectionHeading id="contact-title" section="contact" lines={CONTACT.headline} outlineLine={1} />

        <GlowGroup className="contact-grid mt-14 grid gap-3 lg:mt-20 lg:grid-cols-[1.3fr_1fr]">
          {/* ── Terminal ─────────────────────────────────────────────── */}
          <BentoCard className="contact-card" innerClassName="terminal-scan relative flex h-full flex-col overflow-hidden">
            <header className="telemetry flex items-center justify-between gap-4 border-b border-titanium/[0.08] px-5 py-3.5 text-ash">
              <span className="flex items-center gap-3">
                <span className="flex gap-1.5" aria-hidden="true">
                  <span className="h-2.5 w-2.5 rounded-full bg-amber" />
                  <span className="h-2.5 w-2.5 rounded-full bg-steel" />
                  <span className="h-2.5 w-2.5 rounded-full bg-graphite" />
                </span>
                <span className="hidden normal-case sm:inline">{CONTACT.prompt}: ~/contact</span>
              </span>
              <span className="flex items-center gap-2 text-fog">
                <span className="hidden sm:inline">EINDHOVEN</span>
                <EindhovenClock className="whitespace-nowrap text-titanium" />
              </span>
            </header>

            <div className="term-body flex-1 space-y-4 px-5 py-6 font-mono text-[13px] leading-relaxed md:text-sm">
              {CONTACT.lines.map((line) => (
                <div key={line.cmd} className="term-line">
                  <p className="text-titanium">
                    <span className="term-prompt">
                      <Prompt />
                    </span>
                    <span className="term-cmd">{line.cmd}</span>
                  </p>
                  <p className={cn("term-out mt-1 pl-0 text-fog", line.cmd.includes("status") && "flex items-start gap-2.5 text-amber")}>
                    {line.cmd.includes("status") && <span className="live-dot mt-[0.45em] shrink-0" aria-hidden="true" />}
                    <span>{line.cmd.includes("status") ? `STATUS: ${status.toUpperCase()}` : line.out}</span>
                  </p>
                </div>
              ))}

              <div className="term-line">
                <p className="text-titanium">
                  <span className="term-prompt">
                    <Prompt />
                  </span>
                  <span className="term-cmd">open --channels</span>
                </p>
                <div className="term-out mt-3 flex flex-wrap gap-2.5">
                  {channels.map((channel) =>
                    channel.href ? (
                      <MagneticButton
                        key={channel.id}
                        variant={channel.id === "linkedin" ? "primary" : "outline"}
                        href={channel.href}
                        external={channel.external}
                        cursorLabel={channel.label}
                        strength={0.4}
                      >
                        <channel.icon size={15} />
                        {channel.label}
                        {channel.external && <ArrowUpRight size={13} aria-hidden="true" />}
                      </MagneticButton>
                    ) : (
                      <PendingChip key={channel.id} label={channel.label} icon={channel.icon} />
                    ),
                  )}
                </div>
              </div>

              <div className="term-line">
                <p className="text-titanium">
                  <span className="term-prompt">
                    <Prompt />
                  </span>
                  <span className="term-cmd">curl -O gabriele-regina-cv.pdf</span>
                </p>
                <div className="term-out mt-3">
                  {cv ? (
                    <MagneticButton variant="glass" href={cv} download cursorLabel="DOWNLOAD" strength={0.4}>
                      <Download size={15} aria-hidden="true" />
                      DOWNLOAD CV — PDF
                    </MagneticButton>
                  ) : (
                    <PendingChip label="CV" icon={Download} />
                  )}
                </div>
              </div>

              <p className="text-titanium" aria-hidden="true">
                <Prompt />
                <span className="caret inline-block h-[1.05em] w-[0.55em] translate-y-[0.18em] bg-amber" />
              </p>
            </div>
          </BentoCard>

          {/* ── Featured LinkedIn network card ───────────────────────── */}
          <div className="contact-card sheen group relative flex flex-col justify-between overflow-hidden rounded-[14px] bg-titanium p-6 text-obsidian md:p-8">
            <div
              className="pointer-events-none absolute -right-16 -top-16 h-64 w-64 rounded-full border-[28px] border-obsidian/[0.06]"
              aria-hidden="true"
            />
            <div>
              <div className="telemetry flex items-center justify-between text-obsidian/60">
                <span className="flex items-center gap-2.5 font-semibold text-obsidian">
                  <span className="inline-flex h-9 w-9 items-center justify-center rounded-md bg-obsidian text-amber">
                    <LinkedinIcon size={17} />
                  </span>
                  FEATURED NETWORK
                </span>
                <span>NODE 01</span>
              </div>

              <p className="mt-8 font-display text-[clamp(1.6rem,2.75vw,2.5rem)] font-extrabold uppercase leading-[0.94] tracking-[-0.04em]">
                Find the full
                <br />
                record on
                <br />
                LinkedIn
              </p>
              <p className="mt-5 break-all font-mono text-sm font-medium text-obsidian/80">{linkedinDisplay}</p>

              <p className="telemetry mt-6 flex items-start gap-2.5 border-y border-obsidian/15 py-3.5 font-semibold leading-relaxed text-obsidian">
                <span className="relative mt-[0.3em] inline-flex h-2 w-2 shrink-0">
                  <span className="absolute inset-0 animate-[ping-ring_1.6s_ease-out_infinite] rounded-full border border-copper" />
                  <span className="relative h-2 w-2 rounded-full bg-copper" />
                </span>
                <span>STATUS: {status.toUpperCase()}</span>
              </p>
            </div>

            <div className="mt-8 flex flex-wrap items-center gap-2.5">
              <MagneticButton variant="dark" href={links.linkedin ?? "#contact"} external={Boolean(links.linkedin)} cursorLabel="LAUNCH" className="px-7">
                LAUNCH PROFILE
                <ArrowUpRight size={15} strokeWidth={2.3} aria-hidden="true" />
              </MagneticButton>
              <button
                type="button"
                onClick={copyProfile}
                data-magnetic
                data-cursor={copied ? "COPIED" : "COPY URL"}
                className="telemetry inline-flex h-12 items-center gap-2.5 rounded-full border border-obsidian/25 px-5 font-semibold text-obsidian transition-colors duration-300 hover:bg-obsidian hover:text-titanium"
              >
                {copied ? <Check size={15} aria-hidden="true" /> : <Copy size={15} aria-hidden="true" />}
                <span aria-live="polite">{copied ? "URL COPIED" : "COPY PROFILE URL"}</span>
              </button>
            </div>
          </div>
        </GlowGroup>

        {/* ── Colophon ───────────────────────────────────────────────── */}
        <div className="telemetry mt-10 flex flex-col gap-4 border-t border-titanium/[0.08] pt-6 text-ash md:flex-row md:items-center md:justify-between">
          <span>
            © {year} {name.toUpperCase()}
          </span>
          <button
            type="button"
            onClick={() => scrollToTarget(0, { duration: 2.2 })}
            data-magnetic
            data-cursor="TOP"
            className="inline-flex items-center gap-2 self-start text-titanium transition-colors hover:text-amber md:self-auto"
          >
            BACK TO TOP <ArrowUp size={13} aria-hidden="true" />
          </button>
        </div>
      </div>

      <p
        className="contact-wordmark text-outline-dim pointer-events-none mt-10 select-none whitespace-nowrap text-center font-display text-[6.25vw] font-extrabold uppercase leading-[0.8] tracking-[-0.04em]"
        aria-hidden="true"
      >
        {name}
      </p>
    </footer>
  );
}
