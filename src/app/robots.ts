import type { MetadataRoute } from "next";
import { absoluteUrl, privatePathPrefixes } from "@/shared/seo";

export const dynamic = "force-dynamic";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: {
      userAgent: "*",
      allow: "/",
      disallow: [...privatePathPrefixes, "/*/participants"]
    },
    sitemap: absoluteUrl("/sitemap.xml")
  };
}
