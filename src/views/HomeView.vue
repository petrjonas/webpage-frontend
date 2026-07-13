<script setup lang="ts">
import { computed, onMounted, ref } from "vue";
import { useHead } from "@unhead/vue";
import { RouterLink } from "vue-router";
import { useI18n } from "vue-i18n";
import { api } from "@/lib/api";
import { localizedPath, pickLocalized, type Locale } from "@/i18n";
import { loadMediaMeta, mediaSrcset } from "@/lib/mediaMeta";
import type { MediaMetaMap, Project, Trip } from "@/types";

const { t, locale } = useI18n();
const trips = ref<Trip[]>([]);
const projects = ref<Project[]>([]);
const mediaMeta = ref<MediaMetaMap>({});
const cur = computed<Locale>(() => locale.value as Locale);
const lp = (p: string) => localizedPath(p, cur.value);
const pl = (field: Trip["title"] | Project["title"]) => pickLocalized(field, cur.value);

useHead({
  title: () => t("meta.homeTitle"),
  meta: [
    { name: "description", content: () => t("meta.siteDescription") },
    { property: "og:title", content: () => t("meta.homeTitle") },
  ],
});

onMounted(async () => {
  try {
    [trips.value, projects.value, mediaMeta.value] = await Promise.all([
      api<Trip[]>("/api/trips"),
      api<Project[]>("/api/projects"),
      loadMediaMeta(),
    ]);
  } catch {
    // Backend may not be running yet during first scaffold.
  }
});
</script>

<template>
  <div class="space-y-20">
    <!-- HERO -->
    <section class="grid items-center gap-10 py-8 lg:grid-cols-2 lg:py-16">
      <div>
        <p class="kicker">
          <span class="h-px w-8 bg-brand-400"></span>{{ t("home.kicker") }}
        </p>
        <h1 class="mt-5 text-4xl font-extrabold tracking-tight sm:text-6xl">
          {{ t("home.heroLine1") }}<br />
          <span class="gradient-text bg-[length:200%_auto] animate-gradient-x">
            {{ t("home.heroAccent") }}
          </span>
          {{ t("home.heroLine2") }}
        </h1>
        <p class="mt-6 max-w-lg text-lg text-slate-600">
          {{ t("home.intro") }}
        </p>
        <div class="mt-8 flex flex-wrap gap-3">
          <RouterLink :to="lp('/trips')" class="btn-primary">
            {{ t("home.ctaTrips") }}
            <span aria-hidden="true">→</span>
          </RouterLink>
          <RouterLink :to="lp('/projects')" class="btn-outline">
            {{ t("home.ctaProjects") }}
          </RouterLink>
        </div>
        <dl class="mt-10 flex gap-8">
          <div>
            <dt class="font-mono text-xs uppercase tracking-widest text-slate-400">
              {{ t("home.stats.trips") }}
            </dt>
            <dd class="text-2xl font-bold text-slate-900">{{ trips.length }}</dd>
          </div>
          <div>
            <dt class="font-mono text-xs uppercase tracking-widest text-slate-400">
              {{ t("home.stats.projects") }}
            </dt>
            <dd class="text-2xl font-bold text-slate-900">{{ projects.length }}</dd>
          </div>
        </dl>
      </div>

      <!-- terminal accent -->
      <div class="relative">
        <div class="absolute -inset-4 rounded-3xl bg-gradient-to-tr from-brand-500/20 to-lagoon-400/20 blur-2xl"></div>
        <div class="relative animate-float rounded-2xl border border-slate-200 bg-ink p-5 font-mono text-sm shadow-glow">
          <div class="flex gap-1.5 pb-4">
            <span class="h-3 w-3 rounded-full bg-red-400"></span>
            <span class="h-3 w-3 rounded-full bg-amber-400"></span>
            <span class="h-3 w-3 rounded-full bg-emerald-400"></span>
          </div>
          <p class="text-slate-500"><span class="text-emerald-400">~</span> whoami</p>
          <p class="text-slate-200">{{ t("home.terminal.whoami") }}</p>
          <p class="mt-3 text-slate-500">
            <span class="text-emerald-400">~</span> cat stack.txt
          </p>
          <p class="text-brand-300">{{ t("home.terminal.stack") }}</p>
          <p class="mt-3 text-slate-500">
            <span class="text-emerald-400">~</span> ./next-adventure.sh
          </p>
          <p class="text-lagoon-400">
            {{ t("home.terminal.nextAdventure") }}<span class="animate-pulse">_</span>
          </p>
        </div>
      </div>
    </section>

    <!-- FEATURED TRIPS -->
    <section v-if="trips.length" class="space-y-6">
      <div class="flex items-end justify-between">
        <div>
          <p class="kicker">~/trips</p>
          <h2 class="mt-2 text-3xl font-bold">{{ t("home.featuredTrips") }}</h2>
        </div>
        <RouterLink
          :to="lp('/trips')"
          class="hidden text-sm font-medium text-brand-600 hover:underline sm:block"
        >
          {{ t("home.viewAll") }}
        </RouterLink>
      </div>
      <div class="grid gap-6 sm:grid-cols-2">
        <RouterLink
          v-for="t2 in trips.slice(0, 4)"
          :key="t2.id"
          :to="lp(`/trips/${t2.slug}`)"
          class="card-hover group overflow-hidden p-0"
        >
          <div class="relative aspect-[16/9] overflow-hidden bg-slate-100">
            <img
              v-if="t2.cover_url"
              :src="t2.cover_url"
              :srcset="mediaSrcset(mediaMeta, t2.cover_url)"
              sizes="(min-width: 640px) 50vw, 100vw"
              :alt="pl(t2.title)"
              loading="lazy"
              class="h-full w-full object-cover transition duration-500 group-hover:scale-105"
            />
            <div
              v-else
              class="flex h-full items-center justify-center bg-gradient-to-br from-brand-500 to-lagoon-500 font-mono text-white/70"
            >
              {{ t("trips.noImage") }}
            </div>
          </div>
          <div class="p-5">
            <p v-if="pl(t2.location)" class="font-mono text-xs text-brand-600">
              📍 {{ pl(t2.location) }}
            </p>
            <h3 class="mt-1 text-lg font-semibold group-hover:text-brand-700">
              {{ pl(t2.title) }}
            </h3>
            <p class="mt-2 line-clamp-2 text-sm text-slate-600">{{ pl(t2.summary) }}</p>
          </div>
        </RouterLink>
      </div>
    </section>

    <!-- LATEST PROJECTS -->
    <section v-if="projects.length" class="space-y-6">
      <div>
        <p class="kicker">~/projects</p>
        <h2 class="mt-2 text-3xl font-bold">{{ t("home.latestProjects") }}</h2>
      </div>
      <div class="grid gap-6 sm:grid-cols-2">
        <article v-for="p in projects.slice(0, 4)" :key="p.id" class="card-hover">
          <div class="flex items-start justify-between">
            <h3 class="text-lg font-semibold">{{ pl(p.title) }}</h3>
            <span class="font-mono text-slate-300">&lt;/&gt;</span>
          </div>
          <p class="mt-2 line-clamp-2 text-sm text-slate-600">{{ pl(p.summary) }}</p>
          <div v-if="p.tech_stack.length" class="mt-4 flex flex-wrap gap-1.5">
            <span v-for="tech in p.tech_stack" :key="tech" class="tag">{{ tech }}</span>
          </div>
        </article>
      </div>
    </section>
  </div>
</template>
