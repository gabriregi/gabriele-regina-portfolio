import type { Metadata } from "next";

import KeystaticApp from "./keystatic";

export const metadata: Metadata = {
  title: "Content dashboard",
  robots: { index: false, follow: false },
};

/** Visual CMS at /keystatic — the admin UI replaces the page content. */
export default function KeystaticLayout() {
  return <KeystaticApp />;
}
