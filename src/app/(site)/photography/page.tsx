import { ArrowLeft } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";

import { PhotoAlbum } from "@/components/PhotoAlbum";
import { TitleBlock } from "@/components/ui/TitleBlock";
import { getPhotos, getSite } from "@/lib/content.server";

export const metadata: Metadata = {
  title: "Photography",
  description: "Personal photography — moments, places, people and situations.",
  alternates: { canonical: "/photography" },
};

export default async function PhotographyPage() {
  const [photos, site] = await Promise.all([getPhotos(), getSite()]);

  return (
    <main id="main" className="relative z-10 mx-auto max-w-[1480px] px-5 pb-32 pt-32 md:px-10 lg:pt-40">
      <Link href="/#archive" className="telemetry inline-flex items-center gap-2 text-ash transition-colors hover:text-amber">
        <ArrowLeft size={13} aria-hidden="true" /> BACK TO COORDINATES
      </Link>
      <TitleBlock section="archive" className="mt-8" />
      <h1 className="mt-6 font-display text-[clamp(2.6rem,8.6vw,8rem)] font-extrabold uppercase leading-[0.9] tracking-[-0.035em] text-titanium">
        Photo <span className="text-outline">album</span>
      </h1>
      <p className="mt-6 max-w-[54ch] text-[15px] leading-relaxed text-fog md:text-base">{site.photographyIntro}</p>
      <div className="mt-14">
        <PhotoAlbum photos={photos} />
      </div>
    </main>
  );
}
