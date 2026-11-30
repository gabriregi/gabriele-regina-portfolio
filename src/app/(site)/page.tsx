import CareerTimeline from "@/components/CareerTimeline";
import CombatArena from "@/components/CombatArena";
import ContactTerminal from "@/components/ContactTerminal";
import EngineeringHorizontal from "@/components/EngineeringHorizontal";
import Hero from "@/components/Hero";
import MusicEqualizer from "@/components/MusicEqualizer";
import TravelGallery from "@/components/TravelGallery";
import { BASE_LOCATION } from "@/data/portfolio";
import {
  getEducation,
  getExperience,
  getMartialArts,
  getPhotos,
  getProfile,
  getProjects,
  getTravel,
  resolveCv,
  SITE_URL,
} from "@/lib/content.server";

export default async function Home() {
  // All personal content comes from the CMS (/keystatic → /content); images are
  // resolved against /public so missing files render as framed placeholders.
  const [profile, projects, experience, education, martialArts, travel, photos] = await Promise.all([
    getProfile(),
    getProjects(),
    getExperience(),
    getEducation(),
    getMartialArts(),
    getTravel(),
    getPhotos(),
  ]);
  const cv = resolveCv();

  /** schema.org Person — connects the site to the LinkedIn profile for search engines. */
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "Person",
    name: profile.name,
    url: SITE_URL,
    description: profile.bio,
    jobTitle: profile.roles[0],
    alumniOf: education.map((item) => ({ "@type": "CollegeOrUniversity", name: item.school })),
    knowsAbout: profile.skills.map((skill) => skill.name),
    homeLocation: {
      "@type": "Place",
      name: "Eindhoven, Netherlands",
      geo: { "@type": "GeoCoordinates", latitude: BASE_LOCATION.lat, longitude: BASE_LOCATION.lon },
    },
    sameAs: [profile.linkedin, profile.github, profile.instagram].filter(Boolean),
  };

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }}
      />
      <main id="main" className="relative z-10">
        <Hero name={profile.name} roles={profile.roles} bio={profile.bio} linkedin={profile.linkedin} />
        <EngineeringHorizontal
          projects={projects}
          education={education}
          skills={profile.skills}
          portrait={profile.portrait}
          name={profile.name}
        />
        <CareerTimeline experience={experience} linkedin={profile.linkedin} />
        <CombatArena highlights={martialArts} />
        <MusicEqualizer />
        <TravelGallery travel={travel} photos={photos} />
      </main>
      <ContactTerminal
        cv={cv}
        name={profile.name}
        status={profile.status}
        links={{ linkedin: profile.linkedin, github: profile.github, instagram: profile.instagram, email: profile.email || null }}
      />
    </>
  );
}
