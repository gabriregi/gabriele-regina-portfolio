import type { ReactNode } from "react";

import { Footer } from "@/components/Footer";
import { Nav } from "@/components/Nav";
import { getProfile } from "@/lib/content.server";

export default async function SiteLayout({ children }: { children: ReactNode }) {
  const profile = await getProfile();

  return (
    <>
      <a
        href="#main"
        className="fixed left-3 top-3 z-50 -translate-y-20 rounded-full bg-fg px-4 py-2 text-sm text-bg focus:translate-y-0"
      >
        Skip to content
      </a>
      <Nav name={profile.name} linkedin={profile.linkedin} />
      <main id="main">{children}</main>
      <Footer profile={profile} />
    </>
  );
}
