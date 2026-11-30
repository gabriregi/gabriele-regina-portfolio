import type { ReactNode } from "react";

import BlueprintBackground from "@/components/BlueprintBackground";
import Nav from "@/components/Nav";
import Preloader from "@/components/Preloader";
import SmoothScroll from "@/components/SmoothScroll";
import TelemetryCursor from "@/components/TelemetryCursor";
import { SvgDefs } from "@/components/visuals/SvgDefs";
import { getProfile } from "@/lib/content.server";

/**
 * Chrome for the interactive site: blueprint backdrop, smooth scrolling,
 * boot shutter, navigation and the telemetry cursor. The print-ready CV lives
 * in a sibling route group so none of this wraps it.
 */
export default async function SiteLayout({ children }: { children: ReactNode }) {
  const profile = await getProfile();

  return (
    <>
      {/* Without JavaScript nothing can open the boot shutter — never show it. */}
      <noscript>
        <style>{`.preloader{display:none!important}`}</style>
      </noscript>
      <a href="#main" className="skip-link">
        Skip to content
      </a>
      <SvgDefs />
      <BlueprintBackground />
      <SmoothScroll>
        <Preloader />
        <Nav linkedin={profile.linkedin} />
        {children}
      </SmoothScroll>
      <TelemetryCursor />
    </>
  );
}
