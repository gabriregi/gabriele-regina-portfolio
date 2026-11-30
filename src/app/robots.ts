import type { MetadataRoute } from "next";

import { SITE_URL } from "@/lib/content.server";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: { userAgent: "*", allow: "/", disallow: ["/cv", "/keystatic", "/api/"] },
    sitemap: `${SITE_URL}/sitemap.xml`,
  };
}
