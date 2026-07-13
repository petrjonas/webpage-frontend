<script setup lang="ts">
import { onMounted, reactive, ref } from "vue";
import { useHead } from "@unhead/vue";
import { useRouter, RouterLink } from "vue-router";
import { api, ApiError } from "@/lib/api";
import { useAuthStore } from "@/stores/auth";
import { SUPPORTED_LOCALES, type Locale } from "@/i18n";
import type { LocalizedText, Project } from "@/types";

const router = useRouter();
const auth = useAuthStore();

useHead({ title: "Manage projects" });

const projects = ref<Project[]>([]);
const loading = ref(true);
const error = ref<string | null>(null);
const saving = ref(false);
const activeLocale = ref<Locale>("cs");

type FormState = {
  id: number | null;
  slug: string;
  title: LocalizedText;
  summary: LocalizedText;
  body_md: LocalizedText;
  cover_url: string;
  repo_url: string;
  live_url: string;
  tech_stack: string;
  published: boolean;
};

const emptyLoc = (): LocalizedText => ({ cs: "", en: "", es: "" });

const empty = (): FormState => ({
  id: null,
  slug: "",
  title: emptyLoc(),
  summary: emptyLoc(),
  body_md: emptyLoc(),
  cover_url: "",
  repo_url: "",
  live_url: "",
  tech_stack: "",
  published: false,
});

const form = reactive<FormState>(empty());
const editing = ref(false);

function handleAuthError(e: unknown) {
  if (e instanceof ApiError && (e.status === 401 || e.status === 403)) {
    auth.logout();
    router.replace({ name: "admin-login" });
    return true;
  }
  return false;
}

async function load() {
  loading.value = true;
  error.value = null;
  try {
    projects.value = await api<Project[]>("/api/projects/admin/all", { auth: true });
  } catch (e) {
    if (!handleAuthError(e)) error.value = (e as Error).message;
  } finally {
    loading.value = false;
  }
}

function startCreate() {
  Object.assign(form, empty());
  activeLocale.value = "cs";
  editing.value = true;
}

function startEdit(p: Project) {
  Object.assign(form, {
    id: p.id,
    slug: p.slug,
    title: { ...p.title },
    summary: { ...p.summary },
    body_md: { ...p.body_md },
    cover_url: p.cover_url ?? "",
    repo_url: p.repo_url ?? "",
    live_url: p.live_url ?? "",
    tech_stack: p.tech_stack.join(", "),
    published: p.published,
  });
  activeLocale.value = "cs";
  editing.value = true;
}

function cancel() {
  editing.value = false;
  Object.assign(form, empty());
}

async function save() {
  if (!form.title.cs.trim()) {
    activeLocale.value = "cs";
    error.value = "Title (CS) is required.";
    return;
  }
  saving.value = true;
  error.value = null;
  const payload = {
    slug: form.slug.trim() || null,
    title: form.title,
    summary: form.summary,
    body_md: form.body_md,
    cover_url: form.cover_url.trim() || null,
    repo_url: form.repo_url.trim() || null,
    live_url: form.live_url.trim() || null,
    tech_stack: form.tech_stack
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean),
    published: form.published,
  };
  try {
    if (form.id == null) {
      await api("/api/projects/admin", {
        method: "POST",
        auth: true,
        body: JSON.stringify(payload),
      });
    } else {
      await api(`/api/projects/admin/${form.id}`, {
        method: "PUT",
        auth: true,
        body: JSON.stringify(payload),
      });
    }
    editing.value = false;
    Object.assign(form, empty());
    await load();
  } catch (e) {
    if (!handleAuthError(e)) error.value = (e as Error).message;
  } finally {
    saving.value = false;
  }
}

async function togglePublished(p: Project) {
  error.value = null;
  try {
    await api(`/api/projects/admin/${p.id}`, {
      method: "PUT",
      auth: true,
      body: JSON.stringify({
        slug: p.slug,
        title: p.title,
        summary: p.summary,
        body_md: p.body_md,
        cover_url: p.cover_url,
        repo_url: p.repo_url,
        live_url: p.live_url,
        tech_stack: p.tech_stack,
        published: !p.published,
      }),
    });
    await load();
  } catch (e) {
    if (!handleAuthError(e)) error.value = (e as Error).message;
  }
}

async function remove(p: Project) {
  if (!window.confirm(`Delete project "${p.title.cs || p.title.en || p.title.es}"? This cannot be undone.`)) return;
  error.value = null;
  try {
    await api(`/api/projects/admin/${p.id}`, { method: "DELETE", auth: true });
    await load();
  } catch (e) {
    if (!handleAuthError(e)) error.value = (e as Error).message;
  }
}

onMounted(load);
</script>

<template>
  <section>
    <div class="flex items-center justify-between">
      <div>
        <RouterLink to="/admin" class="text-sm text-brand-600 hover:underline">&larr; Admin</RouterLink>
        <h1 class="mt-1 text-3xl font-bold">Projects</h1>
      </div>
      <button class="btn-primary" @click="startCreate">New project</button>
    </div>

    <p v-if="error" class="mt-4 text-sm text-red-600">{{ error }}</p>

    <div v-if="editing" class="card mt-6">
      <h2 class="text-lg font-semibold">
        {{ form.id == null ? "New project" : "Edit project" }}
      </h2>

      <!-- Language tabs for translated fields -->
      <div class="mt-4 flex gap-1 border-b border-slate-200">
        <button
          v-for="loc in SUPPORTED_LOCALES"
          :key="loc"
          type="button"
          class="-mb-px border-b-2 px-3 py-1.5 text-sm font-medium"
          :class="
            activeLocale === loc
              ? 'border-brand-600 text-brand-700'
              : 'border-transparent text-slate-500 hover:text-slate-700'
          "
          @click="activeLocale = loc"
        >
          {{ loc.toUpperCase() }}
          <span v-if="!form.title[loc]" class="ml-1 text-xs text-amber-500">•</span>
        </button>
      </div>

      <form class="mt-4 grid gap-4 md:grid-cols-2" @submit.prevent="save">
        <div>
          <label class="block text-sm font-medium">Title ({{ activeLocale.toUpperCase() }})</label>
          <input v-model="form.title[activeLocale]" :required="activeLocale === 'cs'" class="input mt-1" />
        </div>
        <div>
          <label class="block text-sm font-medium">Slug</label>
          <input v-model="form.slug" class="input mt-1" placeholder="auto from CS title" />
        </div>
        <div class="md:col-span-2">
          <label class="block text-sm font-medium">Summary ({{ activeLocale.toUpperCase() }})</label>
          <input v-model="form.summary[activeLocale]" class="input mt-1" />
        </div>
        <div class="md:col-span-2">
          <label class="block text-sm font-medium">Body Markdown ({{ activeLocale.toUpperCase() }})</label>
          <textarea v-model="form.body_md[activeLocale]" rows="8" class="input mt-1 font-mono"></textarea>
        </div>
        <div>
          <label class="block text-sm font-medium">Cover URL (shared)</label>
          <input v-model="form.cover_url" class="input mt-1" />
        </div>
        <div>
          <label class="block text-sm font-medium">Repo URL (shared)</label>
          <input v-model="form.repo_url" class="input mt-1" />
        </div>
        <div>
          <label class="block text-sm font-medium">Live URL (shared)</label>
          <input v-model="form.live_url" class="input mt-1" />
        </div>
        <div>
          <label class="block text-sm font-medium">Tech stack (comma separated, shared)</label>
          <input v-model="form.tech_stack" class="input mt-1" placeholder="Vue, FastAPI" />
        </div>
        <label class="flex items-center gap-2 text-sm md:col-span-2">
          <input v-model="form.published" type="checkbox" />
          Published
        </label>
        <div class="flex gap-2 md:col-span-2">
          <button type="submit" class="btn-primary" :disabled="saving">
            {{ saving ? "Saving…" : "Save" }}
          </button>
          <button type="button" class="btn-ghost" @click="cancel">Cancel</button>
        </div>
      </form>
    </div>

    <p v-if="loading" class="mt-6 text-slate-500">Loading…</p>
    <p v-else-if="!projects.length" class="mt-6 text-slate-500">No projects yet.</p>
    <div v-else class="card mt-6 divide-y divide-slate-100 p-0">
      <div
        v-for="p in projects"
        :key="p.id"
        class="flex items-center justify-between gap-4 px-6 py-3"
      >
        <div class="min-w-0">
          <p class="truncate font-medium">
            {{ p.title.cs || p.title.en || p.title.es || "(untitled)" }}
          </p>
          <p class="truncate text-xs text-slate-500">
            /{{ p.slug }} ·
            <span v-if="!p.title.cs" class="text-amber-600">CS missing</span>
            <span v-if="!p.title.en" class="text-amber-600"> · EN missing</span>
            <span v-if="!p.title.es" class="text-amber-600"> · ES missing</span>
          </p>
        </div>
        <div class="flex shrink-0 items-center gap-2">
          <span
            class="rounded-full px-2 py-0.5 text-xs"
            :class="p.published ? 'bg-green-100 text-green-700' : 'bg-slate-100 text-slate-600'"
          >
            {{ p.published ? "published" : "draft" }}
          </span>
          <button class="btn-ghost px-2 py-1 text-xs" @click="togglePublished(p)">
            {{ p.published ? "Unpublish" : "Publish" }}
          </button>
          <button class="btn-ghost px-2 py-1 text-xs" @click="startEdit(p)">Edit</button>
          <button
            class="btn-ghost px-2 py-1 text-xs text-red-600 hover:bg-red-50"
            @click="remove(p)"
          >
            Delete
          </button>
        </div>
      </div>
    </div>
  </section>
</template>
