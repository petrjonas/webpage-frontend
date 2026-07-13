<script setup lang="ts">
import { computed, onMounted, ref } from "vue";
import { useHead } from "@unhead/vue";
import { RouterLink } from "vue-router";
import { useI18n } from "vue-i18n";
import { api } from "@/lib/api";
import { localizedPath, pickLocalized, type Locale } from "@/i18n";
import { loadMediaMeta, mediaSrcset } from "@/lib/mediaMeta";
import type { MediaMetaMap, Trip } from "@/types";

const { t, locale } = useI18n();
const trips = ref<Trip[]>([]);
const error = ref<string | null>(null);
const loading = ref(true);
const mediaMeta = ref<MediaMetaMap>({});
const cur = computed<Locale>(() => locale.value as Locale);
const lp = (p: string) => localizedPath(p, cur.value);
const pl = (field: Trip["title"]) => pickLocalized(field, cur.value);

useHead({ title: () => t("meta.tripsTitle") });

onMounted(async () => {
  try {
    [trips.value, mediaMeta.value] = await Promise.all([
      api<Trip[]>("/api/trips"),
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
  <section>
    <p class="kicker">~/trips</p>
    <h1 class="mt-2 text-4xl font-extrabold tracking-tight">{{ t("trips.heading") }}</h1>
    <p class="mt-3 max-w-xl text-slate-600">{{ t("trips.intro") }}</p>

    <p v-if="error" class="mt-8 text-sm text-red-600">{{ error }}</p>
    <p v-else-if="loading" class="mt-8 font-mono text-sm text-slate-400">
      {{ t("common.loading") }}
    </p>
    <p v-else-if="!trips.length" class="mt-8 text-slate-600">{{ t("trips.empty") }}</p>

    <div v-else class="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
      <RouterLink
        v-for="trip in trips"
        :key="trip.id"
        :to="lp(`/trips/${trip.slug}`)"
        class="card-hover group overflow-hidden p-0"
      >
        <div class="relative aspect-[4/3] overflow-hidden bg-slate-100">
          <img
            v-if="trip.cover_url"
            :src="trip.cover_url"
            :srcset="mediaSrcset(mediaMeta, trip.cover_url)"
            sizes="(min-width: 1024px) 33vw, (min-width: 640px) 50vw, 100vw"
            :alt="pl(trip.title)"
            loading="lazy"
            class="h-full w-full object-cover transition duration-500 group-hover:scale-110"
          />
          <div
            v-else
            class="flex h-full items-center justify-center bg-gradient-to-br from-brand-500 to-lagoon-500 font-mono text-white/70"
          >
            {{ t("trips.noImage") }}
          </div>
          <span
            v-if="pl(trip.location)"
            class="absolute bottom-3 left-3 rounded-full bg-black/50 px-3 py-1 font-mono text-xs text-white backdrop-blur"
          >
            📍 {{ pl(trip.location) }}
          </span>
        </div>
        <div class="p-5">
          <h2 class="text-lg font-semibold group-hover:text-brand-700">
            {{ pl(trip.title) }}
          </h2>
          <p class="mt-2 line-clamp-2 text-sm text-slate-600">{{ pl(trip.summary) }}</p>
          <span class="mt-4 inline-block font-mono text-xs text-brand-600">
            {{ t("trips.readMore") }}
          </span>
        </div>
      </RouterLink>
    </div>
  </section>
</template>
