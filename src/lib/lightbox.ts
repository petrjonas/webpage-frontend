import { reactive } from "vue";

export const lightbox = reactive<{
  src: string | null;
  alt: string;
  caption: string;
  description: string;
}>({
  src: null,
  alt: "",
  caption: "",
  description: "",
});

export function openLightbox(src: string, alt = "", caption = "", description = ""): void {
  lightbox.src = src;
  lightbox.alt = alt;
  lightbox.caption = caption;
  lightbox.description = description;
}

export function closeLightbox(): void {
  lightbox.src = null;
  lightbox.alt = "";
  lightbox.caption = "";
  lightbox.description = "";
}
