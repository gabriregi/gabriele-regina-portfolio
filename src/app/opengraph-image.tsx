import { ImageResponse } from "next/og";

import { getProfile } from "@/lib/content.server";

export const alt = "Gabriele Regina — portfolio";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

/** Social card generated at build time from the profile content. */
export default async function OpengraphImage() {
  const profile = await getProfile();

  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          padding: 72,
          backgroundColor: "#ffffff",
          color: "#0a0a0a",
        }}
      >
        <div style={{ display: "flex", justifyContent: "space-between", fontSize: 24, color: "#5f5f5f" }}>
          <span>{profile.location}</span>
          <span>Portfolio</span>
        </div>
        <div style={{ display: "flex", flexDirection: "column" }}>
          <span style={{ fontSize: 132, fontWeight: 700, lineHeight: 0.95, letterSpacing: -6 }}>{profile.name}</span>
          <span style={{ marginTop: 28, fontSize: 32 }}>{profile.roles.join("  /  ")}</span>
        </div>
        <div style={{ display: "flex", height: 2, backgroundColor: "#0a0a0a" }} />
      </div>
    ),
    size,
  );
}
