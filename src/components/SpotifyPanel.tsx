"use client";

import { ArrowUpRight } from "lucide-react";
import { useEffect, useState } from "react";

import { cn, pad } from "@/lib/math";
import type { SpotifyArtist, SpotifyData, SpotifyTrack, TimeRange } from "@/lib/spotify.server";

import { BentoCard } from "./ui/Bento";

const RANGES: ReadonlyArray<{ id: TimeRange; label: string }> = [
  { id: "short_term", label: "4 WEEKS" },
  { id: "medium_term", label: "6 MONTHS" },
];

/**
 * Polls /api/spotify (CDN-cached for 60 s) every minute while the tab is visible.
 * Returns `null` until the first response arrives.
 */
export function useSpotify(range: TimeRange): SpotifyData | null {
  const [data, setData] = useState<SpotifyData | null>(null);

  useEffect(() => {
    let alive = true;
    const load = async () => {
      if (document.visibilityState !== "visible") return;
      try {
        const response = await fetch(`/api/spotify?range=${range}`);
        const json = (await response.json()) as SpotifyData;
        if (alive) setData(json);
      } catch {
        if (alive) setData((current) => current ?? { configured: true, range, nowPlaying: null, recent: null, topTracks: [], topArtists: [], error: "offline" });
      }
    };
    void load();
    const id = window.setInterval(load, 60_000);
    document.addEventListener("visibilitychange", load);
    return () => {
      alive = false;
      window.clearInterval(id);
      document.removeEventListener("visibilitychange", load);
    };
  }, [range]);

  return data;
}

const relative = new Intl.RelativeTimeFormat("en", { numeric: "auto" });
function timeAgo(iso: string): string {
  const seconds = Math.round((new Date(iso).getTime() - Date.now()) / 1000);
  for (const [unit, size] of [["day", 86400], ["hour", 3600], ["minute", 60]] as const) {
    if (Math.abs(seconds) >= size) return relative.format(Math.round(seconds / size), unit);
  }
  return "just now";
}

/** The track shown on the deck: live track first, then the last played one. */
export function deckTrack(data: SpotifyData | null): SpotifyTrack | null {
  return data?.nowPlaying?.track ?? data?.recent?.track ?? null;
}

/* Spotify CDN artwork — plain <img> avoids image-optimizer remote config. */
function Art({ src, round = false, size }: { src: string | null; round?: boolean; size: number }) {
  return src ? (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={src}
      alt=""
      width={size}
      height={size}
      loading="lazy"
      className={cn("shrink-0 border border-titanium/10 object-cover", round ? "rounded-full" : "rounded-md")}
      style={{ width: size, height: size }}
    />
  ) : (
    <span className={cn("block shrink-0 border border-titanium/10 bg-ink", round ? "rounded-full" : "rounded-md")} style={{ width: size, height: size }} />
  );
}

function Row({ index, href, art, title, sub, round }: { index: number; href: string; art: string | null; title: string; sub?: string; round?: boolean }) {
  return (
    <li>
      <a href={href} target="_blank" rel="noopener noreferrer" data-cursor="SPOTIFY" className="group flex items-center gap-3 border-b border-titanium/[0.07] py-2.5">
        <span className="telemetry w-6 shrink-0 text-steel group-hover:text-amber">{pad(index + 1)}</span>
        <Art src={art} size={38} round={round} />
        <span className="min-w-0 flex-1">
          <span className="block truncate text-sm font-medium text-titanium">{title}</span>
          {sub ? <span className="telemetry block truncate text-ash">{sub}</span> : null}
        </span>
        <ArrowUpRight size={13} aria-hidden="true" className="shrink-0 text-steel transition-colors group-hover:text-amber" />
      </a>
    </li>
  );
}

interface SpotifyPanelProps {
  data: SpotifyData;
  range: TimeRange;
  onRange: (range: TimeRange) => void;
}

/** Live listening read-out: now playing / last played + top 5 tracks and artists. */
export function SpotifyPanel({ data, range, onRange }: SpotifyPanelProps) {
  const track = deckTrack(data);
  const live = Boolean(data.nowPlaying?.isPlaying);

  return (
    <BentoCard className="sonic-card lg:col-span-12" innerClassName="grid gap-px bg-titanium/[0.06] lg:grid-cols-[1.1fr_1fr_1fr]">
      {/* Signal */}
      <div className="flex flex-col justify-between gap-6 bg-ink p-5 md:p-7">
        <p className="telemetry flex items-center gap-2.5 text-ash" aria-live="polite">
          {live ? <span className="live-dot" aria-hidden="true" /> : <span className="h-1.5 w-1.5 rounded-full bg-steel" aria-hidden="true" />}
          <span className="text-amber">SPOTIFY</span> {"//"}{" "}
          {live ? "ON AIR" : data.recent ? `LAST PLAYED · ${timeAgo(data.recent.playedAt).toUpperCase()}` : "IDLE"}
        </p>
        {track ? (
          <a href={track.url} target="_blank" rel="noopener noreferrer" data-cursor="SPOTIFY" className="group flex items-center gap-4">
            <Art src={track.image} size={84} />
            <span className="min-w-0">
              <span className="block truncate font-display text-xl font-bold uppercase leading-tight tracking-[-0.02em] text-titanium group-hover:text-amber">
                {track.title}
              </span>
              <span className="mt-1 block truncate text-sm text-fog">{track.artists}</span>
              <span className="telemetry mt-1 block truncate text-ash">{track.album}</span>
            </span>
          </a>
        ) : (
          <p className="text-sm text-fog">{data.error ? "Spotify is unreachable right now — retrying every minute." : "Nothing played recently."}</p>
        )}
        <div className="flex items-center justify-between gap-3">
          <span className="telemetry text-ash">TOP 5 · WINDOW</span>
          <div className="flex rounded-full border border-titanium/12 p-0.5" role="group" aria-label="Listening time range">
            {RANGES.map((option) => (
              <button
                key={option.id}
                type="button"
                onClick={() => onRange(option.id)}
                aria-pressed={range === option.id}
                data-cursor="RANGE"
                className={cn(
                  "telemetry rounded-full px-3 py-1.5 transition-colors",
                  range === option.id ? "bg-amber font-semibold text-obsidian" : "text-ash hover:text-titanium",
                )}
              >
                {option.label}
              </button>
            ))}
          </div>
        </div>
      </div>

      <div className="bg-ink p-5 md:p-7">
        <p className="telemetry mb-2 text-ash">
          <span className="text-amber">TRK</span> {"//"} TOP TRACKS
        </p>
        <ol>
          {data.topTracks.map((item: SpotifyTrack, index) => (
            <Row key={item.url} index={index} href={item.url} art={item.image} title={item.title} sub={item.artists} />
          ))}
        </ol>
      </div>

      <div className="bg-ink p-5 md:p-7">
        <p className="telemetry mb-2 text-ash">
          <span className="text-amber">ART</span> {"//"} TOP ARTISTS
        </p>
        <ol>
          {data.topArtists.map((item: SpotifyArtist, index) => (
            <Row key={item.url} index={index} href={item.url} art={item.image} title={item.name} round />
          ))}
        </ol>
      </div>
    </BentoCard>
  );
}
