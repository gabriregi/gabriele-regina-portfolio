import type { Metadata } from "next";

import { PhotoAlbum } from "@/components/PhotoAlbum";
import { getPhotos, getSite } from "@/lib/content.server";

export const metadata: Metadata = {
  title: "Photography",
  description: "Personal photography — moments, places, people and situations.",
  alternates: { canonical: "/photography" },
};

export default async function PhotographyPage() {
  const [photos, site] = await Promise.all([getPhotos(), getSite()]);

  return (
    <div className="mx-auto max-w-6xl px-5 pb-24 pt-14 md:px-8 md:pt-24">
      <p className="label">Photography</p>
      <h1 className="mt-6 text-[clamp(2.75rem,8vw,6rem)] font-semibold leading-[0.92] tracking-[-0.05em]">Album</h1>
      <p className="mt-6 max-w-2xl text-lg leading-relaxed text-muted">{site.photographyIntro}</p>
      <div className="mt-14">
        <PhotoAlbum photos={photos} />
      </div>
    </div>
  );
}
