import type { MetadataRoute } from "next";
import { getPublicEnv } from "@/lib/env";
import {
  getPublishedAlbums,
  getPublishedPlaylists,
  getPublishedTracks,
} from "@/lib/data/public";

export const dynamic = "force-dynamic";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const { appUrl } = getPublicEnv();
  const base = appUrl.replace(/\/+$/, "");

  const staticRoutes = [
    "",
    "/music",
    "/releases",
    "/playlists",
    "/credits",
    "/studio",
    "/about",
    "/contact",
    "/privacy",
    "/terms",
    "/copyright",
  ].map((path) => ({
    url: `${base}${path}`,
    lastModified: new Date(),
    changeFrequency: "weekly" as const,
    priority: path === "" ? 1 : 0.8,
  }));

  const [tracks, albums, playlists] = await Promise.all([
    getPublishedTracks(),
    getPublishedAlbums(),
    getPublishedPlaylists(),
  ]);

  const trackRoutes = tracks.map((t) => ({
    url: `${base}/tracks/${t.slug}`,
    lastModified: new Date(t.updated_at || Date.now()),
    changeFrequency: "monthly" as const,
    priority: 0.7,
  }));

  const albumRoutes = albums.map((a) => ({
    url: `${base}/releases/${a.slug}`,
    lastModified: new Date(a.updated_at || Date.now()),
    changeFrequency: "monthly" as const,
    priority: 0.7,
  }));

  const playlistRoutes = playlists.map((p) => ({
    url: `${base}/playlists/${p.slug}`,
    lastModified: new Date(p.updated_at || Date.now()),
    changeFrequency: "weekly" as const,
    priority: 0.6,
  }));

  return [...staticRoutes, ...trackRoutes, ...albumRoutes, ...playlistRoutes];
}
