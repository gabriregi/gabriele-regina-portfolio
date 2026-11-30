"use client";

import { ArrowUpRight } from "lucide-react";
import { useEffect, useState } from "react";

import { cn } from "@/lib/cn";
import type { SpotifyArtist, SpotifyData, SpotifyTrack, TimeRange } from "@/lib/spotify.server";

import { ExternalLink } from "./ExternalLink";

const RANGES: ReadonlyArray<{ id: TimeRange; label: string }> = [
  { id: "short_term", label: "Last 4 weeks" },
  { id: "medium_term", label: "Last 6 months" },
];

const relative = new Intl.RelativeTimeFormat("en", { numeric: "auto" });
function timeAgo(iso: string): string {
  const seconds = Math.round((new Date(iso).getTime() - Date.now()) / 1000);
  const steps: Array<[Intl.RelativeTimeFormatUnit, number]> = [
    ["day", 86400],
    ["hour", 3600],
    ["minute", 60],
  ];
  for (const [unit, size] of steps) {
    if (Math.abs(seconds) >= size) return relative.format(Math.round(seconds / size), unit);
  }
  return "just now";
}

/* Cover art comes from Spotify's CDN, so a plain <img> avoids image-optimizer config. */
function Cover({ src, alt, round = false, size = 48 }: { src: string | null; alt: string; round?: boolean; size?: number }) {
  return src ? (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={src}
      alt={alt}
      width={size}
      height={size}
      loading="lazy"
      className={cn("shrink-0 border border-line object-cover", round ? "rounded-full" : "rounded-sm")}
      style={{ width: size, height: size }}
    />
  ) : (
    <span className={cn("block shrink-0 border border-line bg-surface", round ? "rounded-full" : "rounded-sm")} style={{ width: size, height: size }} />
  );
}

function TrackRow({ track, index }: { track: SpotifyTrack; index: number }) {
  return (
    <li>
      <ExternalLink href={track.url} className="group flex items-center gap-4 border-b border-line py-3">
        <span className="label w-5 shrink-0">{String(index + 1).padStart(2, "0")}</span>
        <Cover src={track.image} alt="" size={40} />
        <span className="min-w-0 flex-1">
          <span className="block truncate text-sm font-medium group-hover:underline">{track.title}</span>
          <span className="block truncate text-sm text-muted">{track.artists}</span>
        </span>
        <ArrowUpRight size={14} aria-hidden="true" className="shrink-0 text-faint group-hover:text-fg" />
      </ExternalLink>
    </li>
  );
}

function ArtistRow({ artist, index }: { artist: SpotifyArtist; index: number }) {
  return (
    <li>
      <ExternalLink href={artist.url} className="group flex items-center gap-4 border-b border-line py-3">
        <span className="label w-5 shrink-0">{String(index + 1).padStart(2, "0")}</span>
        <Cover src={artist.image} alt="" size={40} round />
        <span className="min-w-0 flex-1 truncate text-sm font-medium group-hover:underline">{artist.name}</span>
        <ArrowUpRight size={14} aria-hidden="true" className="shrink-0 text-faint group-hover:text-fg" />
      </ExternalLink>
    </li>
  );
}

function Skeleton() {
  return (
    <div className="animate-pulse space-y-3" aria-hidden="true">
      {Array.from({ length: 5 }, (_, i) => (
        <div key={i} className="flex items-center gap-4">
          <span className="h-10 w-10 bg-surface" />
          <span className="h-3 flex-1 bg-surface" />
        </div>
      ))}
    </div>
  );
}

/**
 * Live listening widget. Polls /api/spotify every 60 s while the tab is visible;
 * the route itself is CDN-cached, so this never hammers the Spotify API.
 */
export function SpotifyWidget() {
  const [range, setRange] = useState<TimeRange>("short_term");
  const [data, setData] = useState<SpotifyData | null>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    let alive = true;
    const load = async () => {
      if (document.visibilityState !== "visible") return;
      try {
        const response = await fetch(`/api/spotify?range=${range}`);
        const json = (await response.json()) as SpotifyData;
        if (alive) {
          setData(json);
          setFailed(Boolean(json.error));
        }
      } catch {
        if (alive) setFailed(true);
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

  if (data && !data.configured) {
    return (
      <div className="border border-dashed border-line-strong p-8">
        <p className="label">Spotify · not connected</p>
        <p className="mt-3 max-w-xl text-muted">
          Live listening data appears here once the Spotify keys are added. Run <code className="font-mono text-sm text-fg">npm run spotify:auth</code>{" "}
          and follow the README.
        </p>
      </div>
    );
  }

  const current = data?.nowPlaying?.track ?? data?.recent?.track ?? null;
  const live = Boolean(data?.nowPlaying?.isPlaying);

  return (
    <div className="grid gap-px border border-line bg-line lg:grid-cols-3">
      {/* Now playing / last played */}
      <div className="bg-bg p-6 lg:col-span-3">
        <p className="label flex items-center gap-2.5" aria-live="polite">
          {live ? <span className="pulse" aria-hidden="true" /> : null}
          {live ? "Now playing" : data?.recent ? `Last played · ${timeAgo(data.recent.playedAt)}` : "Listening"}
        </p>
        {current ? (
          <ExternalLink href={current.url} className="group mt-4 flex items-center gap-5">
            <Cover src={current.image} alt={`${current.album} cover`} size={72} />
            <span className="min-w-0">
              <span className="block truncate text-lg font-medium tracking-[-0.01em] group-hover:underline">{current.title}</span>
              <span className="block truncate text-muted">
                {current.artists} — {current.album}
              </span>
            </span>
          </ExternalLink>
        ) : (
          <p className="mt-4 text-muted">{failed ? "Spotify is unavailable right now." : data ? "Nothing played recently." : "Loading…"}</p>
        )}
      </div>

      {/* Range toggle */}
      <div className="flex items-center justify-between gap-4 bg-bg px-6 py-4 lg:col-span-3">
        <p className="label">Top 5</p>
        <div className="flex rounded-full border border-line p-0.5" role="group" aria-label="Time range">
          {RANGES.map((option) => (
            <button
              key={option.id}
              type="button"
              onClick={() => setRange(option.id)}
              aria-pressed={range === option.id}
              className={cn(
                "rounded-full px-3 py-1 text-xs transition-colors",
                range === option.id ? "bg-fg text-bg" : "text-muted hover:text-fg",
              )}
            >
              {option.label}
            </button>
          ))}
        </div>
      </div>

      <div className="bg-bg p-6 lg:col-span-2">
        <p className="label mb-2">Tracks</p>
        {data ? (
          <ol>
            {data.topTracks.map((track, index) => (
              <TrackRow key={track.url} track={track} index={index} />
            ))}
          </ol>
        ) : (
          <Skeleton />
        )}
      </div>
      <div className="bg-bg p-6">
        <p className="label mb-2">Artists</p>
        {data ? (
          <ol>
            {data.topArtists.map((artist, index) => (
              <ArtistRow key={artist.url} artist={artist} index={index} />
            ))}
          </ol>
        ) : (
          <Skeleton />
        )}
      </div>
    </div>
  );
}
