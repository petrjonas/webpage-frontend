<script setup lang="ts">
import { computed, onMounted, ref } from "vue";
import { useHead } from "@unhead/vue";
import { useI18n } from "vue-i18n";
import { api } from "@/lib/api";
import { pickLocalized, type Locale } from "@/i18n";
import { renderMarkdown } from "@/lib/markdown";
import { loadMediaMeta, enrichImages } from "@/lib/mediaMeta";
import type { AboutEntry, MediaMetaMap } from "@/types";

const { t, locale } = useI18n();
const entries = ref<AboutEntry[]>([]);
const loading = ref(true);
const error = ref<string | null>(null);
const mediaMeta = ref<MediaMetaMap>({});
const cur = computed<Locale>(() => locale.value as Locale);
const pl = (f: AboutEntry["title"]) => pickLocalized(f, cur.value);
const renderRich = (md: string) =>
  enrichImages(renderMarkdown(md), mediaMeta.value, cur.value);

useHead({
  title: () => t("meta.aboutTitle"),
  meta: [{ name: "description", content: () => t("about.intro") }],
});

// Ongoing entries (no end date) sort first; otherwise newest start first.
const recencyKey = (e: AboutEntry) => `${e.end_ym || "9999-99"}|${e.start_ym || ""}`;
const byRecency = (a: AboutEntry, b: AboutEntry) =>
  recencyKey(b).localeCompare(recencyKey(a));
const bySortOrder = (a: AboutEntry, b: AboutEntry) =>
  a.sort_order - b.sort_order || a.id - b.id;

const profile = computed(() => entries.value.find((e) => e.kind === "profile") ?? null);
const experience = computed(() =>
  entries.value.filter((e) => e.kind === "experience").sort(byRecency),
);
const education = computed(() =>
  entries.value.filter((e) => e.kind === "education").sort(byRecency),
);
const skills = computed(() =>
  entries.value.filter((e) => e.kind === "skill").sort(bySortOrder),
);

function fmtRange(e: AboutEntry): string {
  const from = e.start_ym;
  const to = e.end_ym || t("about.present");
  if (!from) return to === t("about.present") ? "" : to;
  return `${from} — ${to}`;
}

onMounted(async () => {
  try {
    [entries.value, mediaMeta.value] = await Promise.all([
      api<AboutEntry[]>("/api/about"),
      loadMediaMeta(),
    ]);
  } catch (e) {
    error.value = (e as Error).message;
  } finally {
    loading.value = false;
  }
});
</script>

<template>
  <section class="space-y-16">
    <!-- INTRO / BIO -->
    <div>
      <p class="kicker">~/about</p>
      <h1 class="mt-2 text-4xl font-extrabold tracking-tight">
        {{ profile && pl(profile.title) ? pl(profile.title) : t("about.heading") }}
      </h1>
      <!-- eslint-disable-next-line vue/no-v-html -->
      <div
        v-if="profile && pl(profile.description)"
        class="markdown-body mt-4 max-w-2xl text-slate-600"
        v-html="renderRich(pl(profile.description))"
      ></div>
      <p v-else class="mt-3 max-w-2xl text-slate-600">{{ t("about.intro") }}</p>
    </div>

    <p v-if="error" class="text-sm text-red-600">{{ error }}</p>
    <p v-else-if="loading" class="font-mono text-sm text-slate-400">
      {{ t("common.loading") }}
    </p>

    <template v-else>
      <!-- EXPERIENCE -->
      <div v-if="experience.length" class="space-y-6">
        <h2 class="text-2xl font-bold">{{ t("about.experience") }}</h2>
        <ol class="relative space-y-6 border-l border-slate-200 pl-6">
          <li v-for="e in experience" :key="e.id" class="relative">
            <span
              class="absolute -left-[1.65rem] top-1.5 h-3 w-3 rounded-full bg-brand-500 ring-4 ring-white"
            ></span>
            <div class="flex flex-wrap items-baseline justify-between gap-x-3">
              <h3 class="text-lg font-semibold">
                {{ pl(e.title) }}
                <span v-if="e.org" class="text-brand-600">· {{ e.org }}</span>
              </h3>
              <span class="font-mono text-xs text-slate-400">{{ fmtRange(e) }}</span>
            </div>
            <p v-if="pl(e.location)" class="text-sm text-slate-500">📍 {{ pl(e.location) }}</p>
            <!-- eslint-disable-next-line vue/no-v-html -->
            <div
              v-if="pl(e.description)"
              class="markdown-body mt-1 text-sm text-slate-600"
              v-html="renderRich(pl(e.description))"
            ></div>
            <a
              v-if="e.url"
              :href="e.url"
              target="_blank"
              rel="noopener noreferrer"
              class="mt-1 inline-block font-mono text-xs text-brand-600 hover:underline"
            >
              ↗ {{ e.url }}
            </a>
          </li>
        </ol>
      </div>

      <!-- EDUCATION -->
      <div v-if="education.length" class="space-y-6">
        <h2 class="text-2xl font-bold">{{ t("about.education") }}</h2>
        <ol class="relative space-y-6 border-l border-slate-200 pl-6">
          <li v-for="e in education" :key="e.id" class="relative">
            <span
              class="absolute -left-[1.65rem] top-1.5 h-3 w-3 rounded-full bg-lagoon-500 ring-4 ring-white"
            ></span>
            <div class="flex flex-wrap items-baseline justify-between gap-x-3">
              <h3 class="text-lg font-semibold">
                {{ pl(e.title) }}
                <span v-if="e.org" class="text-lagoon-600">· {{ e.org }}</span>
              </h3>
              <span class="font-mono text-xs text-slate-400">{{ fmtRange(e) }}</span>
            </div>
            <!-- eslint-disable-next-line vue/no-v-html -->
            <div
              v-if="pl(e.description)"
              class="markdown-body mt-1 text-sm text-slate-600"
              v-html="renderRich(pl(e.description))"
            ></div>
          </li>
        </ol>
      </div>

      <!-- SKILLS -->
      <div v-if="skills.length" class="space-y-6">
        <h2 class="text-2xl font-bold">{{ t("about.skills") }}</h2>
        <div class="grid gap-4 sm:grid-cols-2">
          <div v-for="e in skills" :key="e.id" class="card">
            <h3 class="font-semibold">{{ pl(e.title) }}</h3>
            <div v-if="e.tags.length" class="mt-3 flex flex-wrap gap-1.5">
              <span v-for="tag in e.tags" :key="tag" class="tag">{{ tag }}</span>
            </div>
          </div>
        </div>
      </div>
    </template>
  </section>
</template>
