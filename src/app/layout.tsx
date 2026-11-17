import type { Metadata, Viewport } from "next";
import { Inter, JetBrains_Mono, Syne } from "next/font/google";

import { BASE_LOCATION, SITE, SOCIAL_LINKS } from "@/data/portfolio";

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

export const metadata: Metadata = {
  metadataBase: new URL(SITE.url),
  title: {
    default: SITE.title,
    template: `%s — ${SITE.name}`,
  },
  description: SITE.description,
  applicationName: `${SITE.name} — Portfolio`,
  authors: [{ name: SITE.name, url: SOCIAL_LINKS.linkedin }],
  creator: SITE.name,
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
    siteName: SITE.name,
    title: SITE.title,
    description: SITE.description,
    locale: "en_US",
    firstName: "Gabriele",
    lastName: "Regina",
  },
  twitter: {
    card: "summary_large_image",
    title: SITE.title,
    description: SITE.description,
  },
  robots: { index: true, follow: true },
  other: {
    "geo.placename": "Eindhoven, Netherlands",
    "geo.position": `${BASE_LOCATION.lat};${BASE_LOCATION.lon}`,
  },
};

export const viewport: Viewport = {
  themeColor: "#09090B",
  colorScheme: "dark",
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={`${display.variable} ${sans.variable} ${mono.variable}`}>
      <body>{children}</body>
    </html>
  );
}
