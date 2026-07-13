import { api } from "@/lib/api";
import { pickLocalized, type Locale } from "@/i18n";
import type { MediaMeta, MediaMetaMap } from "@/types";

let cache: MediaMetaMap | null = null;
let inflight: Promise<MediaMetaMap> | null = null;

/** Fetch the public key -> localized metadata map once, then serve from cache. */
export async function loadMediaMeta(): Promise<MediaMetaMap> {
  if (cache) return cache;
  if (!inflight) {
    inflight = api<MediaMetaMap>("/api/media/meta")
      .then((m) => (cache = m))
      .catch(() => ({}));
  }
  return inflight;
}

/** Our media URLs look like .../<key>/<variant>.<ext>; the key is the segment
 * before the filename. Returns null for non-media / unparseable URLs. */
export function keyFromUrl(url: string | null | undefined): string | null {
  if (!url) return null;
  try {
    const parts = new URL(url, window.location.origin).pathname.split("/").filter(Boolean);
    return parts.length >= 2 ? parts[parts.length - 2] : null;
  } catch {
    return null;
  }
}

export interface ResolvedMeta {
  alt: string;
  caption: string;
  description: string;
}

/** Resolve localized alt/caption/description for an image URL, or null. */
export function metaFor(
  map: MediaMetaMap,
  url: string | null | undefined,
  locale: Locale,
): ResolvedMeta | null {
  const key = keyFromUrl(url);
  const meta: MediaMeta | undefined = key ? map[key] : undefined;
  if (!meta) return null;
  return {
    alt: pickLocalized(meta.alt, locale),
    caption: pickLocalized(meta.caption, locale),
    description: pickLocalized(meta.description, locale),
  };
}

/**
 * Build a `srcset` string (real variant widths) for a media image URL, so
 * covers and gallery thumbnails become responsive. Returns undefined when the
 * URL isn't a tracked media image or has too few variants to matter.
 */
export function mediaSrcset(map: MediaMetaMap, url: string | null | undefined): string | undefined {
  const key = keyFromUrl(url);
  const meta = key ? map[key] : undefined;
  const vs = (meta?.variants ?? []).filter((v) => v.name !== "original" && v.width > 0);
  if (vs.length < 2) return undefined;
  return vs.map((v) => `${v.url} ${v.width}w`).join(", ");
}

/**
 * Post-process rendered post HTML: set localized alt (and title from the
 * caption/description) on every image that has metadata. Returns HTML.
 */
export function enrichImages(html: string, map: MediaMetaMap, locale: Locale): string {
  if (!html || !Object.keys(map).length) return html;
  const doc = new DOMParser().parseFromString(html, "text/html");
  doc.querySelectorAll("img").forEach((img) => {
    const m = metaFor(map, img.getAttribute("src"), locale);
    if (!m) return;
    const alt = m.alt || m.caption;
    if (alt) img.setAttribute("alt", alt);
    const title = m.caption || m.description;
    if (title) img.setAttribute("title", title);
  });
  return doc.body.innerHTML;
}
