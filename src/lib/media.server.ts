/**
 * Server-only media resolver (runs at build / request time in Server Components).
 *
 * For every MEDIA_MANIFEST slot it checks whether a real file exists in
 * /public/media and, if so, measures it. The client therefore knows up front
 * which tiles are photos and which are procedural placeholders — nothing is
 * ever requested that could 404.
 */
import fs from "node:fs";
import path from "node:path";

import { imageSize } from "image-size";

import {
  MEDIA_CATEGORIES,
  MEDIA_MANIFEST,
  type FallbackKind,
  type MediaCategory,
  type ResolvedMedia,
} from "@/data/MEDIA_MANIFEST";
import { SOCIAL_LINKS } from "@/data/portfolio";

const IMAGE_EXTENSIONS = new Set([".jpg", ".jpeg", ".png", ".webp", ".avif"]);
const PUBLIC_DIR = path.join(process.cwd(), "public");

function listImages(publicDir: string): string[] {
  try {
    return fs
      .readdirSync(path.join(PUBLIC_DIR, publicDir), { withFileTypes: true })
      .filter((entry) => entry.isFile() && IMAGE_EXTENSIONS.has(path.extname(entry.name).toLowerCase()))
      .map((entry) => entry.name)
      .sort((a, b) => a.localeCompare(b));
  } catch {
    return [];
  }
}

function measure(publicPath: string): { width: number; height: number } | null {
  try {
    const buffer = fs.readFileSync(path.join(PUBLIC_DIR, publicPath));
    const { width, height, orientation } = imageSize(buffer);
    if (!width || !height) return null;
    // EXIF orientations 5–8 are rotated 90°: swap to the displayed size.
    return orientation && orientation >= 5 ? { width: height, height: width } : { width, height };
  } catch {
    return null;
  }
}

const baseKey = (fileName: string): string => path.parse(fileName).name.toLowerCase();

const toPublicUrl = (dir: string, fileName: string): string =>
  `${dir}/${fileName}`.split("/").map(encodeURIComponent).join("/");

function titleFromFile(fileName: string): string {
  return path
    .parse(fileName)
    .name.replace(/[-_]+/g, " ")
    .replace(/\s+/g, " ")
    .trim()
    .replace(/\b\p{L}/gu, (c) => c.toUpperCase());
}

function slug(fileName: string): string {
  return path
    .parse(fileName)
    .name.toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
}

export function resolveMedia(): ResolvedMedia[] {
  const filesByDir = new Map<string, string[]>();
  for (const category of MEDIA_CATEGORIES) filesByDir.set(category.dir, listImages(category.dir));

  const claimed = new Set<string>();

  const curated: ResolvedMedia[] = MEDIA_MANIFEST.map((item) => {
    const dir = path.posix.dirname(item.src);
    const wanted = baseKey(path.posix.basename(item.src));
    const match = (filesByDir.get(dir) ?? listImages(dir)).find((name) => baseKey(name) === wanted);

    if (!match) return { ...item, photo: null, width: null, height: null };

    claimed.add(`${dir}/${match}`);
    const size = measure(`${dir}/${match}`);
    return {
      ...item,
      photo: toPublicUrl(dir, match),
      width: size?.width ?? null,
      height: size?.height ?? null,
      aspect: size ? size.width / size.height : item.aspect,
    };
  });

  // Auto-discovered extras: any other image dropped into a category folder.
  const extras: ResolvedMedia[] = [];
  for (const category of MEDIA_CATEGORIES) {
    for (const name of filesByDir.get(category.dir) ?? []) {
      if (claimed.has(`${category.dir}/${name}`)) continue;
      const size = measure(`${category.dir}/${name}`);
      extras.push({
        id: `auto-${category.id}-${slug(name)}`,
        category: category.id as MediaCategory,
        src: `${category.dir}/${name}`,
        title: titleFromFile(name),
        meta: category.label,
        aspect: size ? size.width / size.height : 1,
        fallback: category.fallback as FallbackKind,
        photo: toPublicUrl(category.dir, name),
        width: size?.width ?? null,
        height: size?.height ?? null,
      });
    }
  }

  return [...curated, ...extras];
}

/** Public CV path if the PDF exists in /public, otherwise `null`. */
export function resolveCv(): string | null {
  const cv = SOCIAL_LINKS.cv;
  if (!cv) return null;
  try {
    return fs.statSync(path.join(PUBLIC_DIR, cv)).isFile() ? cv : null;
  } catch {
    return null;
  }
}
