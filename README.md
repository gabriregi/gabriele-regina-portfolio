# Gabriele Regina — Portfolio

Minimal personal portfolio. Next.js (App Router) · TypeScript · Tailwind CSS v4 ·
next-themes (light / dark) · Keystatic CMS · Spotify Web API.

```bash
npm install
npm run dev          # http://localhost:3000   ·   content dashboard: http://localhost:3000/keystatic
npm run build        # production build
npm run lint         # ESLint
npm run typecheck    # TypeScript
```

---

## 1 · Edit content without code — `/keystatic`

Open **http://localhost:3000/keystatic**. Every word and image on the site is editable there:

| Dashboard entry | What it controls |
| --- | --- |
| Profile & Bio | name, roles, bio, location, portrait, **LinkedIn**, email, GitHub, Instagram, toolchain |
| Section intros | the short text under each section title |
| Experience / Education | the career section and the CV |
| Projects | title, description, tags, technical details, cover image, links |
| Kickboxing & Muay Thai / Travel highlights | the two highlight grids |
| Photo album | photos with caption, location, date and category |

Saving writes clean JSON to `/content` and uploads images to `/public/images/…`.
Commit and push, and the live site updates.

**Links are centralized**: the LinkedIn URL in *Profile & Bio* feeds the nav, hero,
experience section, footer, structured data and CV. Empty fields (GitHub, Instagram,
email) are simply hidden.

### Editing on the live site (GitHub mode, one-time setup)

1. In Vercel → Settings → Environment Variables add `NEXT_PUBLIC_KEYSTATIC_STORAGE=github`.
2. Locally, run `NEXT_PUBLIC_KEYSTATIC_STORAGE=github npm run dev` and open `/keystatic`.
   Keystatic offers to **create a GitHub App** for `gabriregi/gabriele-regina-portfolio`
   and writes `KEYSTATIC_GITHUB_CLIENT_ID`, `KEYSTATIC_GITHUB_CLIENT_SECRET`,
   `KEYSTATIC_SECRET` and `NEXT_PUBLIC_KEYSTATIC_GITHUB_APP_SLUG` to `.env`.
3. Copy those four values into Vercel, and in the GitHub App settings add the callback URL
   `https://<your-domain>/api/keystatic/github/oauth/callback`.
4. Redeploy. `https://<your-domain>/keystatic` now saves straight to GitHub, and
   Vercel redeploys automatically.

## 2 · Images

```
public/images/
  profile/        portrait
  projects/       project covers
  martial-arts/   fights, training, titles
  travel/         trips
  gallery/        photo album
```

Upload through Keystatic, **or** drop a file named after the entry's slug, e.g.
`public/images/projects/greenlift.jpg` or `public/images/profile/portrait.jpg`
(`.jpg .jpeg .png .webp .avif`). Until a file exists, each slot shows a quiet 1px frame
with the exact path to use, so the layout never breaks. Any extra image dropped into
`public/images/gallery/` appears in the album automatically.

## 3 · Spotify (2 minutes)

1. Create an app at <https://developer.spotify.com/dashboard> and add the redirect URI
   **`http://127.0.0.1:8888/callback`** (Spotify no longer accepts `localhost`).
2. Copy `.env.example` to `.env.local` and fill in `SPOTIFY_CLIENT_ID` and `SPOTIFY_CLIENT_SECRET`.
3. Run `npm run spotify:auth`, open the printed link, approve, and paste the printed
   `SPOTIFY_REFRESH_TOKEN=…` line into `.env.local`.
4. Add the same three variables in Vercel and redeploy.

`/api/spotify?range=short_term|medium_term` refreshes the token server-side, returns the
current (or last played) track plus top 5 tracks and artists, and is CDN-cached
(`s-maxage=60, stale-while-revalidate=300`). Without the keys the widget shows a
"not connected" state instead of failing.

## 4 · Structure

```
keystatic.config.ts          CMS schema (local in dev, GitHub when NEXT_PUBLIC_KEYSTATIC_STORAGE=github)
content/                     all site content as JSON (edited via /keystatic)
src/app/
  layout.tsx                 fonts, theme provider, metadata / Open Graph
  (site)/page.tsx            home: hero, projects, experience, martial arts, travel, album preview, music
  (site)/photography/        full album with filters + lightbox
  (print)/cv/                print-ready CV from the same content
  keystatic/, api/keystatic/ CMS UI and API
  api/spotify/               Spotify route
src/components/              Nav, Footer, ThemeToggle, ImageSlot, PhotoAlbum, Lightbox, SpotifyWidget, sections/*
src/lib/content.server.ts    content reader + image resolution
src/lib/spotify.server.ts    Spotify client
scripts/                     spotify-auth.mjs, generate-cv.mjs
```

## 5 · Other scripts

```bash
npm run cv:pdf     # print /cv to public/cv/Gabriele-Regina-CV.pdf (site must be running; needs Playwright)
```
