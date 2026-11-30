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

## 1 · Edit content without code — `/keystatic`

Run `npm run dev` and open **http://localhost:3000/keystatic**. Everything personal is edited there and saved
as JSON in `/content` (images go to `/public/images/…`):

| Dashboard entry | Feeds |
| --- | --- |
| Profile & Bio | hero name / roles / bio, portrait, **LinkedIn**, GitHub, Instagram, email, toolchain, status |
| Experience · Education | career timeline, academic panel, CV |
| Projects | Engineering Lab cards (cover photo, schematic choice, specs, tags) |
| Kickboxing & Muay Thai | Arena photo cards |
| Travel highlights | travel photo cards (+ the flight-log "OPEN FRAME" button) |
| Photo album | home Visual Archive preview + `/photography` |

The LinkedIn URL is set once (Profile & Bio) and used by the nav, hero, career strip, terminal footer,
structured data and CV. Empty links show as "PENDING" chips in the footer.

**Edit on the live site (GitHub mode, one-time):** add `NEXT_PUBLIC_KEYSTATIC_STORAGE=github` in Vercel, run
`NEXT_PUBLIC_KEYSTATIC_STORAGE=github npm run dev`, open `/keystatic` and let Keystatic create a GitHub App for
`gabriregi/gabriele-regina-portfolio`. Copy the four generated values (`KEYSTATIC_GITHUB_CLIENT_ID`,
`KEYSTATIC_GITHUB_CLIENT_SECRET`, `KEYSTATIC_SECRET`, `NEXT_PUBLIC_KEYSTATIC_GITHUB_APP_SLUG`) into Vercel and add
`https://<your-domain>/api/keystatic/github/oauth/callback` as the app's callback URL. Saves then commit to GitHub
and Vercel redeploys.

## 2 · Photos

```
public/images/  profile/  projects/  martial-arts/  travel/  gallery/
```

Upload through Keystatic, or drop a file named after the entry's slug — e.g. `public/images/profile/portrait.jpg`,
`public/images/projects/greenlift.jpg`, `public/images/travel/puglia.jpg` (`.jpg .jpeg .png .webp .avif`).
Empty slots show a HUD placeholder with the exact path. Project cards keep their engineering schematic until a
cover photo exists. Extra images dropped into `public/images/gallery/` join the album automatically.

## 3 · Themes

Dark (the original engineering HUD) is the default; the navbar toggle switches to a drafting-paper light theme.
Colours are CSS variables in `src/app/globals.css` (`:root/.dark` and `.light`); the 3D hero's blueprint phase
re-inks itself for the light theme.

## 4 · Spotify (Sonic Frequency)

1. Create an app at <https://developer.spotify.com/dashboard> with redirect URI **`http://127.0.0.1:8888/callback`**.
2. Copy `.env.example` → `.env.local`, fill `SPOTIFY_CLIENT_ID` and `SPOTIFY_CLIENT_SECRET`.
3. `npm run spotify:auth` → open the link, approve, paste the printed `SPOTIFY_REFRESH_TOKEN=…` into `.env.local`.
4. Add the three variables in Vercel and redeploy.

With keys, Sonic Frequency shows the current / last played track (also on the vinyl label) and top 5 tracks and
artists (4 weeks / 6 months). Without keys it keeps the curated rotation and shows "SPOTIFY // NOT CONNECTED".
`/api/spotify` is CDN-cached (`s-maxage=60, stale-while-revalidate=300`).

## 5 · Structure

```
src/
  app/
    layout.tsx               fonts (Syne / Inter / JetBrains Mono) + metadata
    (site)/layout.tsx        background, Lenis, preloader, nav, cursor
    (site)/page.tsx          the seven sections (+ JSON-LD)
    (site)/photography/      photo album (filters + lightbox)
    (print)/cv/page.tsx      print-ready CV built from the CMS content
    keystatic/, api/keystatic/  CMS dashboard + API
    api/spotify/             live Spotify route
    opengraph-image.tsx      generated social card
keystatic.config.ts          CMS schema    ·    content/   CMS data (JSON)
  data/
    portfolio.ts             design constants (sections, telemetry, globe stops, arena stats)
    geo/globe.json           generated coastline data (scripts/build-geo.mjs)
  components/
    Preloader · TelemetryCursor · BlueprintBackground · Nav · SmoothScroll
    Hero + hero/HeroCanvas3D           01  WebGL mechanism
    EngineeringHorizontal              02  pinned horizontal lab
    CareerTimeline                     03  scroll-scrubbed trace
    CombatArena                        04  slams + strike counters
    MusicEqualizer                     05  vinyl + live FFT
    TravelGallery + travel/*           06  globe, flight log, travel cards, album preview
    PhotoAlbum · Lightbox · ImageSlot      /photography album, shared lightbox, HUD image slots
    SpotifyPanel · ThemeToggle             live Spotify read-out, dark/light switch
    ContactTerminal                    07  terminal footer + LinkedIn card
    ui/* · visuals/*                   primitives + project schematics
  lib/content.server.ts      CMS reader + image resolution
  lib/spotify.server.ts      Spotify client
  three/
    mech/*                   involute gears, feature-edge shader, spring, assembly
    globe/GlobeScene.ts      travel globe
  lib/                       gsap setup, scroll facade, stores, audio engine, geo math
```

## 6 · Engineering notes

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

## 7 · Optional scripts

```bash
npm run cv:pdf     # print /cv to public/cv/Gabriele-Regina-CV.pdf (needs the site running + Playwright)
npm run spotify:auth   # get a Spotify refresh token
npm run geo:build  # regenerate src/data/geo/globe.json from Natural Earth (world-atlas)
```

## 8 · Credits

Fonts: Syne, Inter, JetBrains Mono (SIL OFL, self-hosted via `next/font`).
Map data: Natural Earth (public domain) via `world-atlas`.
