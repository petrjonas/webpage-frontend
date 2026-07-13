<script setup lang="ts">
import { computed, onMounted, ref } from "vue";
import { useHead } from "@unhead/vue";
import { useI18n } from "vue-i18n";
import { api } from "@/lib/api";
import { pickLocalized, type Locale } from "@/i18n";
import type { Project } from "@/types";

const { t, locale } = useI18n();
const projects = ref<Project[]>([]);
const error = ref<string | null>(null);
const loading = ref(true);
const cur = computed<Locale>(() => locale.value as Locale);
const pl = (field: Project["title"]) => pickLocalized(field, cur.value);

useHead({ title: () => t("meta.projectsTitle") });

onMounted(async () => {
  try {
    projects.value = await api<Project[]>("/api/projects");
  } catch (e) {
    error.value = (e as Error).message;
  } finally {
    loading.value = false;
  }
});
</script>

<template>
  <section>
    <p class="kicker">~/projects</p>
    <h1 class="mt-2 text-4xl font-extrabold tracking-tight">{{ t("projects.heading") }}</h1>
    <p class="mt-3 max-w-xl text-slate-600">{{ t("projects.intro") }}</p>

    <p v-if="error" class="mt-8 text-sm text-red-600">{{ error }}</p>
    <p v-else-if="loading" class="mt-8 font-mono text-sm text-slate-400">
      {{ t("common.loading") }}
    </p>
    <p v-else-if="!projects.length" class="mt-8 text-slate-600">
      {{ t("projects.empty") }}
    </p>

    <div v-else class="mt-10 grid gap-6 md:grid-cols-2">
      <article
        v-for="p in projects"
        :key="p.id"
        class="card-hover group flex flex-col"
      >
        <div class="flex items-start justify-between">
          <h2 class="text-xl font-semibold group-hover:text-brand-700">{{ pl(p.title) }}</h2>
          <span class="font-mono text-slate-300 transition group-hover:text-brand-400">
            &lt;/&gt;
          </span>
        </div>
        <p class="mt-2 flex-1 text-sm text-slate-600">{{ pl(p.summary) }}</p>

        <div v-if="p.tech_stack.length" class="mt-4 flex flex-wrap gap-1.5">
          <span v-for="tech in p.tech_stack" :key="tech" class="tag">{{ tech }}</span>
        </div>

        <div class="mt-5 flex gap-4 border-t border-slate-100 pt-4 text-sm">
          <a
            v-if="p.repo_url"
            :href="p.repo_url"
            target="_blank"
            rel="noopener"
            class="font-medium text-slate-600 hover:text-brand-700"
          >
            {{ t("projects.code") }}
          </a>
          <a
            v-if="p.live_url"
            :href="p.live_url"
            target="_blank"
            rel="noopener"
            class="font-medium text-slate-600 hover:text-brand-700"
          >
            {{ t("projects.live") }}
          </a>
          <span v-if="!p.repo_url && !p.live_url" class="font-mono text-xs text-slate-400">
            {{ t("projects.private") }}
          </span>
        </div>
      </article>
    </div>
  </section>
</template>
