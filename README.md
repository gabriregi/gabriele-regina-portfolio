# Gabriele Regina — Portfolio

Interactive personal portfolio: **industrial precision meets kinetic combat**.
Next.js (App Router) · TypeScript (strict) · Tailwind CSS v4 · GSAP + ScrollTrigger + Flip ·
Framer Motion · Lenis · Three.js / React Three Fiber.

```bash
npm install
npm run dev        # http://localhost:3000
npm run build      # production build (type-checks)
npm run lint       # ESLint (incl. React Compiler rules)
```

---

## 1 · Verify first (2 minutes)

Everything editable lives in **`src/data/portfolio.ts`**.

| What | Where | Status |
| --- | --- | --- |
| LinkedIn URL | `SOCIAL_LINKS.linkedin` (top of the file) | set to `/in/gabriele-regina` — **open it once to confirm** |
| GitHub / Instagram / Email | `SOCIAL_LINKS.github` / `.instagram` / `.email` | `null` → rendered as "PENDING" chips until you fill them in |
| CV | `public/cv/Gabriele-Regina-CV.pdf` | auto-generated from the site data — replace with your own PDF any time |
| Site URL (Open Graph) | `NEXT_PUBLIC_SITE_URL` env var | defaults to `http://localhost:3000` |

## 2 · Swap in your photos (seconds)

Every photo slot is declared in **`src/data/MEDIA_MANIFEST.ts`**.

1. Drop the file into `public/media/<engineering|fights|travels|life>/` using the
   basename from the manifest — e.g. `public/media/life/homemade-ragu.jpg`.
   `.jpg`, `.jpeg`, `.png`, `.webp` and `.avif` all work (the extension does not
   have to match the manifest).
2. Refresh (dev) or rebuild (prod).

The server checks `/public` at build/request time, so:

- a slot **with** a file renders the photo (true aspect ratio, `next/image`);
- a slot **without** one renders a seeded procedural SVG blueprint — no request
  is ever made for a missing file, so nothing can 404;
- **any extra image** dropped into a category folder is auto-discovered and
  appended to the archive (title derived from the file name).

Project cards (`PROJECTS[].mediaId`), the Arena strip (`FEATURED_MEDIA.arena`)
and the flight-log frames (`TRAVEL_STOPS[].mediaId`) all read from the same
manifest.

## 3 · Structure

```
src/
  app/
    layout.tsx               fonts (Syne / Inter / JetBrains Mono) + metadata
    (site)/layout.tsx        background, Lenis, preloader, nav, cursor
    (site)/page.tsx          the seven sections (+ JSON-LD)
    (print)/cv/page.tsx      print-ready CV built from portfolio.ts
    opengraph-image.tsx      generated social card
  data/
    portfolio.ts             ALL content + SOCIAL_LINKS  ← edit me
    MEDIA_MANIFEST.ts        photo slots
    geo/globe.json           generated coastline data (scripts/build-geo.mjs)
  components/
    Preloader · TelemetryCursor · BlueprintBackground · Nav · SmoothScroll
    Hero + hero/HeroCanvas3D           01  WebGL mechanism
    EngineeringHorizontal              02  pinned horizontal lab
    CareerTimeline                     03  scroll-scrubbed trace
    CombatArena                        04  slams + strike counters
    MusicEqualizer                     05  vinyl + live FFT
    TravelGallery + travel/*           06  globe, flight log, archive, lightbox
    ContactTerminal                    07  terminal footer + LinkedIn card
    ui/* · visuals/*                   primitives + procedural placeholders
  three/
    mech/*                   involute gears, feature-edge shader, spring, assembly
    globe/GlobeScene.ts      travel globe
  lib/                       gsap setup, scroll facade, stores, audio engine, geo math
```

## 4 · Engineering notes

- **GSAP** is imported only from `src/lib/gsap.ts` (plugins registered once).
  Every animation lives inside `useGSAP()` (a `gsap.context`) scoped to its
  component, with `gsap.matchMedia()` for desktop / touch / reduced-motion
  variants — everything reverts cleanly under React Strict Mode.
- **Lenis** is driven by `gsap.ticker` and forwards `scroll` to
  `ScrollTrigger.update`, so scrolling, triggers and tweens share one clock.
  Reduced-motion users get native scrolling.
- **Compositor-only motion**: DOM animation is limited to `transform`,
  `opacity` and `clip-path` (cursor, spotlight grid, bento glow, timeline trace,
  slams, drawers, masonry Flip).
- **Hero WebGL** (`src/three/mech`): true involute gear profiles with correct
  planetary kinematics (Willis equation, ring fixed, i = 4.5:1), a parametric
  closed-end coil spring rebuilt analytically each frame, and a
  mass–spring–damper integrated at 240 Hz that is excited by cursor velocity,
  scroll velocity and clicks. One `MeshStandardMaterial` is patched so a scan
  front sweeps between a hidden-line CAD blueprint (feature edges via baked
  barycentric attributes) and brushed-metal PBR lit by a procedural studio —
  no HDRI download.
- **Sonic section**: audio is synthesized live by `src/lib/audio/SonicEngine.ts`
  (Web Audio oscillators + noise, look-ahead scheduler) so the equalizer shows
  real FFT data without shipping any recordings. Nothing plays until the
  visitor presses play; the AudioContext is created on that gesture.
- **Performance**: both canvases are code-split (`next/dynamic`, `ssr: false`),
  render only while on screen, and adapt DPR with `PerformanceMonitor`. The hero
  ships a server-rendered SVG blueprint that doubles as the no-WebGL fallback.
- `three` is pinned to **0.182** — the newest release that React Three Fiber 9.8
  runs on without logging a `THREE.Clock` deprecation warning.

## 5 · Optional scripts

```bash
npm run cv:pdf     # print /cv to public/cv/Gabriele-Regina-CV.pdf (needs the site running + Playwright)
npm run geo:build  # regenerate src/data/geo/globe.json from Natural Earth (world-atlas)
```

## 6 · Credits

Fonts: Syne, Inter, JetBrains Mono (SIL OFL, self-hosted via `next/font`).
Map data: Natural Earth (public domain) via `world-atlas`.
