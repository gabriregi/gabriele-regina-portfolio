/**
 * ════════════════════════════════════════════════════════════════════════════
 *  PORTFOLIO DATA — single source of truth for every word on the site.
 *  Edit content here; components only render it.
 * ════════════════════════════════════════════════════════════════════════════
 */

import type { SonicEngineId } from "@/lib/audio/SonicEngine";
import type { LatLon } from "@/lib/geo";

/* ╔══════════════════════════════════════════════════════════════════════════╗
 * ║  ▶▶  VERIFY FIRST — PUBLIC PROFILE LINKS                                 ║
 * ║                                                                          ║
 * ║  `linkedin` powers every LinkedIn CTA on the site (hero, career strip,   ║
 * ║  nav, footer card, JSON-LD). Open it once and confirm it is your profile.║
 * ║                                                                          ║
 * ║  `github`, `instagram` and `email` are intentionally `null`: the footer  ║
 * ║  renders them as "PENDING" chips instead of guessing a handle. Fill them ║
 * ║  in and they become live magnetic links automatically.                   ║
 * ╚══════════════════════════════════════════════════════════════════════════╝ */
export interface SocialLinks {
  linkedin: string;
  github: string | null;
  instagram: string | null;
  /** Plain address, e.g. "name@domain.com" (no "mailto:"). */
  email: string | null;
  /** Public path of the downloadable CV (file lives in /public). */
  cv: string | null;
}

export const SOCIAL_LINKS: SocialLinks = {
  linkedin: "https://www.linkedin.com/in/gabriele-regina", // ← VERIFY THIS URL
  github: null, // e.g. "https://github.com/your-handle"
  instagram: null, // e.g. "https://www.instagram.com/your-handle"
  email: null, // e.g. "hello@your-domain.com"
  cv: "/cv/Gabriele-Regina-CV.pdf",
};

/** "linkedin.com/in/gabriele-regina" — display form derived from the URL above. */
export const LINKEDIN_DISPLAY = SOCIAL_LINKS.linkedin.replace(/^https?:\/\/(www\.)?/, "").replace(/\/$/, "");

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
  status: "OPEN TO MECHANICAL / MECHATRONICS INTERNSHIPS & R&D",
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
  name: { first: "GABRIELE", last: "REGINA" },
  tagline: ["Mechanical & Mechatronics Engineer", "European Kickboxing Champion", "Builder"],
  telemetry: {
    loc: BASE_LOCATION,
    origin: ["PUGLIA", "PIEDMONT, IT"],
  },
  bio: "22-year-old BSc Mechanical Engineering student at Fontys University of Applied Sciences (Eindhoven), bridging hands-on mechatronic prototyping, CAD/FEM simulation, and elite combat sports discipline.",
  cta: {
    primary: { label: "EXPLORE ENGINEERING LAB", target: "#lab" },
    secondary: { label: "CONNECT ON LINKEDIN", href: SOCIAL_LINKS.linkedin },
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
  education: [
    {
      id: "bsc",
      degree: "BSc Mechanical Engineering",
      school: "Fontys University of Applied Sciences",
      place: "Eindhoven, NL",
      note: "Future focus: Biomechanical & Sports Engineering",
      status: "IN PROGRESS",
    },
    {
      id: "diploma",
      degree: "Diploma in Mechatronics",
      school: "Technical diploma",
      place: "Italy",
      note: "Foundation in mechanics, electronics & automation",
      status: "COMPLETED",
    },
  ],
  toolchain: [
    { name: "SolidWorks", domain: "CAD", level: "CERTIFIED" },
    { name: "Siemens NX", domain: "CAD / CAE", level: "CERTIFIED" },
    { name: "FreeCAD (FEM)", domain: "FEM", level: "EXPERIENCED" },
    { name: "MATLAB / Simulink", domain: "MODELING", level: "EXPERIENCED" },
    { name: "Arduino / C++", domain: "EMBEDDED", level: "EXPERIENCED" },
    { name: "Python", domain: "SCRIPTING", level: "EXPERIENCED" },
  ],
} as const;

export type BlueprintKind = "pipette" | "jump" | "hydration" | "greenlift" | "hovercraft";

export interface Project {
  id: string;
  code: string;
  title: string;
  /** Short line shown top-right of the card. */
  context: string;
  role?: string;
  summary: string;
  tags: string[];
  /** Rows of the expandable technical spec drawer: [label, value]. */
  specs: Array<[label: string, value: string]>;
  /** Bespoke procedural blueprint drawn while no photo exists. */
  blueprint: BlueprintKind;
  /** MEDIA_MANIFEST id — a real photo replaces the blueprint automatically. */
  mediaId: string;
}

export const PROJECTS: ReadonlyArray<Project> = [
  {
    id: "pipette-tip-cleaner",
    code: "PRJ-01",
    title: "Automated Reusable Pipette Tip Cleaner",
    context: "EXPO 21 · CLIENT: CIRCOLAB",
    role: "Group Leader",
    summary:
      "6-stage benchtop mechatronic cleaning system engineered for rapid batch cycle optimization and cost-effective manufacturability.",
    tags: ["MECHATRONICS", "BATCH PROCESS", "DFM", "TEAM LEAD"],
    specs: [
      ["ROLE", "Group Leader"],
      ["CLIENT", "Circolab"],
      ["SHOWCASE", "EXPO 21"],
      ["ARCHITECTURE", "6-stage benchtop mechatronic cleaning system"],
      ["DESIGN DRIVERS", "Rapid batch cycle optimization · cost-effective manufacturability"],
      ["PROTOTYPE HOUSING", "Plastic-lined 9 mm wood"],
    ],
    blueprint: "pipette",
    mediaId: "eng-pipette-cleaner",
  },
  {
    id: "vertical-jump-model",
    code: "PRJ-02",
    title: "1D Vertical Jump Biomechanical Model",
    context: "BIOMECHANICS · SIMULATION",
    summary:
      "Lumped-parameter mass-spring-damper system modeled and simulated in MATLAB/Simulink to analyze human takeoff impulse and ground reaction dynamics.",
    tags: ["BIOMECHANICS", "SIMULINK", "DYNAMICS"],
    specs: [
      ["MODEL", "1D lumped-parameter mass–spring–damper"],
      ["TOOLCHAIN", "MATLAB / Simulink"],
      ["ANALYSIS", "Human takeoff impulse · ground reaction dynamics"],
      ["DOMAIN", "Sports biomechanics"],
    ],
    blueprint: "jump",
    mediaId: "eng-vertical-jump",
  },
  {
    id: "corner-hydration-system",
    code: "PRJ-03",
    title: "Automated Corner Hydration System",
    context: "MECHATRONICS · COMBAT SPORTS",
    summary:
      "Closed-loop Arduino + Simulink state-machine mechatronic unit built for automated athletic corner hydration.",
    tags: ["ARDUINO", "STATE MACHINE", "CLOSED LOOP"],
    specs: [
      ["CONTROL", "Closed-loop state machine"],
      ["PLATFORM", "Arduino + Simulink"],
      ["APPLICATION", "Automated athletic corner hydration"],
      ["ORIGIN", "Engineering meets the fight corner"],
    ],
    blueprint: "hydration",
    mediaId: "eng-corner-hydration",
  },
  {
    id: "greenlift",
    code: "PRJ-04",
    title: "GreenLift",
    context: "FONTYS · PRODUCT PITCH",
    summary: "Gravity-driven automatic plant watering system designed and pitched at Fontys.",
    tags: ["PRODUCT DESIGN", "GRAVITY-FED", "PITCH"],
    specs: [
      ["PRINCIPLE", "Gravity-driven automatic watering"],
      ["DELIVERABLE", "System design + pitch"],
      ["VENUE", "Fontys University of Applied Sciences"],
    ],
    blueprint: "greenlift",
    mediaId: "eng-greenlift",
  },
  {
    id: "flying-start-hovercraft",
    code: "PRJ-05",
    title: "Flying Start Hovercraft",
    context: "YEAR 1 · DESIGN & RACE",
    summary: "First-year mechanical design, aerodynamics, and competitive racing build.",
    tags: ["MECHANICAL DESIGN", "AERODYNAMICS", "RACING"],
    specs: [
      ["PROGRAM", "First-year “Flying Start” build"],
      ["SCOPE", "Mechanical design · aerodynamics"],
      ["VALIDATION", "Competitive racing"],
    ],
    blueprint: "hovercraft",
    mediaId: "eng-hovercraft",
  },
];

/* ──────────────────────────────────────────────────────────────────────────
 *  03 — CAREER & INDUSTRY TIMELINE (newest first)
 * ────────────────────────────────────────────────────────────────────────── */
export const CAREER_SECTION = {
  headline: ["CAREER &", "INDUSTRY TIMELINE"],
  intro:
    "Five stops between an Italian assembly floor and Eindhoven’s high-tech manufacturing corridor — newest first.",
} as const;

export interface CareerEntry {
  id: string;
  period: string;
  role: string;
  company: string;
  location: string;
  summary: string;
  tag: string;
  current?: boolean;
}

export const CAREER: ReadonlyArray<CareerEntry> = [
  {
    id: "prodrive",
    period: "NOV 2026 – PRESENT",
    role: "Assembly Technician",
    company: "Prodrive Technologies",
    location: "Eindhoven, NL",
    summary: "High-tech electronics & mechatronic sub-assembly in a precision manufacturing environment.",
    tag: "HIGH-TECH MANUFACTURING",
    current: true,
  },
  {
    id: "lidl",
    period: "NOV 2025 – OCT 2026",
    role: "Store Associate",
    company: "Lidl Netherlands",
    location: "Eindhoven, NL",
    summary: "High-tempo retail operations and logistics while studying full-time abroad.",
    tag: "OPERATIONS & LOGISTICS",
  },
  {
    id: "victoria",
    period: "NOV 2024 – JUL 2025",
    role: "Kickboxing & Muay Thai Instructor",
    company: "Victoria Fitness Club",
    location: "Borgo San Martino, IT",
    summary: "Coached adult and youth fighters in technical striking, conditioning, and ring strategy.",
    tag: "COACHING",
  },
  {
    id: "cabutto",
    period: "JUN 2022",
    role: "Mechanical Designer Intern",
    company: "Studio Cabutto",
    location: "Cherasco, IT",
    summary: "3D CAD modeling and technical drafting for industrial machinery.",
    tag: "CAD INTERNSHIP",
  },
  {
    id: "livetech",
    period: "JUN 2021 – JUL 2021",
    role: "Mechanical Assembler Intern",
    company: "Live Tech S.R.L.",
    location: "Monticello d'Alba, IT",
    summary: "Hands-on assembly of automated packaging systems.",
    tag: "ASSEMBLY INTERNSHIP",
  },
];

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
  /** MEDIA_MANIFEST id opened from the flight log. */
  mediaId?: string;
}

export const TRAVEL_STOPS: ReadonlyArray<TravelStop> = [
  // Core trajectory
  { id: "puglia", name: "Puglia", region: "Italy", country: "IT", role: "ROOTS", lat: 41.0, lon: 16.7, mediaId: "travel-puglia" },
  { id: "cherasco", name: "Cherasco", region: "Piedmont, Italy", country: "IT", role: "UPBRINGING", lat: 44.65, lon: 7.86, mediaId: "travel-cherasco" },
  { id: "eindhoven", name: "Eindhoven", region: "Netherlands", country: "NL", role: "BASE", lat: 51.4416, lon: 5.4697, mediaId: "travel-eindhoven" },
  // Stops
  { id: "malaga", name: "Málaga", region: "Spain", country: "ES", role: "STOP", lat: 36.7213, lon: -4.4214, mediaId: "travel-malaga" },
  { id: "granada", name: "Granada", region: "Spain", country: "ES", role: "STOP", lat: 37.1773, lon: -3.5986, mediaId: "travel-granada" },
  { id: "valencia", name: "Valencia", region: "Spain", country: "ES", role: "STOP", lat: 39.4699, lon: -0.3763, mediaId: "travel-valencia" },
  { id: "dusseldorf", name: "Düsseldorf", region: "Germany", country: "DE", role: "STOP", lat: 51.2277, lon: 6.7735, mediaId: "travel-dusseldorf" },
  { id: "entracque", name: "Entracque Via Ferrata", region: "Italian Alps", country: "IT", role: "STOP", lat: 44.24, lon: 7.4, mediaId: "travel-entracque" },
  { id: "florence", name: "Florence", region: "Italy", country: "IT", role: "STOP", lat: 43.7696, lon: 11.2558, mediaId: "travel-florence" },
  { id: "dublin", name: "Dublin", region: "Ireland", country: "IE", role: "STOP", lat: 53.3498, lon: -6.2603, mediaId: "travel-dublin" },
  { id: "birmingham", name: "Birmingham", region: "United Kingdom", country: "GB", role: "STOP", lat: 52.4862, lon: -1.8904, mediaId: "travel-birmingham" },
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
    { cmd: "cat status.log", out: `STATUS: ${SITE.status}` },
    { cmd: "locate --base", out: "51.4416° N, 5.4697° E — EINDHOVEN, NL" },
  ],
  stack: ["NEXT.JS", "THREE.JS", "GSAP", "LENIS"],
} as const;

/* ──────────────────────────────────────────────────────────────────────────
 *  MEDIA (re-exported so content + image paths are importable from one place)
 * ────────────────────────────────────────────────────────────────────────── */
export { FEATURED_MEDIA, MEDIA_CATEGORIES, MEDIA_MANIFEST } from "./MEDIA_MANIFEST";
export type { FallbackKind, MediaCategory, MediaItem, ResolvedMedia } from "./MEDIA_MANIFEST";
