/**
 * Server-only content access. Everything on the site is read from /content
 * (edited at /keystatic) and images are resolved against /public on disk, so
 * a missing file degrades to a framed placeholder instead of a broken image.
 */
import fs from "node:fs";
import path from "node:path";

import { createReader } from "@keystatic/core/reader";
import { imageSize } from "image-size";
import { cache } from "react";

import keystaticConfig from "../../keystatic.config";

const reader = createReader(process.cwd(), keystaticConfig);
const PUBLIC_DIR = path.join(process.cwd(), "public");
const IMAGE_EXT = [".jpg", ".jpeg", ".png", ".webp", ".avif"];

export interface Img {
  src: string;
  width: number;
  height: number;
}

/** An image slot: the real image when it exists, plus the path to drop one in. */
export interface Slot {
  image: Img | null;
  hint: string;
}

export type PhotoCategory = "moments" | "places" | "people" | "situations";

export interface Photo {
  id: string;
  caption: string;
  description: string;
  credit: string;
  location: string;
  date: string | null;
  category: PhotoCategory;
  image: Img | null;
  hint: string;
}

function measure(publicPath: string): Img | null {
  try {
    const buffer = fs.readFileSync(path.join(PUBLIC_DIR, decodeURI(publicPath)));
    const { width, height, orientation } = imageSize(buffer);
    if (!width || !height) return null;
    const rotated = orientation !== undefined && orientation >= 5;
    return { src: encodeURI(publicPath), width: rotated ? height : width, height: rotated ? width : height };
  } catch {
    return null;
  }
}

/** CMS upload first, then the drop-in convention /images/<dir>/<slug>.<ext>. */
function resolveSlot(stored: string | null | undefined, dir: string, slug: string): Slot {
  if (stored) {
    const image = measure(stored);
    if (image) return { image, hint: stored.replace(/^\//, "") };
  }
  for (const ext of IMAGE_EXT) {
    const candidate = `/images/${dir}/${slug}${ext}`;
    const image = measure(candidate);
    if (image) return { image, hint: candidate.slice(1) };
  }
  return { image: null, hint: `images/${dir}/${slug}.jpg` };
}

const byOrder = <T extends { order: number | null }>(a: T, b: T) => (a.order ?? 0) - (b.order ?? 0);

/* ── Singletons ──────────────────────────────────────────────────────────── */

export const getProfile = cache(async () => {
  const profile = await reader.singletons.profile.readOrThrow();
  return { ...profile, portrait: resolveSlot(profile.portrait, "profile", "portrait") };
});
export type Profile = Awaited<ReturnType<typeof getProfile>>;

export const getSite = cache(async () => reader.singletons.site.readOrThrow());

/* ── Collections ─────────────────────────────────────────────────────────── */

export const getExperience = cache(async () =>
  (await reader.collections.experience.all()).map(({ slug, entry }) => ({ slug, ...entry })).sort(byOrder),
);

export const getEducation = cache(async () =>
  (await reader.collections.education.all()).map(({ slug, entry }) => ({ slug, ...entry })).sort(byOrder),
);

export type Education = Awaited<ReturnType<typeof getEducation>>[number];
export type Experience = Awaited<ReturnType<typeof getExperience>>[number];

export const getProjects = cache(async () =>
  (await reader.collections.projects.all())
    .map(({ slug, entry }) => ({ slug, ...entry, cover: resolveSlot(entry.cover, "projects", slug) }))
    .sort(byOrder),
);
export type Project = Awaited<ReturnType<typeof getProjects>>[number];

async function highlights(kind: "martialArts" | "travel", dir: string) {
  return (await reader.collections[kind].all())
    .map(({ slug, entry }) => ({ slug, ...entry, image: resolveSlot(entry.image, dir, slug) }))
    .sort(byOrder);
}
export const getMartialArts = cache(() => highlights("martialArts", "martial-arts"));
export const getTravel = cache(() => highlights("travel", "travel"));
export type Highlight = Awaited<ReturnType<typeof getTravel>>[number];

/**
 * Album photos: CMS entries (newest first), then any extra image dropped into
 * /public/images/gallery that no entry references yet.
 */
export const getPhotos = cache(async (): Promise<Photo[]> => {
  const entries = await reader.collections.photos.all();
  const claimed = new Set<string>();

  const photos: Photo[] = entries
    .map(({ slug, entry }) => {
      const slot = resolveSlot(entry.image, "gallery", slug);
      if (slot.image) claimed.add(decodeURI(slot.image.src));
      return {
        id: slug,
        caption: entry.caption,
        description: entry.description,
        credit: entry.credit,
        location: entry.location,
        date: entry.date,
        category: entry.category,
        image: slot.image,
        hint: slot.hint,
      };
    })
    .sort((a, b) => (b.date ?? "").localeCompare(a.date ?? ""));

  let files: string[] = [];
  try {
    files = fs.readdirSync(path.join(PUBLIC_DIR, "images/gallery"), { recursive: true }).map(String);
  } catch {
    files = [];
  }
  for (const file of files.sort()) {
    if (!IMAGE_EXT.includes(path.extname(file).toLowerCase())) continue;
    const publicPath = `/images/gallery/${file.split(path.sep).join("/")}`;
    if (claimed.has(publicPath)) continue;
    const image = measure(publicPath);
    if (!image) continue;
    const name = path.parse(file).name;
    photos.push({
      id: `file-${name.toLowerCase().replace(/[^a-z0-9]+/g, "-")}`,
      caption: name.replace(/[-_]+/g, " ").replace(/\b\p{L}/gu, (c) => c.toUpperCase()),
      description: "",
      credit: "",
      location: "",
      date: null,
      category: "moments",
      image,
      hint: publicPath.slice(1),
    });
  }
  return photos;
});

/* ── Links ───────────────────────────────────────────────────────────────── */

export interface SocialLink {
  id: "linkedin" | "github" | "instagram" | "email";
  label: string;
  href: string;
  external: boolean;
}

/** Single source of truth for contact links — empty values are skipped. */
export function socialLinks(profile: Profile): SocialLink[] {
  const links: SocialLink[] = [];
  if (profile.linkedin) links.push({ id: "linkedin", label: "LinkedIn", href: profile.linkedin, external: true });
  if (profile.github) links.push({ id: "github", label: "GitHub", href: profile.github, external: true });
  if (profile.instagram) links.push({ id: "instagram", label: "Instagram", href: profile.instagram, external: true });
  if (profile.email) links.push({ id: "email", label: "Email", href: `mailto:${profile.email}`, external: false });
  return links;
}

export const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000";

const CV_PATH = "/cv/Gabriele-Regina-CV.pdf";

/** Public CV path if the PDF exists in /public, otherwise `null` (footer shows "pending"). */
export function resolveCv(): string | null {
  try {
    return fs.statSync(path.join(PUBLIC_DIR, CV_PATH)).isFile() ? CV_PATH : null;
  } catch {
    return null;
  }
}
