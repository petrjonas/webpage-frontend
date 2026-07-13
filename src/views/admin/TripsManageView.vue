<script setup lang="ts">
import { onMounted, reactive, ref } from "vue";
import { useHead } from "@unhead/vue";
import { useRouter, RouterLink } from "vue-router";
import { api, ApiError } from "@/lib/api";
import { uploadImage, uploadImageAsset, responsiveImgHtml } from "@/lib/upload";
import { useAuthStore } from "@/stores/auth";
import { SUPPORTED_LOCALES, type Locale } from "@/i18n";
import type { GalleryImage, LocalizedText, Trip } from "@/types";

const router = useRouter();
const auth = useAuthStore();

useHead({ title: "Manage trips" });

const trips = ref<Trip[]>([]);
const loading = ref(true);
const error = ref<string | null>(null);
const saving = ref(false);
const uploading = ref(false);

const bodyRef = ref<HTMLTextAreaElement | null>(null);
const activeLocale = ref<Locale>("cs");

type FormState = {
  id: number | null;
  slug: string;
  title: LocalizedText;
  summary: LocalizedText;
  body_md: LocalizedText;
  cover_url: string;
  gallery: GalleryImage[];
  location: LocalizedText;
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
  gallery: [],
  location: emptyLoc(),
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
    trips.value = await api<Trip[]>("/api/trips/admin/all", { auth: true });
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

function startEdit(t: Trip) {
  Object.assign(form, {
    id: t.id,
    slug: t.slug,
    title: { ...t.title },
    summary: { ...t.summary },
    body_md: { ...t.body_md },
    cover_url: t.cover_url ?? "",
    gallery: t.gallery.map((g) => ({ ...g })),
    location: { ...t.location },
    published: t.published,
  });
  activeLocale.value = "cs";
  editing.value = true;
}

function cancel() {
  editing.value = false;
  Object.assign(form, empty());
}

// Auto-file uploads under this trip's slug (falls back to a generic folder).
function currentFolder(): string {
  return form.slug.trim() || "trips";
}

async function uploadAndRun(file: File, fn: (url: string) => void) {
  uploading.value = true;
  error.value = null;
  try {
    fn(await uploadImage(file, currentFolder()));
  } catch (e) {
    if (!handleAuthError(e)) error.value = (e as Error).message;
  } finally {
    uploading.value = false;
  }
}

async function onCoverFile(e: Event) {
  const file = (e.target as HTMLInputElement).files?.[0];
  if (file) await uploadAndRun(file, (url) => (form.cover_url = url));
  (e.target as HTMLInputElement).value = "";
}

async function onGalleryFiles(e: Event) {
  const input = e.target as HTMLInputElement;
  const files = Array.from(input.files ?? []);
  for (const file of files) {
    await uploadAndRun(file, (url) => form.gallery.push({ url, alt: "" }));
  }
  input.value = "";
}

function removeGalleryImage(i: number) {
  form.gallery.splice(i, 1);
}

async function onBodyImage(e: Event) {
  const input = e.target as HTMLInputElement;
  const file = input.files?.[0];
  input.value = "";
  if (!file) return;
  uploading.value = true;
  error.value = null;
  try {
    const res = await uploadImageAsset(file, currentFolder());
    // Insert a responsive <img srcset> so the browser picks mobile/tablet/desktop.
    // Alt / caption / description are managed per-image in the Media library.
    const snippet = `\n\n${responsiveImgHtml(res, "")}\n\n`;
    const ta = bodyRef.value;
    const current = form.body_md[activeLocale.value];
    if (ta) {
      const start = ta.selectionStart ?? current.length;
      const end = ta.selectionEnd ?? current.length;
      form.body_md[activeLocale.value] =
        current.slice(0, start) + snippet + current.slice(end);
    } else {
      form.body_md[activeLocale.value] = current + snippet;
    }
  } catch (err) {
    if (!handleAuthError(err)) error.value = (err as Error).message;
  } finally {
    uploading.value = false;
  }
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
    gallery: form.gallery
      .filter((g) => g.url.trim())
      .map((g) => ({ url: g.url.trim(), alt: g.alt.trim() })),
    location: form.location,
    published: form.published,
  };
  try {
    if (form.id == null) {
      await api("/api/trips/admin", {
        method: "POST",
        auth: true,
        body: JSON.stringify(payload),
      });
    } else {
      await api(`/api/trips/admin/${form.id}`, {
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

async function togglePublished(t: Trip) {
  error.value = null;
  try {
    await api(`/api/trips/admin/${t.id}`, {
      method: "PUT",
      auth: true,
      body: JSON.stringify({
        slug: t.slug,
        title: t.title,
        summary: t.summary,
        body_md: t.body_md,
        cover_url: t.cover_url,
        gallery: t.gallery,
        location: t.location,
        published: !t.published,
      }),
    });
    await load();
  } catch (e) {
    if (!handleAuthError(e)) error.value = (e as Error).message;
  }
}

async function remove(t: Trip) {
  if (!window.confirm(`Delete trip "${t.title.cs || t.title.en || t.title.es}"? This cannot be undone.`)) return;
  error.value = null;
  try {
    await api(`/api/trips/admin/${t.id}`, { method: "DELETE", auth: true });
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
        <h1 class="mt-1 text-3xl font-bold">Trips</h1>
      </div>
      <button class="btn-primary" @click="startCreate">New trip</button>
    </div>

    <p v-if="error" class="mt-4 text-sm text-red-600">{{ error }}</p>

    <div v-if="editing" class="card mt-6">
      <h2 class="text-lg font-semibold">{{ form.id == null ? "New trip" : "Edit trip" }}</h2>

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
          <div class="flex items-center justify-between">
            <label class="block text-sm font-medium">
              Body Markdown ({{ activeLocale.toUpperCase() }})
            </label>
            <label class="btn-ghost cursor-pointer px-2 py-1 text-xs">
              {{ uploading ? "Uploading…" : "Insert image" }}
              <input
                type="file"
                accept="image/*"
                class="hidden"
                :disabled="uploading"
                @change="onBodyImage"
              />
            </label>
          </div>
          <textarea
            ref="bodyRef"
            v-model="form.body_md[activeLocale]"
            rows="10"
            class="input mt-1 font-mono"
          ></textarea>
          <p class="mt-1 text-xs text-slate-500">
            Tabs switch the language you're editing. Image upload inserts into the active language.
          </p>
        </div>

        <div>
          <label class="block text-sm font-medium">Cover image (shared)</label>
          <input v-model="form.cover_url" class="input mt-1" placeholder="https://… or upload" />
          <label class="btn-ghost mt-2 inline-flex cursor-pointer px-2 py-1 text-xs">
            {{ uploading ? "Uploading…" : "Upload cover" }}
            <input
              type="file"
              accept="image/*"
              class="hidden"
              :disabled="uploading"
              @change="onCoverFile"
            />
          </label>
          <img
            v-if="form.cover_url"
            :src="form.cover_url"
            alt=""
            class="mt-2 h-32 w-full rounded-md object-cover"
          />
        </div>
        <div>
          <label class="block text-sm font-medium">Location ({{ activeLocale.toUpperCase() }})</label>
          <input v-model="form.location[activeLocale]" class="input mt-1" />
        </div>

        <div class="md:col-span-2">
          <div class="flex items-center justify-between">
            <label class="block text-sm font-medium">Gallery (shared)</label>
            <label class="btn-ghost cursor-pointer px-2 py-1 text-xs">
              {{ uploading ? "Uploading…" : "Add photos" }}
              <input
                type="file"
                accept="image/*"
                multiple
                class="hidden"
                :disabled="uploading"
                @change="onGalleryFiles"
              />
            </label>
          </div>
          <p v-if="!form.gallery.length" class="mt-2 text-sm text-slate-500">
            No photos yet — upload some.
          </p>
          <div v-else class="mt-3 grid gap-3 sm:grid-cols-2">
            <div
              v-for="(g, i) in form.gallery"
              :key="i"
              class="flex gap-3 rounded-md border border-slate-200 p-2"
            >
              <img :src="g.url" alt="" class="h-20 w-20 shrink-0 rounded object-cover" />
              <div class="min-w-0 flex-1">
                <label class="block text-xs font-medium text-slate-500">Alt text (SEO)</label>
                <input
                  v-model="g.alt"
                  class="input mt-1 text-sm"
                  placeholder="Describe the photo"
                />
                <button
                  type="button"
                  class="mt-1 text-xs text-red-600 hover:underline"
                  @click="removeGalleryImage(i)"
                >
                  Remove
                </button>
              </div>
            </div>
          </div>
        </div>

        <label class="flex items-center gap-2 text-sm md:col-span-2">
          <input v-model="form.published" type="checkbox" />
          Published
        </label>
        <div class="flex gap-2 md:col-span-2">
          <button type="submit" class="btn-primary" :disabled="saving || uploading">
            {{ saving ? "Saving…" : "Save" }}
          </button>
          <button type="button" class="btn-ghost" @click="cancel">Cancel</button>
        </div>
      </form>
    </div>

    <p v-if="loading" class="mt-6 text-slate-500">Loading…</p>
    <p v-else-if="!trips.length" class="mt-6 text-slate-500">No trips yet.</p>
    <div v-else class="card mt-6 divide-y divide-slate-100 p-0">
      <div
        v-for="t in trips"
        :key="t.id"
        class="flex items-center justify-between gap-4 px-6 py-3"
      >
        <div class="min-w-0">
          <p class="truncate font-medium">
            {{ t.title.cs || t.title.en || t.title.es || "(untitled)" }}
          </p>
          <p class="truncate text-xs text-slate-500">
            /{{ t.slug }} · {{ t.gallery.length }} photo(s) ·
            <span v-if="!t.title.cs" class="text-amber-600">CS missing</span>
            <span v-if="!t.title.en" class="text-amber-600"> · EN missing</span>
            <span v-if="!t.title.es" class="text-amber-600"> · ES missing</span>
          </p>
        </div>
        <div class="flex shrink-0 items-center gap-2">
          <span
            class="rounded-full px-2 py-0.5 text-xs"
            :class="t.published ? 'bg-green-100 text-green-700' : 'bg-slate-100 text-slate-600'"
          >
            {{ t.published ? "published" : "draft" }}
          </span>
          <button class="btn-ghost px-2 py-1 text-xs" @click="togglePublished(t)">
            {{ t.published ? "Unpublish" : "Publish" }}
          </button>
          <button class="btn-ghost px-2 py-1 text-xs" @click="startEdit(t)">Edit</button>
          <button
            class="btn-ghost px-2 py-1 text-xs text-red-600 hover:bg-red-50"
            @click="remove(t)"
          >
            Delete
          </button>
        </div>
      </div>
    </div>
  </section>
</template>
