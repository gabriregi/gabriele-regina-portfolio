import { collection, config, fields, singleton } from "@keystatic/core";

/**
 * Keystatic CMS — edit everything at /keystatic.
 *
 *  • Development: `local` storage, files are written straight into this repo.
 *  • Production:  set NEXT_PUBLIC_KEYSTATIC_STORAGE=github on Vercel and every
 *    save becomes a commit on GitHub (see README → "Content dashboard").
 *
 * Content lives in /content as JSON; uploaded images go to /public/images/*.
 */
const storage =
  process.env.NEXT_PUBLIC_KEYSTATIC_STORAGE === "github"
    ? ({ kind: "github", repo: { owner: "gabriregi", name: "gabriele-regina-portfolio" } } as const)
    : ({ kind: "local" } as const);

const order = fields.integer({ label: "Order", description: "Lower numbers appear first.", defaultValue: 0 });

const image = (dir: string, label = "Image") =>
  fields.image({ label, directory: `public/images/${dir}`, publicPath: `/images/${dir}/` });

const highlightSchema = (dir: string) => ({
  title: fields.slug({ name: { label: "Title" } }),
  subtitle: fields.text({ label: "Subtitle", description: "e.g. Recognized at the Alba Sports Awards / Spain" }),
  description: fields.text({ label: "Description", multiline: true }),
  image: image(dir),
  order,
});

export default config({
  storage,
  ui: {
    brand: { name: "Gabriele Regina" },
    navigation: {
      Profile: ["profile", "site"],
      Career: ["experience", "education"],
      Work: ["projects", "martialArts", "travel"],
      Photography: ["photos"],
    },
  },

  singletons: {
    profile: singleton({
      label: "Profile & Bio",
      path: "content/profile",
      format: { data: "json" },
      schema: {
        name: fields.text({ label: "Name", validation: { isRequired: true } }),
        roles: fields.array(fields.text({ label: "Role" }), {
          label: "Roles (shown under the name)",
          itemLabel: (props) => props.value,
        }),
        bio: fields.text({ label: "Short bio", multiline: true }),
        location: fields.text({ label: "Base location" }),
        origin: fields.text({ label: "Origin" }),
        status: fields.text({ label: "Availability / status" }),
        portrait: image("profile", "Portrait"),
        linkedin: fields.url({ label: "LinkedIn URL" }),
        email: fields.text({ label: "Email" }),
        github: fields.url({ label: "GitHub URL" }),
        instagram: fields.url({ label: "Instagram URL" }),
        skills: fields.array(
          fields.object({
            name: fields.text({ label: "Tool / skill" }),
            domain: fields.text({ label: "Domain" }),
            level: fields.select({
              label: "Level",
              options: [
                { label: "Certified", value: "certified" },
                { label: "Experienced", value: "experienced" },
              ],
              defaultValue: "experienced",
            }),
          }),
          { label: "Toolchain", itemLabel: (props) => props.fields.name.value },
        ),
        music: fields.text({ label: "Music note", multiline: true }),
      },
    }),

    site: singleton({
      label: "Section intros",
      path: "content/site",
      format: { data: "json" },
      schema: {
        projectsIntro: fields.text({ label: "Projects intro", multiline: true }),
        martialArtsIntro: fields.text({ label: "Martial arts intro", multiline: true }),
        travelIntro: fields.text({ label: "Travel intro", multiline: true }),
        photographyIntro: fields.text({ label: "Photography intro", multiline: true }),
        musicIntro: fields.text({ label: "Music intro", multiline: true }),
      },
    }),
  },

  collections: {
    experience: collection({
      label: "Experience",
      path: "content/experience/*",
      slugField: "role",
      format: { data: "json" },
      columns: ["company", "start"],
      schema: {
        role: fields.slug({ name: { label: "Role" } }),
        company: fields.text({ label: "Company" }),
        location: fields.text({ label: "Location" }),
        start: fields.text({ label: "Start", description: "e.g. Nov 2025" }),
        end: fields.text({ label: "End", description: "e.g. Oct 2026 — leave empty if current; same as Start for a single month" }),
        tag: fields.text({ label: "Tag", description: "Short uppercase label, e.g. HIGH-TECH MANUFACTURING" }),
        summary: fields.text({ label: "Summary", multiline: true }),
        order,
      },
    }),

    education: collection({
      label: "Education",
      path: "content/education/*",
      slugField: "degree",
      format: { data: "json" },
      schema: {
        degree: fields.slug({ name: { label: "Degree" } }),
        school: fields.text({ label: "School" }),
        location: fields.text({ label: "Location" }),
        note: fields.text({ label: "Note" }),
        status: fields.text({ label: "Status", description: "e.g. In progress / Completed" }),
        order,
      },
    }),

    projects: collection({
      label: "Projects",
      path: "content/projects/*",
      slugField: "title",
      format: { data: "json" },
      columns: ["context"],
      schema: {
        title: fields.slug({ name: { label: "Title" } }),
        context: fields.text({ label: "Context", description: "e.g. EXPO 21 · Client: Circolab" }),
        role: fields.text({ label: "Your role" }),
        summary: fields.text({ label: "Description", multiline: true }),
        tags: fields.array(fields.text({ label: "Tag" }), { label: "Tech tags", itemLabel: (props) => props.value }),
        details: fields.array(
          fields.object({ label: fields.text({ label: "Label" }), value: fields.text({ label: "Value" }) }),
          { label: "Technical details", itemLabel: (props) => props.fields.label.value },
        ),
        cover: image("projects", "Cover image"),
        blueprint: fields.select({
          label: "Schematic (shown until a cover photo is added)",
          options: [
            { label: "None — plain image slot", value: "none" },
            { label: "Pipette cleaner line", value: "pipette" },
            { label: "Mass–spring–damper jump model", value: "jump" },
            { label: "Closed-loop hydration system", value: "hydration" },
            { label: "Gravity-fed watering", value: "greenlift" },
            { label: "Hovercraft plan view", value: "hovercraft" },
          ],
          defaultValue: "none",
        }),
        links: fields.array(
          fields.object({ label: fields.text({ label: "Label" }), url: fields.url({ label: "URL" }) }),
          { label: "Links", itemLabel: (props) => props.fields.label.value },
        ),
        order,
      },
    }),

    martialArts: collection({
      label: "Kickboxing & Muay Thai",
      path: "content/martial-arts/*",
      slugField: "title",
      format: { data: "json" },
      columns: ["subtitle"],
      schema: highlightSchema("martial-arts"),
    }),

    travel: collection({
      label: "Travel highlights",
      path: "content/travel/*",
      slugField: "title",
      format: { data: "json" },
      columns: ["subtitle"],
      schema: highlightSchema("travel"),
    }),

    photos: collection({
      label: "Photo album",
      path: "content/photos/*",
      slugField: "caption",
      format: { data: "json" },
      columns: ["category", "date"],
      schema: {
        caption: fields.slug({ name: { label: "Title (short caption)" } }),
        image: image("gallery", "Photo"),
        description: fields.text({
          label: "Description (long caption)",
          description: "Shown under the photo in the viewer. Optional.",
          multiline: true,
        }),
        credit: fields.text({ label: "Credit / photographer", description: "Optional, e.g. “Photo: Name”." }),
        location: fields.text({ label: "Location" }),
        date: fields.date({ label: "Date" }),
        category: fields.select({
          label: "Category",
          options: [
            { label: "Moments", value: "moments" },
            { label: "Places", value: "places" },
            { label: "People", value: "people" },
            { label: "Situations", value: "situations" },
          ],
          defaultValue: "moments",
        }),
      },
    }),
  },
});
