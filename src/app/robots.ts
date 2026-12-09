import type { MetadataRoute } from "next";
import { getPublicEnv } from "@/lib/env";

export default function robots(): MetadataRoute.Robots {
  const { appUrl } = getPublicEnv();
  const base = appUrl.replace(/\/+$/, "");

  return {
    rules: [
      {
        userAgent: "*",
        allow: "/",
        disallow: ["/admin", "/account", "/api", "/login", "/register", "/reset-password"],
      },
    ],
    sitemap: `${base}/sitemap.xml`,
  };
}
