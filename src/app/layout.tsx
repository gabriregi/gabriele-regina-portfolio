import type { Metadata, Viewport } from "next";
import { Inter, JetBrains_Mono, Syne } from "next/font/google";

import { ThemeProvider } from "@/components/ThemeProvider";
import { BASE_LOCATION } from "@/data/portfolio";
import { getProfile, SITE_URL } from "@/lib/content.server";

import "./globals.css";

/* Display — bold geometric grotesque for headlines + kinetic type */
const display = Syne({
  variable: "--font-syne",
  subsets: ["latin"],
  display: "swap",
});

/* Body — clean neo-grotesque */
const sans = Inter({
  variable: "--font-inter",
  subsets: ["latin"],
  display: "swap",
});

/* Telemetry — coordinates, CAD specs, BPMs, dates */
const mono = JetBrains_Mono({
  variable: "--font-jetbrains",
  subsets: ["latin"],
  display: "swap",
});

export async function generateMetadata(): Promise<Metadata> {
  // Name, description and LinkedIn come from the CMS profile (/keystatic).
  const profile = await getProfile();
  const title = `${profile.name} — ${profile.roles[0] ?? "Portfolio"}`;
  return {
  metadataBase: new URL(SITE_URL),
  title: {
    default: title,
    template: `%s — ${profile.name}`,
  },
  description: profile.bio,
  applicationName: `${profile.name} — Portfolio`,
  authors: [{ name: profile.name, url: profile.linkedin ?? undefined }],
  creator: profile.name,
  keywords: [
    "Gabriele Regina",
    "Mechanical Engineering",
    "Mechatronics",
    "Fontys",
    "Eindhoven",
    "SolidWorks",
    "Siemens NX",
    "MATLAB Simulink",
    "Kickboxing",
    "Portfolio",
  ],
  alternates: { canonical: "/" },
  openGraph: {
    type: "profile",
    url: "/",
    siteName: profile.name,
    title,
    description: profile.bio,
    locale: "en_US",
    firstName: "Gabriele",
    lastName: "Regina",
  },
  twitter: {
    card: "summary_large_image",
    title,
    description: profile.bio,
  },
  robots: { index: true, follow: true },
  other: {
    "geo.placename": "Eindhoven, Netherlands",
    "geo.position": `${BASE_LOCATION.lat};${BASE_LOCATION.lon}`,
  },
  };
}

export const viewport: Viewport = {
  themeColor: "#09090B",
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    // next-themes sets `dark` / `light` on <html> before hydration → the mismatch is expected.
    <html lang="en" className={`${display.variable} ${sans.variable} ${mono.variable}`} suppressHydrationWarning>
      <body>
        <ThemeProvider>{children}</ThemeProvider>
      </body>
    </html>
  );
}
