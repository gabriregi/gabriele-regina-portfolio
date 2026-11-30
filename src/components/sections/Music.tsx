import { Section } from "../Section";
import { SpotifyWidget } from "../SpotifyWidget";

export function Music({ intro, note }: { intro: string; note: string }) {
  return (
    <Section id="music" index="06 — Music" title="On rotation" intro={intro}>
      <SpotifyWidget />
      {note ? <p className="mt-8 max-w-2xl text-sm text-muted">{note}</p> : null}
    </Section>
  );
}
