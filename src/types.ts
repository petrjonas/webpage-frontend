export interface GalleryImage {
  url: string;
  alt: string;
}

export interface LocalizedText {
  cs: string;
  en: string;
  es: string;
}

export interface Trip {
  id: number;
  slug: string;
  title: LocalizedText;
  summary: LocalizedText;
  body_md: LocalizedText;
  cover_url: string | null;
  gallery: GalleryImage[];
  location: LocalizedText;
  published: boolean;
  created_at: string;
  updated_at: string;
}

export interface MediaVariant {
  name: string;
  url: string;
  width: number;
  bytes: number;
}

export interface UploadResult {
  url: string;
  asset_id: number;
  variants: MediaVariant[];
}

export interface UsageRef {
  kind: string;
  id: number;
  label: string;
}

export interface MediaMeta {
  alt: LocalizedText;
  caption: LocalizedText;
  description: LocalizedText;
  variants: MediaVariant[];
}

export type MediaMetaMap = Record<string, MediaMeta>;

export interface MediaAsset {
  id: number;
  key: string;
  url: string;
  original_name: string;
  content_type: string;
  width: number;
  height: number;
  size_bytes: number;
  variants: MediaVariant[];
  alt: LocalizedText;
  caption: LocalizedText;
  description: LocalizedText;
  folder: string;
  status: string; // processing | ready | failed
  created_at: string;
  used_in: UsageRef[];
}

export type AboutKind = "profile" | "experience" | "education" | "skill";

export interface AboutEntry {
  id: number;
  kind: AboutKind;
  title: LocalizedText;
  org: string;
  location: LocalizedText;
  start_ym: string;
  end_ym: string;
  description: LocalizedText;
  tags: string[];
  url: string | null;
  sort_order: number;
  published: boolean;
  created_at: string;
  updated_at: string;
}

export interface Project {
  id: number;
  slug: string;
  title: LocalizedText;
  summary: LocalizedText;
  body_md: LocalizedText;
  cover_url: string | null;
  repo_url: string | null;
  live_url: string | null;
  tech_stack: string[];
  published: boolean;
  created_at: string;
  updated_at: string;
}
