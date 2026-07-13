<script setup lang="ts">
import { computed, onMounted, ref, watchEffect } from "vue";
import { useHead } from "@unhead/vue";
import { useRoute } from "vue-router";
import { useI18n } from "vue-i18n";
import { api } from "@/lib/api";
import { renderMarkdown } from "@/lib/markdown";
import { openLightbox } from "@/lib/lightbox";
import { loadMediaMeta, metaFor, enrichImages, mediaSrcset } from "@/lib/mediaMeta";
import { pickLocalized, type Locale } from "@/i18n";
import type { MediaMetaMap, Trip } from "@/types";

const route = useRoute();
const { t, locale } = useI18n();
const trip = ref<Trip | null>(null);
const error = ref<string | null>(null);
const mediaMeta = ref<MediaMetaMap>({});
const cur = computed<Locale>(() => locale.value as Locale);

const title = computed(() => (trip.value ? pickLocalized(trip.value.title, cur.value) : ""));
const summary = computed(() => (trip.value ? pickLocalized(trip.value.summary, cur.value) : ""));
const location = computed(() =>
  trip.value ? pickLocalized(trip.value.location, cur.value) : "",
);
const bodyMd = computed(() =>
  trip.value ? pickLocalized(trip.value.body_md, cur.value) : "",
);
const bodyHtml = computed(() =>
  bodyMd.value ? enrichImages(renderMarkdown(bodyMd.value), mediaMeta.value, cur.value) : "",
);

// Localized alt/caption/description for a gallery/cover image URL.
function imgMeta(url: string) {
  return metaFor(mediaMeta.value, url, cur.value);
}
function galleryAlt(url: string, fallback: string): string {
  const m = imgMeta(url);
  return (m && (m.alt || m.caption)) || fallback;
}
function openImage(url: string, fallbackAlt: string) {
  const m = imgMeta(url);
  openLightbox(url, (m && (m.alt || m.caption)) || fallbackAlt, m?.caption ?? "", m?.description ?? "");
}

async function load(slug: string) {
  trip.value = null;
  error.value = null;
  try {
    trip.value = await api<Trip>(`/api/trips/${slug}`);
  } catch (e) {
    error.value = (e as Error).message;
  }
}

onMounted(async () => {
  mediaMeta.value = await loadMediaMeta();
  load(String(route.params.slug));
});
watchEffect(() => {
  if (route.params.slug) load(String(route.params.slug));
});

// Delegate clicks on images inside the rendered article body to the lightbox.
function onBodyClick(e: MouseEvent) {
  const el = e.target as HTMLElement;
  if (el.tagName === "IMG") {
    const img = el as HTMLImageElement;
    openImage(img.src, img.alt);
  }
}

useHead({
  title: () => title.value || t("meta.tripFallback"),
  meta: () => [
    { name: "description", content: summary.value },
    { property: "og:title", content: title.value },
    { property: "og:description", content: summary.value },
    { property: "og:image", content: trip.value?.cover_url ?? "" },
    { property: "og:type", content: "article" },
  ],
});
</script>

<template>
  <article v-if="trip" class="max-w-none">
    <h1 class="text-3xl font-bold">{{ title }}</h1>
    <p v-if="location" class="text-sm text-slate-500">{{ location }}</p>
    <img
      v-if="trip.cover_url"
      :src="trip.cover_url"
      :srcset="mediaSrcset(mediaMeta, trip.cover_url)"
      sizes="(min-width: 1024px) 1024px, 100vw"
      :alt="galleryAlt(trip.cover_url, title)"
      loading="lazy"
      decoding="async"
      class="my-6 w-full cursor-zoom-in rounded-lg"
      @click="openImage(trip.cover_url, title)"
    />
    <p class="text-lg text-slate-700">{{ summary }}</p>

    <!-- eslint-disable-next-line vue/no-v-html -->
    <div class="markdown-body mt-6 text-slate-800" @click="onBodyClick" v-html="bodyHtml"></div>

    <div v-if="trip.gallery.length" class="mt-10">
      <h2 class="text-xl font-semibold">{{ t("tripDetail.gallery") }}</h2>
      <div class="mt-4 grid grid-cols-2 gap-3 md:grid-cols-3">
        <figure v-for="(g, i) in trip.gallery" :key="i" class="overflow-hidden rounded-md">
          <button
            type="button"
            class="group block w-full overflow-hidden rounded-md"
            @click="openImage(g.url, g.alt || `${title} – ${i + 1}`)"
          >
            <img
              :src="g.url"
              :srcset="mediaSrcset(mediaMeta, g.url)"
              sizes="(min-width: 768px) 33vw, 50vw"
              :alt="galleryAlt(g.url, g.alt || `${title} – ${i + 1}`)"
              loading="lazy"
              decoding="async"
              class="h-40 w-full cursor-zoom-in object-cover transition group-hover:scale-105"
            />
          </button>
          <figcaption
            v-if="imgMeta(g.url)?.caption"
            class="mt-1 px-1 text-xs text-slate-500"
          >
            {{ imgMeta(g.url)?.caption }}
          </figcaption>
        </figure>
      </div>
    </div>
  </article>
  <p v-else-if="error" class="text-sm text-red-600">{{ error }}</p>
</template>

<style scoped>
.markdown-body :deep(h2) {
  @apply mt-8 text-2xl font-semibold;
}
.markdown-body :deep(h3) {
  @apply mt-6 text-xl font-semibold;
}
.markdown-body :deep(p) {
  @apply my-4 leading-relaxed;
}
.markdown-body :deep(a) {
  @apply text-brand-600 underline;
}
.markdown-body :deep(ul) {
  @apply my-4 list-disc pl-6;
}
.markdown-body :deep(ol) {
  @apply my-4 list-decimal pl-6;
}
.markdown-body :deep(blockquote) {
  @apply my-4 border-l-4 border-slate-200 pl-4 italic text-slate-600;
}
.markdown-body::after {
  content: "";
  display: block;
  clear: both;
}
.markdown-body :deep(img) {
  @apply mb-3 mt-1 h-auto max-w-full cursor-zoom-in rounded-lg md:max-w-[50%];
}
.markdown-body :deep(.md-img-left) {
  @apply md:float-left md:mr-5;
}
.markdown-body :deep(.md-img-right) {
  @apply md:float-right md:ml-5;
}
.markdown-body :deep(pre) {
  @apply my-4 overflow-x-auto rounded-md bg-slate-900 p-4 text-sm text-slate-100;
}
.markdown-body :deep(code) {
  @apply rounded bg-slate-100 px-1 py-0.5 text-sm;
}
.markdown-body :deep(pre code) {
  @apply bg-transparent p-0;
}
</style>
