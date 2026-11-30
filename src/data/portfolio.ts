/**
 * ════════════════════════════════════════════════════════════════════════════
 *  PORTFOLIO DATA — single source of truth for every word on the site.
 *  Edit content here; components only render it.
 * ════════════════════════════════════════════════════════════════════════════
 */

import type { SonicEngineId } from "@/lib/audio/SonicEngine";
import type { LatLon } from "@/lib/geo";

/*  Profile text, links (LinkedIn, GitHub, Instagram, email), experience,
 *  education, projects, martial-arts / travel highlights and photos are edited
 *  in the CMS at /keystatic (stored in /content). This file keeps only the
 *  design constants that drive the visuals. */

/* ──────────────────────────────────────────────────────────────────────────
 *  SITE
 * ────────────────────────────────────────────────────────────────────────── */
export const SITE = {
  name: "Gabriele Regina",
  title: "Gabriele Regina — Mechanical & Mechatronics Engineer",
  description:
    "Portfolio of Gabriele Regina — BSc Mechanical Engineering student at Fontys (Eindhoven), mechatronics builder, CAD/FEM practitioner and European Kickboxing Champion.",
  /** Set NEXT_PUBLIC_SITE_URL in production so Open Graph URLs resolve. */
  url: process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000",
  revision: "REV C",
} as const;

export const BASE_LOCATION = {
  label: "EINDHOVEN, NL",
  lat: 51.4416,
  lon: 5.4697,
  timeZone: "Europe/Amsterdam",
} as const;

/* ──────────────────────────────────────────────────────────────────────────
 *  SECTIONS (navigation + title blocks)
 * ────────────────────────────────────────────────────────────────────────── */
export interface SectionMeta {
  id: string;
  code: string;
  nav: string;
  /** Title-block caption, e.g. `SEC // 02 — MECHATRONICS & SYSTEMS`. */
  title: string;
}

export const SECTIONS: ReadonlyArray<SectionMeta> = [
  { id: "hero", code: "01", nav: "INTRO", title: "PRECISION IN MOTION" },
  { id: "lab", code: "02", nav: "LAB", title: "MECHATRONICS & SYSTEMS" },
  { id: "career", code: "03", nav: "CAREER", title: "CAREER & INDUSTRY TIMELINE" },
  { id: "arena", code: "04", nav: "ARENA", title: "COMBAT SPORTS & PERFORMANCE" },
  { id: "sonic", code: "05", nav: "SONIC", title: "SONIC FREQUENCY" },
  { id: "archive", code: "06", nav: "ARCHIVE", title: "COORDINATES & VISUAL ARCHIVE" },
  { id: "contact", code: "07", nav: "CONTACT", title: "CONTACT TERMINAL" },
];

export const sectionById = (id: string): SectionMeta => {
  const section = SECTIONS.find((s) => s.id === id);
  if (!section) throw new Error(`Unknown section "${id}"`);
  return section;
};

/* ──────────────────────────────────────────────────────────────────────────
 *  01 — HERO
 * ────────────────────────────────────────────────────────────────────────── */
export const HERO = {
  telemetry: {
    loc: BASE_LOCATION,
    origin: ["PUGLIA", "PIEDMONT, IT"],
  },
  cta: {
    primary: { label: "EXPLORE ENGINEERING LAB", target: "#lab" },
    secondary: { label: "CONNECT ON LINKEDIN" },
  },
  /** Caption under the WebGL centerpiece. */
  figure: "FIG. 01 — SPRING–MASS–DAMPER × PLANETARY STAGE",
} as const;

/* ──────────────────────────────────────────────────────────────────────────
 *  02 — UNIVERSITY & ENGINEERING LAB
 * ────────────────────────────────────────────────────────────────────────── */
export const LAB = {
  headline: ["UNIVERSITY &", "ENGINEERING", "LAB"],
  intro:
    "Where coursework turns into hardware: mechatronic prototypes, lumped-parameter models and CAD that survives contact with the workshop.",
} as const;

export type BlueprintKind = "pipette" | "jump" | "hydration" | "greenlift" | "hovercraft";

/* ──────────────────────────────────────────────────────────────────────────
 *  03 — CAREER & INDUSTRY TIMELINE (newest first)
 * ────────────────────────────────────────────────────────────────────────── */
export const CAREER_SECTION = {
  headline: ["CAREER &", "INDUSTRY TIMELINE"],
  intro:
    "Five stops between an Italian assembly floor and Eindhoven’s high-tech manufacturing corridor — newest first.",
} as const;

export const CREDENTIAL_STRIP = {
  label: "VERIFIED EXPERIENCE & CAD CERTIFICATIONS",
  items: ["SOLIDWORKS", "SIEMENS NX", "PRODRIVE TECHNOLOGIES"],
  cta: "VIEW FULL RECORD ON LINKEDIN",
} as const;

/* ──────────────────────────────────────────────────────────────────────────
 *  04 — THE ARENA
 * ────────────────────────────────────────────────────────────────────────── */
export const ARENA = {
  headline: ["EUROPEAN", "CHAMPION"],
  headlineNote: "Recognized at the Alba Sports Awards",
  intro:
    "Sixteen-plus years on the mats built the same habits the workshop demands: repetition, composure under load, and respect for the fundamentals.",
  stats: [
    {
      id: "years",
      value: 16,
      suffix: "+",
      label: "YEARS OF MARTIAL ARTS",
      plain: "years of martial arts",
      detail: "Kickboxing & Muay Thai since age 5",
    },
    {
      id: "italian",
      value: 4,
      suffix: "×",
      label: "ITALIAN NATIONAL CHAMPION",
      plain: "Italian National Champion",
      detail: "National titles",
    },
    {
      id: "worlds",
      value: 5,
      suffix: "TH",
      label: "PLACE — WORLD CHAMPIONSHIPS",
      plain: "place — World Championships",
      detail: "World stage",
    },
  ],
  rank: { title: "BLACK BELT", detail: "Kickboxing & Muay Thai" },
  disciplines: ["KICKBOXING", "MUAY THAI"],
  camp: {
    status: "ACTIVE COMPETITOR & FIGHTER",
    teams: ["IMPACT FIGHT TEAM", "POWERHOUSE 040"],
    city: "EINDHOVEN, NL",
  },
  training: {
    days: 5,
    label: "STRENGTH & HYPERTROPHY",
    detail: "Structured 5-day training split",
  },
  /** Vocabulary for the interactive strike pad + marquee. */
  strikes: ["JAB", "CROSS", "HOOK", "UPPERCUT", "LOW KICK", "TEEP", "KNEE", "ROUNDHOUSE"],
  marquee: ["KICKBOXING", "MUAY THAI", "BLACK BELT", "EUROPEAN CHAMPION", "4× ITALIAN CHAMPION", "WORLDS TOP 5"],
} as const;

/* ──────────────────────────────────────────────────────────────────────────
 *  05 — SONIC FREQUENCY
 * ────────────────────────────────────────────────────────────────────────── */
export interface Track {
  id: string;
  mood: string;
  artists: string[];
  /** Track title — omit for artist rotations. */
  title?: string;
  note: string;
  /**
   * Tempo of the *generative sketch* that drives the vinyl + equalizer for
   * this mood (synthesized live in the browser — not the original recording).
   */
  pulseBpm: number;
  engine: SonicEngineId;
  /** Free-text query for the external "find this" link. */
  query: string;
}

export const SONIC = {
  headline: ["SONIC", "FREQUENCY"],
  intro:
    "Ten years of trumpet tuned the ear. This is the rotation that sets the tempo now — from late-night soul to gym-floor BPMs.",
  trumpet: {
    years: 10,
    startAge: 7,
    title: "10 YEARS OF TRUMPET",
    detail: "Classical & brass roots starting at age 7.",
    widgetNote:
      "Three valves, seven positions — press them to hear the chromatic descent every brass player drills first.",
  },
  disclaimer:
    "Audio is a generative sketch synthesized live with the Web Audio API — a mood study, not the original recordings.",
  tracks: [
    {
      id: "soul",
      mood: "SOUL / TIMELESS",
      artists: ["Sade"],
      title: "By Your Side",
      note: "Slow-burn, warm keys, late-night clarity.",
      pulseBpm: 76,
      engine: "soul",
      query: "Sade By Your Side",
    },
    {
      id: "luso",
      mood: "LUSOPHONE URBAN / RAP",
      artists: ["Slow J", "Dillaz", "Wet Bed Gang"],
      note: "Portuguese-language flows on heavy rotation.",
      pulseBpm: 90,
      engine: "urban",
      query: "Slow J Dillaz Wet Bed Gang",
    },
    {
      id: "corridos",
      mood: "CORRIDOS TUMBADOS",
      artists: ["El de las R's"],
      title: "Beretta",
      note: "Requinto runs and a rolling waltz pulse.",
      pulseBpm: 108,
      engine: "corrido",
      query: "El de las R's Beretta",
    },
    {
      id: "italia",
      mood: "ITALIAN ROOTS & ENERGY",
      artists: ["Italian morning radio"],
      title: "High-tempo workout rotation",
      note: "Morning radio culture into gym-floor tempo.",
      pulseBpm: 128,
      engine: "energy",
      query: "Italian workout hits",
    },
  ] satisfies Track[],
} as const;

/* ──────────────────────────────────────────────────────────────────────────
 *  06 — COORDINATES (travel trajectory)
 * ────────────────────────────────────────────────────────────────────────── */
export type StopRole = "ROOTS" | "UPBRINGING" | "BASE" | "STOP";

export interface TravelStop extends LatLon {
  id: string;
  name: string;
  region: string;
  /** ISO 3166-1 alpha-2 — used for the "countries" counter. */
  country: string;
  role: StopRole;
  /** Slug of the matching CMS travel entry — its photo opens from the flight log. */
  travelSlug?: string;
}

export const TRAVEL_STOPS: ReadonlyArray<TravelStop> = [
  // Core trajectory
  { id: "puglia", name: "Puglia", region: "Italy", country: "IT", role: "ROOTS", lat: 41.0, lon: 16.7, travelSlug: "puglia" },
  { id: "cherasco", name: "Cherasco", region: "Piedmont, Italy", country: "IT", role: "UPBRINGING", lat: 44.65, lon: 7.86, travelSlug: "cherasco" },
  { id: "eindhoven", name: "Eindhoven", region: "Netherlands", country: "NL", role: "BASE", lat: 51.4416, lon: 5.4697, travelSlug: "eindhoven" },
  // Stops
  { id: "malaga", name: "Málaga", region: "Spain", country: "ES", role: "STOP", lat: 36.7213, lon: -4.4214, travelSlug: "malaga" },
  { id: "granada", name: "Granada", region: "Spain", country: "ES", role: "STOP", lat: 37.1773, lon: -3.5986, travelSlug: "granada" },
  { id: "valencia", name: "Valencia", region: "Spain", country: "ES", role: "STOP", lat: 39.4699, lon: -0.3763, travelSlug: "valencia" },
  { id: "dusseldorf", name: "Düsseldorf", region: "Germany", country: "DE", role: "STOP", lat: 51.2277, lon: 6.7735, travelSlug: "dusseldorf" },
  { id: "entracque", name: "Entracque Via Ferrata", region: "Italian Alps", country: "IT", role: "STOP", lat: 44.24, lon: 7.4, travelSlug: "entracque-via-ferrata" },
  { id: "florence", name: "Florence", region: "Italy", country: "IT", role: "STOP", lat: 43.7696, lon: 11.2558, travelSlug: "florence" },
  { id: "dublin", name: "Dublin", region: "Ireland", country: "IE", role: "STOP", lat: 53.3498, lon: -6.2603, travelSlug: "dublin" },
  { id: "birmingham", name: "Birmingham", region: "United Kingdom", country: "GB", role: "STOP", lat: 52.4862, lon: -1.8904, travelSlug: "birmingham" },
];

export interface TravelRoute {
  from: string;
  to: string;
  /** `trajectory` = the life path (thick amber arcs); `trip` = side stops. */
  kind: "trajectory" | "trip";
}

/**
 * Arc topology. The life trajectory is fixed; the hub each trip departs from
 * is a presentation choice (Italian stops fan out from Piedmont, the rest
 * from Eindhoven, Andalusia chained) — re-wire freely.
 */
export const TRAVEL_ROUTES: ReadonlyArray<TravelRoute> = [
  { from: "puglia", to: "cherasco", kind: "trajectory" },
  { from: "cherasco", to: "eindhoven", kind: "trajectory" },
  { from: "cherasco", to: "entracque", kind: "trip" },
  { from: "cherasco", to: "florence", kind: "trip" },
  { from: "eindhoven", to: "dusseldorf", kind: "trip" },
  { from: "eindhoven", to: "birmingham", kind: "trip" },
  { from: "eindhoven", to: "dublin", kind: "trip" },
  { from: "eindhoven", to: "malaga", kind: "trip" },
  { from: "malaga", to: "granada", kind: "trip" },
  { from: "granada", to: "valencia", kind: "trip" },
];

export const ARCHIVE = {
  headline: ["COORDINATES &", "VISUAL ARCHIVE"],
  intro:
    "From the heel of Italy to the Brainport region — the route so far, and the frames collected along the way: builds, fights, cities and food.",
  /** Globe camera focus. */
  focus: { lat: 45.5, lon: 5.2 } satisfies LatLon,
} as const;

/* ──────────────────────────────────────────────────────────────────────────
 *  07 — CONTACT TERMINAL
 * ────────────────────────────────────────────────────────────────────────── */
export const CONTACT = {
  headline: ["LET’S BUILD", "SOMETHING PRECISE"],
  prompt: "gr@eindhoven",
  lines: [
    { cmd: "whoami", out: "gabriele regina — mechanical & mechatronics engineer · fighter · builder" },
    { cmd: "cat status.log", out: "STATUS: —" }, // replaced at render time by the CMS profile status
    { cmd: "locate --base", out: "51.4416° N, 5.4697° E — EINDHOVEN, NL" },
  ],
  stack: ["NEXT.JS", "THREE.JS", "GSAP", "LENIS"],
} as const;
