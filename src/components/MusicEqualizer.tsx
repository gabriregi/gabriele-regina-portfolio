"use client";

import { ArrowUpRight, Pause, Play, Volume2, VolumeX } from "lucide-react";
import { useEffect, useRef, useState, type RefObject } from "react";

import { SONIC, type Track } from "@/data/portfolio";
import { SonicEngine } from "@/lib/audio/SonicEngine";
import { EASE, gsap, MQ, useGSAP } from "@/lib/gsap";
import { clamp01, cn, pad } from "@/lib/math";
import type { TimeRange } from "@/lib/spotify.server";

import { deckTrack, SpotifyPanel, useSpotify } from "./SpotifyPanel";
import { BentoCard, GlowGroup } from "./ui/Bento";
import { SectionHeading } from "./ui/SectionHeading";

type EngineRef = RefObject<SonicEngine | null>;

const BANDS = 56;
const F_MIN = 40;
const F_MAX = 16000;
const FREQ_LABELS = ["40", "94", "220", "520", "1.2k", "2.9k", "6.8k", "16k"];

/* ── Real-time frequency analyzer (Canvas 2D + AnalyserNode) ─────────────── */
function Equalizer({ engineRef, bpm }: { engineRef: EngineRef; bpm: number }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const bpmRef = useRef(bpm);

  useEffect(() => {
    bpmRef.current = bpm;
  }, [bpm]);

  useEffect(() => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext("2d");
    if (!canvas || !ctx) return;

    let width = 0;
    let height = 0;
    let gradient: CanvasGradient | null = null;
    const levels = new Float32Array(BANDS);
    const peaks = new Float32Array(BANDS);
    let bins: Uint8Array<ArrayBuffer> | null = null;
    let visible = false;
    const reduced = window.matchMedia(MQ.reduced).matches;

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      width = canvas.clientWidth;
      height = canvas.clientHeight;
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      gradient = ctx.createLinearGradient(0, height, 0, 0);
      gradient.addColorStop(0, "#92400E");
      gradient.addColorStop(0.55, "#F59E0B");
      gradient.addColorStop(1, "#FDE68A");
    };

    const draw = (time: number, deltaMs: number) => {
      if (!visible || width === 0) return;
      const dt = Math.min(deltaMs / 1000, 0.05);
      const engine = engineRef.current;
      const analyser = engine?.getAnalyser() ?? null;
      const live = Boolean(engine?.playing && analyser);

      if (live && analyser) {
        if (!bins || bins.length !== analyser.frequencyBinCount) bins = new Uint8Array(analyser.frequencyBinCount);
        analyser.getByteFrequencyData(bins);
      }

      const nyquist = (engine?.sampleRate ?? 48000) / 2;
      const beat = (time * bpmRef.current) / 60;

      for (let i = 0; i < BANDS; i++) {
        let target: number;
        if (live && bins) {
          // log-spaced band → average of the FFT bins it covers
          const f0 = F_MIN * Math.pow(F_MAX / F_MIN, i / BANDS);
          const f1 = F_MIN * Math.pow(F_MAX / F_MIN, (i + 1) / BANDS);
          const b0 = Math.max(1, Math.floor((f0 / nyquist) * bins.length));
          const b1 = Math.max(b0 + 1, Math.ceil((f1 / nyquist) * bins.length));
          let sum = 0;
          for (let b = b0; b < b1 && b < bins.length; b++) sum += bins[b];
          const tilt = 1 + (i / BANDS) * 0.9; // compensate the natural high-frequency roll-off
          target = clamp01(((sum / (b1 - b0)) / 255) * tilt);
        } else {
          // standby: a slow "breathing" spectrum with a tempo-locked pulse
          const pulse = reduced ? 0 : Math.pow(1 - (beat % 1), 3) * Math.exp(-i / 9) * 0.22;
          const wave = reduced ? 0.5 : 0.5 + 0.5 * Math.sin(time * 1.15 + i * 0.36) * Math.cos(time * 0.4 + i * 0.11);
          target = 0.1 + 0.2 * wave + pulse;
        }
        const rate = target > levels[i] ? 26 : 9;
        levels[i] += (target - levels[i]) * (1 - Math.exp(-rate * dt));
        peaks[i] = Math.max(levels[i], peaks[i] - dt * 0.42);
      }

      ctx.clearRect(0, 0, width, height);

      // dB guide lines
      // Theme-aware ink colour (light grey on dark, dark ink on drafting paper).
      const fg = getComputedStyle(document.documentElement).getPropertyValue("--c-titanium").trim() || "228 228 231";
      ctx.strokeStyle = `rgb(${fg} / 0.07)`;
      ctx.lineWidth = 1;
      ctx.beginPath();
      for (let g = 1; g < 4; g++) {
        const y = Math.round((height * g) / 4) + 0.5;
        ctx.moveTo(0, y);
        ctx.lineTo(width, y);
      }
      ctx.stroke();

      const gap = width > 560 ? 3 : 2;
      const barWidth = (width - gap * (BANDS - 1)) / BANDS;
      const usable = height - 4;
      ctx.fillStyle = live && gradient ? gradient : `rgb(${fg} / 0.22)`;
      for (let i = 0; i < BANDS; i++) {
        const h = Math.max(2, levels[i] * usable);
        const x = i * (barWidth + gap);
        ctx.fillRect(x, height - h, barWidth, h);
      }
      ctx.fillStyle = live ? `rgb(${fg})` : "rgba(245,158,11,0.7)";
      for (let i = 0; i < BANDS; i++) {
        const y = height - Math.max(2, peaks[i] * usable) - 4;
        ctx.fillRect(i * (barWidth + gap), y, barWidth, 2);
      }
    };

    const resizeObserver = new ResizeObserver(resize);
    resizeObserver.observe(canvas);
    const visibility = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
    });
    visibility.observe(canvas);
    gsap.ticker.add(draw);

    return () => {
      resizeObserver.disconnect();
      visibility.disconnect();
      gsap.ticker.remove(draw);
    };
  }, [engineRef]);

  return (
    <div className="flex h-full min-h-56 flex-col md:min-h-72">
      <canvas
        ref={canvasRef}
        className="block min-h-0 w-full flex-1"
        role="img"
        aria-label="Real-time audio frequency equalizer"
      />
      <div className="telemetry mt-2 flex justify-between text-[0.6rem] text-ash" aria-hidden="true">
        {FREQ_LABELS.map((label) => (
          <span key={label}>{label}</span>
        ))}
        <span className="text-steel">HZ</span>
      </div>
    </div>
  );
}

/* ── Trumpet valves (a real B♭ trumpet fingering chart you can play) ─────── */
const VALVE_DROP = [2, 1, 3] as const; // semitones lowered by valves 1, 2, 3
const OPEN_NOTE = 70; // concert B♭4
const NOTE_NAMES: Record<number, string> = { 70: "Bb4", 69: "A4", 68: "Ab4", 67: "G4", 66: "Gb4", 65: "F4", 64: "E4" };

function TrumpetValves({ engineRef, getEngine }: { engineRef: EngineRef; getEngine: () => SonicEngine }) {
  const [valves, setValves] = useState<[boolean, boolean, boolean]>([false, false, false]);
  const [air, setAir] = useState(false);

  const sounding = air || valves.some(Boolean);
  const drop = valves.reduce((sum, down, index) => sum + (down ? VALVE_DROP[index] : 0), 0);
  const midi = OPEN_NOTE - drop;
  const fingering = valves.some(Boolean) ? valves.map((down, i) => (down ? i + 1 : "–")).join(" ") : "OPEN";

  useEffect(() => {
    if (sounding) void getEngine().brassNote(midi);
    else void engineRef.current?.brassNote(null);
  }, [sounding, midi, engineRef, getEngine]);

  useEffect(() => {
    const engine = engineRef;
    return () => void engine.current?.brassNote(null);
  }, [engineRef]);

  const setValve = (index: number, down: boolean) =>
    setValves((current) => {
      if (current[index] === down) return current;
      const next: [boolean, boolean, boolean] = [...current];
      next[index] = down;
      return next;
    });

  const onKey = (event: React.KeyboardEvent, down: boolean) => {
    if (event.repeat) return;
    if (event.key === "1" || event.key === "2" || event.key === "3") setValve(Number(event.key) - 1, down);
    else if (event.key === "0" || event.key === " ") {
      event.preventDefault();
      setAir(down);
    }
  };

  const hold = (press: () => void, release: () => void) => ({
    onPointerDown: (event: React.PointerEvent<HTMLButtonElement>) => {
      event.currentTarget.setPointerCapture(event.pointerId);
      press();
    },
    onPointerUp: release,
    onPointerCancel: release,
    onLostPointerCapture: release,
  });

  return (
    <div
      className="flex flex-col gap-5 sm:flex-row sm:items-end sm:gap-8"
      onKeyDown={(event) => onKey(event, true)}
      onKeyUp={(event) => onKey(event, false)}
      onBlur={() => {
        setValves([false, false, false]);
        setAir(false);
      }}
    >
      <div className="flex items-end gap-3" role="group" aria-label="Trumpet valves">
        {valves.map((down, index) => (
          <button
            key={index}
            type="button"
            aria-pressed={down}
            aria-label={`Valve ${index + 1}`}
            data-cursor={`VALVE ${index + 1}`}
            className="group relative flex h-36 w-14 touch-none select-none flex-col items-center justify-end rounded-md border border-titanium/12 bg-titanium/[0.02] pb-2"
            {...hold(
              () => setValve(index, true),
              () => setValve(index, false),
            )}
          >
            {/* piston */}
            <span
              className={cn(
                "absolute left-1/2 top-2 block w-8 -translate-x-1/2 transition-transform duration-100 ease-out",
                down ? "translate-y-7" : "translate-y-0",
              )}
              aria-hidden="true"
            >
              <span className={cn("mx-auto block h-3 w-8 rounded-full", down ? "bg-amber" : "bg-titanium")} />
              <span className="mx-auto block h-12 w-1.5 bg-fog/70" />
            </span>
            <span className="absolute inset-x-2 bottom-8 top-[4.4rem] rounded-sm border border-titanium/15 bg-obsidian" aria-hidden="true" />
            <span className={cn("telemetry relative", down ? "text-amber" : "text-ash")}>{index + 1}</span>
          </button>
        ))}
        <button
          type="button"
          aria-pressed={air}
          aria-label="Blow — open note"
          data-cursor="BLOW"
          className={cn(
            "telemetry flex h-14 touch-none select-none items-center whitespace-nowrap rounded-md border px-4 transition-colors duration-150",
            air ? "border-amber bg-amber text-obsidian" : "border-titanium/12 text-fog hover:border-amber/60 hover:text-amber",
          )}
          {...hold(
            () => setAir(true),
            () => setAir(false),
          )}
        >
          OPEN / AIR
        </button>
      </div>

      <dl className="telemetry grid grid-cols-[auto_1fr] gap-x-4 gap-y-1.5 text-ash">
        <dt>FINGERING</dt>
        <dd className="text-titanium">{fingering}</dd>
        <dt>CONCERT PITCH</dt>
        <dd className={cn("normal-case", sounding ? "text-amber" : "text-titanium")}>{NOTE_NAMES[midi]}</dd>
        <dt>KEYS</dt>
        <dd>1 · 2 · 3 · SPACE</dd>
      </dl>
    </div>
  );
}

/* ── Track card ──────────────────────────────────────────────────────────── */
function TrackCard({
  track,
  index,
  active,
  playing,
  onCue,
}: {
  track: Track;
  index: number;
  active: boolean;
  playing: boolean;
  onCue: () => void;
}) {
  const live = active && playing;
  return (
    <BentoCard className="sonic-card lg:col-span-3" innerClassName="flex h-full flex-col p-5">
      <div className="telemetry flex items-center justify-between text-ash">
        <span className={active ? "text-amber" : undefined}>
          TRK {pad(index + 1)} {"//"} {active ? (playing ? "ON AIR" : "CUED") : "STANDBY"}
        </span>
        <span className={cn("eq-mini flex h-4 items-end gap-[3px]", live ? "is-playing text-amber" : "text-steel")} aria-hidden="true">
          <span />
          <span />
          <span />
          <span />
          <span />
        </span>
      </div>

      <p className="telemetry mt-5 inline-flex self-start rounded-full border border-amber/40 px-2.5 py-1 text-[0.6rem] text-amber">
        {track.mood}
      </p>
      <h3 className="mt-3 font-display text-xl font-bold uppercase leading-[1.02] tracking-[-0.02em] text-titanium">
        {track.artists.join(" · ")}
      </h3>
      {track.title ? <p className="mt-1.5 text-[15px] italic text-fog">“{track.title}”</p> : null}
      <p className="mt-3 text-sm leading-relaxed text-ash">{track.note}</p>

      <div className="mt-auto flex items-center justify-between gap-3 pt-6">
        <button
          type="button"
          onClick={onCue}
          aria-pressed={live}
          data-cursor={live ? "PAUSE" : "CUE"}
          className={cn(
            "telemetry inline-flex h-10 items-center gap-2 rounded-full px-4 transition-colors duration-300",
            live ? "bg-amber text-obsidian" : "border border-titanium/15 text-titanium hover:border-amber/70 hover:text-amber",
          )}
        >
          {live ? <Pause size={13} aria-hidden="true" /> : <Play size={13} aria-hidden="true" />}
          {live ? "PAUSE" : "CUE SKETCH"}
        </button>
        <span className="telemetry text-right text-ash">
          <span className="text-titanium">{pad(track.pulseBpm, 3)}</span> BPM
          <br />
          PULSE
        </span>
      </div>
      <a
        href={`https://open.spotify.com/search/${encodeURIComponent(track.query)}`}
        target="_blank"
        rel="noopener noreferrer"
        className="telemetry mt-4 inline-flex items-center gap-1.5 self-start border-t border-titanium/[0.07] pt-3 text-[0.6rem] text-ash transition-colors hover:text-amber"
      >
        FIND THE ORIGINAL ON SPOTIFY <ArrowUpRight size={11} aria-hidden="true" />
      </a>
    </BentoCard>
  );
}

/**
 * SEC // 05 — spinning vinyl + real-time Web Audio equalizer.
 * Audio is synthesized on demand by SonicEngine (no files, no autoplay): the
 * AudioContext is only created on the first explicit play / valve press.
 */
export default function MusicEqualizer() {
  const root = useRef<HTMLElement>(null);
  const engineRef = useRef<SonicEngine | null>(null);
  const [activeId, setActiveId] = useState<string>(SONIC.tracks[0].id);
  const [playing, setPlaying] = useState(false);
  const [range, setRange] = useState<TimeRange>("short_term");
  // Live Spotify (falls back to the curated rotation when keys aren't set).
  const spotify = useSpotify(range);
  const spotifyOn = Boolean(spotify?.configured);
  const onDeck = deckTrack(spotify);
  const [muted, setMuted] = useState(false);

  const tracks: readonly Track[] = SONIC.tracks;
  const active = tracks.find((track) => track.id === activeId) ?? tracks[0];

  const [getEngine] = useState(() => () => {
    if (!engineRef.current) engineRef.current = new SonicEngine();
    return engineRef.current;
  });

  const play = async (track: Track) => {
    setActiveId(track.id);
    await getEngine().start(track.engine, track.pulseBpm);
    setPlaying(true);
  };
  const pause = () => {
    engineRef.current?.stop();
    setPlaying(false);
  };
  const toggle = () => (playing ? pause() : void play(active));
  const cue = (track: Track) => (playing && track.id === activeId ? pause() : void play(track));
  const toggleMute = () => {
    const next = !muted;
    setMuted(next);
    engineRef.current?.setVolume(next ? 0 : 0.75);
  };

  // Be polite: stop the music when the section leaves the viewport / unmounts.
  useEffect(() => {
    const section = root.current;
    if (!section) return;
    const observer = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting && engineRef.current?.playing) {
        engineRef.current.stop();
        setPlaying(false);
      }
    });
    observer.observe(section);
    return () => {
      observer.disconnect();
      engineRef.current?.dispose();
      engineRef.current = null;
    };
  }, []);

  // Vinyl: constant 33⅓ rpm spin whose timeScale eases in/out like a real platter.
  const spin = useRef<gsap.core.Tween | null>(null);
  useGSAP(
    () => {
      const mm = gsap.matchMedia();
      mm.add(MQ.motion, () => {
        spin.current = gsap.to(".vinyl-disc", { rotation: 360, duration: 1.8, ease: "none", repeat: -1 }).timeScale(0);
        gsap.from(".sonic-card", {
          opacity: 0,
          y: 50,
          duration: 0.9,
          ease: EASE.out,
          stagger: 0.07,
          scrollTrigger: { trigger: ".sonic-grid", start: "top 80%", once: true },
        });
        return () => {
          spin.current = null;
        };
      });
    },
    { scope: root },
  );

  useGSAP(
    () => {
      if (spin.current) gsap.to(spin.current, { timeScale: playing ? 1 : 0, duration: playing ? 1.4 : 1.9, ease: "power2.out" });
      gsap.to(".tonearm", { rotation: playing ? 13 : 0, duration: 1.1, ease: "power3.inOut" });
    },
    { scope: root, dependencies: [playing] },
  );

  return (
    <section id="sonic" ref={root} className="relative px-5 py-32 md:px-10 lg:py-44" aria-labelledby="sonic-title">
      <div className="mx-auto max-w-[1480px]">
        <SectionHeading
          id="sonic-title"
          section="sonic"
          lines={SONIC.headline}
          outlineLine={1}
          intro={SONIC.intro}
          size="xl"
        />

        <GlowGroup className="sonic-grid mt-14 grid gap-3 lg:mt-20 lg:grid-cols-12">
          {/* ── Deck ─────────────────────────────────────────────────── */}
          <BentoCard className="sonic-card lg:col-span-5" innerClassName="carbon-weave relative flex h-full flex-col overflow-hidden p-5 md:p-7">
            <div className="telemetry flex items-center justify-between text-ash">
              <span>
                <span className="text-amber">DECK A</span> {"//"} 33 1/3 RPM
              </span>
              <span className="flex items-center gap-2">
                <span className={cn("h-1.5 w-1.5 rounded-full", playing ? "bg-amber shadow-[0_0_10px_rgb(var(--c-amber)/0.9)]" : "bg-steel")} />
                {playing ? "PLAYING" : "STOPPED"}
              </span>
            </div>

            <div className="relative mx-auto mt-6 aspect-square w-full max-w-[430px]">
              <span className="absolute inset-0 rounded-full border border-titanium/10 bg-[#0b0b0e] shadow-[0_30px_80px_-30px_rgba(0,0,0,0.9)]" aria-hidden="true" />
              <button
                type="button"
                onClick={toggle}
                aria-label={playing ? "Pause the turntable" : "Play the turntable"}
                aria-pressed={playing}
                data-cursor={playing ? "PAUSE" : "PLAY"}
                className="absolute inset-[3.5%] rounded-full"
              >
                <span className="vinyl-disc vinyl-grooves absolute inset-0 block rounded-full will-change-transform">
                  <span className="absolute inset-[31%] flex items-center justify-center rounded-full bg-amber text-obsidian">
                    <svg viewBox="0 0 200 200" className="absolute inset-0 h-full w-full" aria-hidden="true">
                      <defs>
                        <path id="vinyl-label-arc" d="M100 100m-74 0a74 74 0 1 1 148 0a74 74 0 1 1 -148 0" />
                      </defs>
                      <text fontFamily="var(--font-mono)" fontSize="13" fontWeight="600" letterSpacing="3.2" fill="#09090B">
                        <textPath href="#vinyl-label-arc">GABRIELE REGINA • CURATED ROTATION • SIDE A •</textPath>
                      </text>
                      <circle cx="100" cy="100" r="50" fill="none" stroke="#09090B" strokeOpacity="0.35" />
                    </svg>
                    {onDeck?.image ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={onDeck.image} alt="" className="absolute inset-[17%] h-[66%] w-[66%] rounded-full object-cover" />
                    ) : null}
                    <span className="relative h-[9%] w-[9%] rounded-full bg-obsidian" />
                  </span>
                </span>
                <span className="vinyl-sheen pointer-events-none absolute inset-0 block rounded-full" aria-hidden="true" />
              </button>

              {/* tonearm — pivots top-right, swings onto the record when playing */}
              <svg
                viewBox="0 0 100 220"
                className="tonearm pointer-events-none absolute -right-[3%] -top-[5%] h-[72%] origin-[62%_12%] will-change-transform"
                fill="none"
                aria-hidden="true"
              >
                <circle cx="62" cy="26" r="17" fill="#18181B" stroke="#3F3F46" />
                <circle cx="62" cy="26" r="6" fill="#E4E4E7" />
                <path d="M62 26L62 150L44 194" stroke="#E4E4E7" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" />
                <rect x="31" y="186" width="22" height="30" rx="3" fill="#F59E0B" transform="rotate(22 42 201)" />
                <rect x="52" y="2" width="20" height="14" rx="2" fill="#3F3F46" />
              </svg>
            </div>

            <div className="mt-7 flex items-center gap-4">
              <button
                type="button"
                onClick={toggle}
                aria-label={playing ? "Pause" : "Play"}
                data-magnetic
                data-cursor={playing ? "PAUSE" : "PLAY"}
                className="inline-flex h-14 w-14 shrink-0 items-center justify-center rounded-full bg-amber text-obsidian shadow-[0_14px_40px_-14px_rgb(var(--c-amber)/0.8)]"
              >
                {playing ? <Pause size={20} aria-hidden="true" /> : <Play size={20} className="translate-x-px" aria-hidden="true" />}
              </button>
              <div className="min-w-0 flex-1" aria-live="polite">
                {!playing && onDeck ? (
                  <>
                    <p className="telemetry text-ash">{spotify?.nowPlaying?.isPlaying ? "ON SPOTIFY NOW" : "LAST ON SPOTIFY"}</p>
                    <p className="truncate font-display text-lg font-bold uppercase leading-tight tracking-[-0.02em] text-titanium">{onDeck.title}</p>
                    <p className="telemetry truncate text-amber">{onDeck.artists}</p>
                  </>
                ) : (
                  <>
                    <p className="telemetry text-ash">{playing ? "NOW SPINNING" : "CUED UP"}</p>
                    <p className="truncate font-display text-lg font-bold uppercase leading-tight tracking-[-0.02em] text-titanium">
                      {active.artists.join(" · ")}
                    </p>
                    <p className="telemetry truncate text-amber">{active.mood}</p>
                  </>
                )}
              </div>
              <button
                type="button"
                onClick={toggleMute}
                aria-label={muted ? "Unmute" : "Mute"}
                aria-pressed={muted}
                className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-titanium/15 text-titanium transition-colors hover:border-amber hover:text-amber"
              >
                {muted ? <VolumeX size={16} aria-hidden="true" /> : <Volume2 size={16} aria-hidden="true" />}
              </button>
            </div>
          </BentoCard>

          {/* ── Analyzer ─────────────────────────────────────────────── */}
          <BentoCard className="sonic-card lg:col-span-7" innerClassName="flex h-full flex-col justify-between p-5 md:p-7">
            <div className="telemetry flex flex-wrap items-center justify-between gap-x-6 gap-y-1 text-ash">
              <span>
                <span className="text-amber">SPECTRUM</span> {"//"} {playing ? "LIVE FFT" : "STANDBY"}
              </span>
              <span>
                FFT 2048 · {BANDS} BANDS · PULSE <span className="text-titanium">{pad(active.pulseBpm, 3)}</span> BPM
              </span>
            </div>
            <div className="mt-6 min-h-0 flex-1">
              <Equalizer engineRef={engineRef} bpm={active.pulseBpm} />
            </div>
            <p className="mt-6 max-w-[62ch] text-[13px] leading-relaxed text-ash">
              {SONIC.disclaimer}
              {spotify && !spotifyOn ? (
                <span className="telemetry mt-2 block text-steel">
                  SPOTIFY {"//"} NOT CONNECTED — RUN <span className="text-fog">npm run spotify:auth</span> (SEE README)
                </span>
              ) : null}
            </p>
          </BentoCard>

          {/* ── Live Spotify, or the curated rotation as fallback ───────── */}
          {spotify && spotifyOn ? (
            <SpotifyPanel data={spotify} range={range} onRange={setRange} />
          ) : (
            tracks.map((track, index) => (
              <TrackCard
                key={track.id}
                track={track}
                index={index}
                active={track.id === activeId}
                playing={playing}
                onCue={() => cue(track)}
              />
            ))
          )}

          {/* ── Trumpet ──────────────────────────────────────────────── */}
          <BentoCard
            className="sonic-card lg:col-span-12"
            innerClassName="grid gap-8 p-6 md:p-8 lg:grid-cols-[1.1fr_1fr] lg:items-end"
          >
            <div>
              <p className="telemetry text-ash">
                <span className="text-amber">BRASS</span> {"//"} SINCE AGE {SONIC.trumpet.startAge}
              </p>
              <p className="mt-4 font-display text-[clamp(2rem,4.5vw,4.2rem)] font-extrabold uppercase leading-[0.9] tracking-[-0.04em] text-titanium">
                <span className="text-amber">{SONIC.trumpet.years}</span> YEARS
                <br />
                <span className="text-outline">OF TRUMPET</span>
              </p>
              <p className="mt-5 max-w-[46ch] text-[15px] leading-relaxed text-fog">
                {SONIC.trumpet.detail} {SONIC.trumpet.widgetNote}
              </p>
            </div>
            <TrumpetValves engineRef={engineRef} getEngine={getEngine} />
          </BentoCard>
        </GlowGroup>
      </div>
    </section>
  );
}
