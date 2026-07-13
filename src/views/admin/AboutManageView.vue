<script setup lang="ts">
import { computed, onMounted, reactive, ref } from "vue";
import { useHead } from "@unhead/vue";
import { useRouter, RouterLink } from "vue-router";
import { api, ApiError } from "@/lib/api";
import { useAuthStore } from "@/stores/auth";
import { SUPPORTED_LOCALES, type Locale } from "@/i18n";
import type { AboutEntry, AboutKind, LocalizedText } from "@/types";

const router = useRouter();
const auth = useAuthStore();

useHead({ title: "Manage about" });

const KINDS: AboutKind[] = ["profile", "experience", "education", "skill"];
const KIND_LABEL: Record<AboutKind, string> = {
  profile: "Profile / intro",
  experience: "Work position",
  education: "Education",
  skill: "Skill group",
};
// Field label for the localized "title" field, per kind.
const TITLE_LABEL: Record<AboutKind, string> = {
  profile: "Headline",
  experience: "Role",
  education: "Degree / field",
  skill: "Category",
};

const entries = ref<AboutEntry[]>([]);
const loading = ref(true);
const error = ref<string | null>(null);
const saving = ref(false);
const activeLocale = ref<Locale>("cs");

type FormState = {
  id: number | null;
  kind: AboutKind;
  title: LocalizedText;
  org: string;
  location: LocalizedText;
  start_ym: string;
  end_ym: string;
  description: LocalizedText;
  url: string;
  sort_order: number;
  published: boolean;
};

const emptyLoc = (): LocalizedText => ({ cs: "", en: "", es: "" });
const empty = (kind: AboutKind = "experience"): FormState => ({
  id: null,
  kind,
  title: emptyLoc(),
  org: "",
  location: emptyLoc(),
  start_ym: "",
  end_ym: "",
  description: emptyLoc(),
  url: "",
  sort_order: 0,
  published: true,
});

const form = reactive<FormState>(empty());
const tagsText = ref("");
const editing = ref(false);

// Which fields the active kind uses.
const usesOrg = computed(() => form.kind === "experience" || form.kind === "education");
const usesDates = computed(() => usesOrg.value);
const usesLocation = computed(() => form.kind === "experience");
const usesDescription = computed(() => form.kind !== "skill");
const usesTags = computed(() => form.kind === "skill");
const usesUrl = computed(() => usesOrg.value);

const grouped = computed(() =>
  KINDS.map((k) => ({ kind: k, items: entries.value.filter((e) => e.kind === k) })),
);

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
    entries.value = await api<AboutEntry[]>("/api/about/admin/all", { auth: true });
  } catch (e) {
    if (!handleAuthError(e)) error.value = (e as Error).message;
  } finally {
    loading.value = false;
  }
}

function startCreate(kind: AboutKind) {
  Object.assign(form, empty(kind));
  tagsText.value = "";
  activeLocale.value = "cs";
  editing.value = true;
}

function startEdit(e: AboutEntry) {
  Object.assign(form, {
    id: e.id,
    kind: e.kind,
    title: { ...e.title },
    org: e.org,
    location: { ...e.location },
    start_ym: e.start_ym,
    end_ym: e.end_ym,
    description: { ...e.description },
    url: e.url ?? "",
    sort_order: e.sort_order,
    published: e.published,
  });
  tagsText.value = e.tags.join(", ");
  activeLocale.value = "cs";
  editing.value = true;
}

function cancel() {
  editing.value = false;
  Object.assign(form, empty());
}

async function save() {
  if (form.kind !== "profile" && !form.title.cs.trim()) {
    activeLocale.value = "cs";
    error.value = `${TITLE_LABEL[form.kind]} (CS) is required.`;
    return;
  }
  saving.value = true;
  error.value = null;
  const payload = {
    kind: form.kind,
    title: form.title,
    org: form.org.trim(),
    location: form.location,
    start_ym: form.start_ym.trim(),
    end_ym: form.end_ym.trim(),
    description: form.description,
    tags: tagsText.value
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean),
    url: form.url.trim() || null,
    sort_order: Number(form.sort_order) || 0,
    published: form.published,
  };
  try {
    if (form.id == null) {
      await api("/api/about/admin", { method: "POST", auth: true, body: JSON.stringify(payload) });
    } else {
      await api(`/api/about/admin/${form.id}`, {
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

async function togglePublished(e: AboutEntry) {
  error.value = null;
  try {
    await api(`/api/about/admin/${e.id}`, {
      method: "PUT",
      auth: true,
      body: JSON.stringify({
        kind: e.kind,
        title: e.title,
        org: e.org,
        location: e.location,
        start_ym: e.start_ym,
        end_ym: e.end_ym,
        description: e.description,
        tags: e.tags,
        url: e.url,
        sort_order: e.sort_order,
        published: !e.published,
      }),
    });
    await load();
  } catch (err) {
    if (!handleAuthError(err)) error.value = (err as Error).message;
  }
}

async function remove(e: AboutEntry) {
  const label = e.title.cs || e.title.en || e.title.es || e.org || "(untitled)";
  if (!window.confirm(`Delete "${label}"? This cannot be undone.`)) return;
  error.value = null;
  try {
    await api(`/api/about/admin/${e.id}`, { method: "DELETE", auth: true });
    await load();
  } catch (err) {
    if (!handleAuthError(err)) error.value = (err as Error).message;
  }
}

function rowLabel(e: AboutEntry): string {
  const t = e.title.cs || e.title.en || e.title.es || "(untitled)";
  return e.org ? `${t} · ${e.org}` : t;
}

onMounted(load);
</script>

<template>
  <section>
    <div class="flex items-center justify-between">
      <div>
        <RouterLink to="/admin" class="text-sm text-brand-600 hover:underline">&larr; Admin</RouterLink>
        <h1 class="mt-1 text-3xl font-bold">About</h1>
      </div>
    </div>

    <p v-if="error" class="mt-4 text-sm text-red-600">{{ error }}</p>

    <!-- EDITOR -->
    <div v-if="editing" class="card mt-6">
      <h2 class="text-lg font-semibold">
        {{ form.id == null ? "New" : "Edit" }} · {{ KIND_LABEL[form.kind] }}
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
          <span v-if="form.kind !== 'profile' && !form.title[loc]" class="ml-1 text-xs text-amber-500">•</span>
        </button>
      </div>

      <form class="mt-4 grid gap-4 md:grid-cols-2" @submit.prevent="save">
        <div>
          <label class="block text-sm font-medium">
            {{ TITLE_LABEL[form.kind] }} ({{ activeLocale.toUpperCase() }})
          </label>
          <input
            v-model="form.title[activeLocale]"
            :required="form.kind !== 'profile' && activeLocale === 'cs'"
            class="input mt-1"
          />
        </div>

        <div v-if="usesOrg">
          <label class="block text-sm font-medium">
            {{ form.kind === "education" ? "School" : "Company" }}
          </label>
          <input v-model="form.org" class="input mt-1" />
        </div>

        <div v-if="usesDates">
          <label class="block text-sm font-medium">From (YYYY-MM)</label>
          <input v-model="form.start_ym" class="input mt-1" placeholder="2020-09" />
        </div>
        <div v-if="usesDates">
          <label class="block text-sm font-medium">To (YYYY-MM, empty = present)</label>
          <input v-model="form.end_ym" class="input mt-1" placeholder="2023-06" />
        </div>

        <div v-if="usesLocation" class="md:col-span-2">
          <label class="block text-sm font-medium">Location ({{ activeLocale.toUpperCase() }})</label>
          <input v-model="form.location[activeLocale]" class="input mt-1" />
        </div>

        <div v-if="usesDescription" class="md:col-span-2">
          <label class="block text-sm font-medium">
            Description ({{ activeLocale.toUpperCase() }}) · Markdown
          </label>
          <textarea
            v-model="form.description[activeLocale]"
            rows="5"
            class="input mt-1 font-mono"
          ></textarea>
        </div>

        <div v-if="usesTags" class="md:col-span-2">
          <label class="block text-sm font-medium">Items (comma-separated)</label>
          <input v-model="tagsText" class="input mt-1" placeholder="Vue, TypeScript, FastAPI" />
        </div>

        <div v-if="usesUrl" class="md:col-span-2">
          <label class="block text-sm font-medium">Link (optional)</label>
          <input v-model="form.url" class="input mt-1" placeholder="https://…" />
        </div>

        <div>
          <label class="block text-sm font-medium">Sort order</label>
          <input v-model.number="form.sort_order" type="number" class="input mt-1" />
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

    <!-- GROUPED LISTS -->
    <div v-else class="mt-6 space-y-8">
      <div v-for="group in grouped" :key="group.kind">
        <div class="flex items-center justify-between">
          <h2 class="text-lg font-semibold">{{ KIND_LABEL[group.kind] }}</h2>
          <button class="btn-ghost px-3 py-1 text-sm" @click="startCreate(group.kind)">
            + Add
          </button>
        </div>
        <div v-if="!group.items.length" class="mt-2 text-sm text-slate-500">None yet.</div>
        <div v-else class="card mt-3 divide-y divide-slate-100 p-0">
          <div
            v-for="e in group.items"
            :key="e.id"
            class="flex items-center justify-between gap-4 px-6 py-3"
          >
            <div class="min-w-0">
              <p class="truncate font-medium">{{ rowLabel(e) }}</p>
              <p class="truncate text-xs text-slate-500">
                <span v-if="e.start_ym">{{ e.start_ym }} — {{ e.end_ym || "present" }} · </span>
                <span v-if="!e.title.cs" class="text-amber-600">CS missing</span>
                <span v-else-if="!e.title.en" class="text-amber-600">EN missing</span>
              </p>
            </div>
            <div class="flex shrink-0 items-center gap-2">
              <span
                class="rounded-full px-2 py-0.5 text-xs"
                :class="e.published ? 'bg-green-100 text-green-700' : 'bg-slate-100 text-slate-600'"
              >
                {{ e.published ? "published" : "draft" }}
              </span>
              <button class="btn-ghost px-2 py-1 text-xs" @click="togglePublished(e)">
                {{ e.published ? "Unpublish" : "Publish" }}
              </button>
              <button class="btn-ghost px-2 py-1 text-xs" @click="startEdit(e)">Edit</button>
              <button
                class="btn-ghost px-2 py-1 text-xs text-red-600 hover:bg-red-50"
                @click="remove(e)"
              >
                Delete
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  </section>
</template>
