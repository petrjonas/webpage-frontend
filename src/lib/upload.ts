import { api } from "@/lib/api";
import type { MediaVariant, UploadResult } from "@/types";

/** Upload an image; the backend generates size variants and returns them.
 * `folder` optionally files the asset into a media-library category. */
export async function uploadImageAsset(file: File, folder = ""): Promise<UploadResult> {
  const fd = new FormData();
  fd.append("file", file);
  if (folder) fd.append("folder", folder);
  return api<UploadResult>("/api/media/upload", { method: "POST", auth: true, body: fd });
}

/** Backward-compatible helper: returns just the canonical (largest) URL. */
export async function uploadImage(file: File, folder = ""): Promise<string> {
  return (await uploadImageAsset(file, folder)).url;
}

/**
 * Build a responsive <img> HTML snippet from upload variants, for insertion
 * into Markdown post bodies. The browser picks the right size via srcset.
 */
export function responsiveImgHtml(res: UploadResult, alt: string): string {
  const sized = res.variants.filter((v: MediaVariant) => v.name !== "original" && v.width > 0);
  const srcset = sized.map((v) => `${v.url} ${v.width}w`).join(", ");
  const safeAlt = alt.replace(/"/g, "&quot;");
  const attrs = [
    `src="${res.url}"`,
    srcset ? `srcset="${srcset}"` : "",
    srcset ? `sizes="(max-width: 768px) 100vw, 768px"` : "",
    `alt="${safeAlt}"`,
    `loading="lazy"`,
  ]
    .filter(Boolean)
    .join(" ");
  return `<img ${attrs} />`;
}
