import { ImageResponse } from "next/og";

import { BASE_LOCATION, SITE } from "@/data/portfolio";
import { getProfile } from "@/lib/content.server";
import { formatLatLon } from "@/lib/geo";

export const alt = "Gabriele Regina — portfolio";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

/** Social card rendered at build time — same title-block language as the site. */
export default async function OpengraphImage() {
  const profile = await getProfile();
  const [first, ...rest] = profile.name.toUpperCase().split(" ");
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          padding: 64,
          color: "#E4E4E7",
          backgroundColor: "#09090B",
          backgroundImage:
            "linear-gradient(rgba(228,228,231,0.06) 1px, transparent 1px), linear-gradient(90deg, rgba(228,228,231,0.06) 1px, transparent 1px)",
          backgroundSize: "40px 40px",
        }}
      >
        <div style={{ display: "flex", justifyContent: "space-between", fontSize: 22, letterSpacing: 4 }}>
          <div style={{ display: "flex" }}>
            <span style={{ color: "#F59E0B" }}>SEC // 01</span>
            <span style={{ marginLeft: 18 }}>PRECISION IN MOTION</span>
          </div>
          <span style={{ color: "#A1A1AA" }}>{SITE.revision}</span>
        </div>

        <div style={{ display: "flex", flexDirection: "column" }}>
          <div style={{ display: "flex", width: 120, height: 8, backgroundColor: "#F59E0B", marginBottom: 28 }} />
          <span style={{ fontSize: 138, fontWeight: 800, lineHeight: 0.92, letterSpacing: -5 }}>{first}</span>
          <span style={{ fontSize: 138, fontWeight: 800, lineHeight: 0.92, letterSpacing: -5, color: "#F59E0B" }}>
            {rest.join(" ")}
          </span>
        </div>

        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-end", fontSize: 24 }}>
          <span style={{ maxWidth: 760, lineHeight: 1.35 }}>{profile.roles.join("  •  ")}</span>
          <span style={{ color: "#A1A1AA", fontSize: 20, letterSpacing: 2 }}>{formatLatLon(BASE_LOCATION)}</span>
        </div>
      </div>
    ),
    size,
  );
}
