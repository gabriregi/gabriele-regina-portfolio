import { Experience } from "@/components/sections/Experience";
import { Hero } from "@/components/sections/Hero";
import { Highlights } from "@/components/sections/Highlights";
import { Music } from "@/components/sections/Music";
import { PhotoPreview } from "@/components/sections/PhotoPreview";
import { Projects } from "@/components/sections/Projects";
import {
  getEducation,
  getExperience,
  getMartialArts,
  getPhotos,
  getProfile,
  getProjects,
  getSite,
  getTravel,
  SITE_URL,
} from "@/lib/content.server";

export default async function Home() {
  const [profile, site, projects, experience, education, martialArts, travel, photos] = await Promise.all([
    getProfile(),
    getSite(),
    getProjects(),
    getExperience(),
    getEducation(),
    getMartialArts(),
    getTravel(),
    getPhotos(),
  ]);

  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "Person",
    name: profile.name,
    url: SITE_URL,
    description: profile.bio,
    jobTitle: profile.roles[0],
    alumniOf: education.map((item) => ({ "@type": "EducationalOrganization", name: item.school })),
    knowsAbout: profile.skills.map((skill) => skill.name),
    sameAs: [profile.linkedin, profile.github, profile.instagram].filter(Boolean),
  };

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }}
      />
      <Hero profile={profile} />
      <Projects projects={projects} intro={site.projectsIntro} />
      <Experience profile={profile} experience={experience} education={education} />
      <Highlights
        id="martial-arts"
        index="03 — Kickboxing & Muay Thai"
        title="In the ring"
        intro={site.martialArtsIntro}
        items={martialArts}
        variant="feature"
      />
      <Highlights id="travel" index="04 — Travel" title="Travel" intro={site.travelIntro} items={travel} variant="compact" />
      <PhotoPreview photos={photos} intro={site.photographyIntro} />
      <Music intro={site.musicIntro} note={profile.music} />
    </>
  );
}
