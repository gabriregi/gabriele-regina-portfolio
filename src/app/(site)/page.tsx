import CareerTimeline from "@/components/CareerTimeline";
import CombatArena from "@/components/CombatArena";
import ContactTerminal from "@/components/ContactTerminal";
import EngineeringHorizontal from "@/components/EngineeringHorizontal";
import Hero from "@/components/Hero";
import MusicEqualizer from "@/components/MusicEqualizer";
import TravelGallery from "@/components/TravelGallery";
import { BASE_LOCATION, HERO, LAB, SITE, SOCIAL_LINKS } from "@/data/portfolio";
import { resolveCv, resolveMedia } from "@/lib/media.server";

/** schema.org Person — helps search engines connect the site to the LinkedIn profile. */
const jsonLd = {
  "@context": "https://schema.org",
  "@type": "Person",
  name: SITE.name,
  url: SITE.url,
  description: HERO.bio,
  jobTitle: HERO.tagline[0],
  alumniOf: { "@type": "CollegeOrUniversity", name: LAB.education[0].school },
  knowsAbout: LAB.toolchain.map((tool) => tool.name),
  homeLocation: {
    "@type": "Place",
    name: "Eindhoven, Netherlands",
    geo: { "@type": "GeoCoordinates", latitude: BASE_LOCATION.lat, longitude: BASE_LOCATION.lon },
  },
  sameAs: [SOCIAL_LINKS.linkedin, SOCIAL_LINKS.github, SOCIAL_LINKS.instagram].filter(Boolean),
};

export default function Home() {
  // Resolved on the server: which media slots have real photos, and whether the CV exists.
  const media = resolveMedia();
  const cv = resolveCv();

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }}
      />
      <main id="main" className="relative z-10">
        <Hero />
        <EngineeringHorizontal media={media} />
        <CareerTimeline />
        <CombatArena media={media} />
        <MusicEqualizer />
        <TravelGallery media={media} />
      </main>
      <ContactTerminal cv={cv} />
    </>
  );
}
