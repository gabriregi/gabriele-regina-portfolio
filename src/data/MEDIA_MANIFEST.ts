/**
 * ════════════════════════════════════════════════════════════════════════════
 *  MEDIA_MANIFEST — every photo slot on the site lives here.
 * ════════════════════════════════════════════════════════════════════════════
 *
 *  HOW TO SWAP IN A REAL PHOTO (takes seconds):
 *
 *    1. Drop the file into /public/media/<category>/ using the basename listed
 *       in `src` below, e.g.  public/media/life/homemade-ragu.jpg
 *       Any of .jpg / .jpeg / .png / .webp / .avif works — the extension in the
 *       manifest does not have to match.
 *    2. Refresh (dev) or rebuild (prod). The procedural placeholder is replaced
 *       automatically and the tile adopts the photo's true aspect ratio.
 *
 *  BONUS — zero-config extras: any additional image dropped into one of the
 *  four category folders is auto-discovered and appended to the archive
 *  (title derived from the filename). Add an entry here only when you want a
 *  custom title, caption or ordering.
 *
 *  Until a file exists, each slot renders a procedural SVG visual — nothing
 *  is ever requested from the network, so there are no broken images.
 */

export type MediaCategory = "engineering" | "fights" | "travels" | "life";

/** Procedural placeholder families (see components/visuals/ProceduralVisual). */
export type FallbackKind =
  | "gear" // involute gear drawing with dimensions
  | "schematic" // lumped-parameter / block schematic
  | "mesh" // FEM-style wire surface
  | "impact" // strike rings + vectors
  | "ring" // top-down ring geometry
  | "topo" // contour lines + waypoint
  | "skyline" // city elevation drawing
  | "plate" // plating / composition diagram
  | "wave"; // waveform

export interface MediaItem {
  /** Stable id — React keys, lightbox, deterministic placeholder seed. */
  id: string;
  category: MediaCategory;
  /** Public path. The file belongs at `public` + src. */
  src: string;
  title: string;
  /** Short mono metadata line (place / event / tool). */
  meta: string;
  caption?: string;
  /** Placeholder aspect ratio (width / height) — real photos override it. */
  aspect: number;
  fallback: FallbackKind;
}

/** A manifest slot after the server checked /public for a real file. */
export interface ResolvedMedia extends MediaItem {
  /** Public URL of the real photo, or `null` while the slot is a placeholder. */
  photo: string | null;
  /** Intrinsic pixel size of the photo (null for placeholders). */
  width: number | null;
  height: number | null;
}

export const MEDIA_CATEGORIES: ReadonlyArray<{
  id: MediaCategory;
  label: string;
  dir: string;
  fallback: FallbackKind;
}> = [
  { id: "engineering", label: "ENGINEERING", dir: "/media/engineering", fallback: "gear" },
  { id: "fights", label: "FIGHTS", dir: "/media/fights", fallback: "impact" },
  { id: "travels", label: "TRAVELS", dir: "/media/travels", fallback: "topo" },
  { id: "life", label: "LIFE & COOKING", dir: "/media/life", fallback: "plate" },
];

export const MEDIA_MANIFEST: ReadonlyArray<MediaItem> = [
  /* ── ENGINEERING ─────────────────────────────────────────────────────── */
  {
    id: "eng-pipette-cleaner",
    category: "engineering",
    src: "/media/engineering/pipette-tip-cleaner.jpg",
    title: "Automated Pipette Tip Cleaner",
    meta: "EXPO 21 · CIRCOLAB",
    caption: "6-stage benchtop mechatronic cleaning system — group leader.",
    aspect: 4 / 3,
    fallback: "schematic",
  },
  {
    id: "eng-vertical-jump",
    category: "engineering",
    src: "/media/engineering/vertical-jump-model.jpg",
    title: "1D Vertical Jump Model",
    meta: "MATLAB / SIMULINK",
    caption: "Lumped-parameter mass–spring–damper model of human takeoff.",
    aspect: 1,
    fallback: "wave",
  },
  {
    id: "eng-corner-hydration",
    category: "engineering",
    src: "/media/engineering/corner-hydration-system.jpg",
    title: "Automated Corner Hydration System",
    meta: "ARDUINO + SIMULINK",
    caption: "Closed-loop state-machine unit for the fight corner.",
    aspect: 4 / 5,
    fallback: "mesh",
  },
  {
    id: "eng-greenlift",
    category: "engineering",
    src: "/media/engineering/greenlift.jpg",
    title: "GreenLift",
    meta: "FONTYS · PITCH",
    caption: "Gravity-driven automatic plant watering system.",
    aspect: 3 / 4,
    fallback: "schematic",
  },
  {
    id: "eng-hovercraft",
    category: "engineering",
    src: "/media/engineering/flying-start-hovercraft.jpg",
    title: "Flying Start Hovercraft",
    meta: "FIRST-YEAR BUILD",
    caption: "Mechanical design, aerodynamics and a competitive race.",
    aspect: 16 / 10,
    fallback: "mesh",
  },
  {
    id: "eng-cad",
    category: "engineering",
    src: "/media/engineering/cad-workstation.jpg",
    title: "CAD — SolidWorks & Siemens NX",
    meta: "CERTIFIED",
    aspect: 1,
    fallback: "gear",
  },

  /* ── FIGHTS ──────────────────────────────────────────────────────────── */
  {
    id: "fight-european",
    category: "fights",
    src: "/media/fights/european-championship.jpg",
    title: "European Champion",
    meta: "KICKBOXING",
    caption: "Recognized at the Alba Sports Awards.",
    aspect: 4 / 5,
    fallback: "impact",
  },
  {
    id: "fight-italian",
    category: "fights",
    src: "/media/fights/italian-nationals.jpg",
    title: "4× Italian National Champion",
    meta: "ITALY",
    aspect: 1,
    fallback: "ring",
  },
  {
    id: "fight-worlds",
    category: "fights",
    src: "/media/fights/world-championships.jpg",
    title: "World Championships",
    meta: "5TH PLACE",
    aspect: 4 / 3,
    fallback: "impact",
  },
  {
    id: "fight-alba",
    category: "fights",
    src: "/media/fights/alba-sports-awards.jpg",
    title: "Alba Sports Awards",
    meta: "RECOGNITION",
    aspect: 3 / 4,
    fallback: "ring",
  },
  {
    id: "fight-eindhoven",
    category: "fights",
    src: "/media/fights/eindhoven-fight-camp.jpg",
    title: "Impact Fight Team / Powerhouse 040",
    meta: "EINDHOVEN, NL",
    caption: "Active competitor — 5-day strength & hypertrophy split.",
    aspect: 4 / 5,
    fallback: "impact",
  },

  /* ── TRAVELS ─────────────────────────────────────────────────────────── */
  {
    id: "travel-puglia",
    category: "travels",
    src: "/media/travels/puglia.jpg",
    title: "Puglia",
    meta: "ROOTS · IT",
    aspect: 4 / 3,
    fallback: "topo",
  },
  {
    id: "travel-cherasco",
    category: "travels",
    src: "/media/travels/cherasco-piedmont.jpg",
    title: "Cherasco, Piedmont",
    meta: "UPBRINGING · IT",
    aspect: 4 / 5,
    fallback: "topo",
  },
  {
    id: "travel-eindhoven",
    category: "travels",
    src: "/media/travels/eindhoven.jpg",
    title: "Eindhoven",
    meta: "BASE · NL",
    aspect: 1,
    fallback: "skyline",
  },
  {
    id: "travel-malaga",
    category: "travels",
    src: "/media/travels/malaga.jpg",
    title: "Málaga",
    meta: "ANDALUSIA · ES",
    aspect: 3 / 4,
    fallback: "topo",
  },
  {
    id: "travel-granada",
    category: "travels",
    src: "/media/travels/granada.jpg",
    title: "Granada",
    meta: "ANDALUSIA · ES",
    aspect: 4 / 3,
    fallback: "skyline",
  },
  {
    id: "travel-valencia",
    category: "travels",
    src: "/media/travels/valencia.jpg",
    title: "Valencia",
    meta: "ES",
    aspect: 1,
    fallback: "topo",
  },
  {
    id: "travel-dusseldorf",
    category: "travels",
    src: "/media/travels/dusseldorf.jpg",
    title: "Düsseldorf",
    meta: "DE",
    aspect: 4 / 5,
    fallback: "skyline",
  },
  {
    id: "travel-entracque",
    category: "travels",
    src: "/media/travels/entracque-via-ferrata.jpg",
    title: "Entracque Via Ferrata",
    meta: "ITALIAN ALPS",
    aspect: 3 / 4,
    fallback: "topo",
  },
  {
    id: "travel-florence",
    category: "travels",
    src: "/media/travels/florence.jpg",
    title: "Florence",
    meta: "TUSCANY · IT",
    aspect: 4 / 3,
    fallback: "skyline",
  },
  {
    id: "travel-dublin",
    category: "travels",
    src: "/media/travels/dublin.jpg",
    title: "Dublin",
    meta: "IE",
    aspect: 1,
    fallback: "skyline",
  },
  {
    id: "travel-birmingham",
    category: "travels",
    src: "/media/travels/birmingham.jpg",
    title: "Birmingham",
    meta: "UK",
    aspect: 4 / 5,
    fallback: "skyline",
  },

  /* ── LIFE & COOKING ──────────────────────────────────────────────────── */
  {
    id: "life-ragu",
    category: "life",
    src: "/media/life/homemade-ragu.jpg",
    title: "Homemade Italian Ragù",
    meta: "COOKING",
    aspect: 4 / 5,
    fallback: "plate",
  },
  {
    id: "life-burger",
    category: "life",
    src: "/media/life/gourmet-burger.jpg",
    title: "Gourmet Burgers",
    meta: "COOKING",
    aspect: 1,
    fallback: "plate",
  },
  {
    id: "life-city-01",
    category: "life",
    src: "/media/life/city-photography-01.jpg",
    title: "City Photography",
    meta: "STREET",
    aspect: 3 / 4,
    fallback: "skyline",
  },
  {
    id: "life-city-02",
    category: "life",
    src: "/media/life/city-photography-02.jpg",
    title: "City Photography",
    meta: "AFTER DARK",
    aspect: 4 / 3,
    fallback: "skyline",
  },
  {
    id: "life-trumpet",
    category: "life",
    src: "/media/life/trumpet.jpg",
    title: "Trumpet",
    meta: "10 YEARS · BRASS",
    aspect: 1,
    fallback: "wave",
  },
];

/**
 * Photos used directly by other sections (project cards, arena strip).
 * Values are MEDIA_MANIFEST ids.
 */
export const FEATURED_MEDIA = {
  arena: ["fight-european", "fight-worlds", "fight-eindhoven"],
} as const;
