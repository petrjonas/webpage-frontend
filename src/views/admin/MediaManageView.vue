<script setup lang="ts">
import { computed, onMounted, onUnmounted, reactive, ref } from "vue";
import { useHead } from "@unhead/vue";
import { useRouter, RouterLink } from "vue-router";
import { api, ApiError } from "@/lib/api";
import { useAuthStore } from "@/stores/auth";
import { SUPPORTED_LOCALES, type Locale } from "@/i18n";
import type { LocalizedText, MediaAsset, MediaVariant } from "@/types";

const router = useRouter();
const auth = useAuthStore();

useHead({ title: "Media library" });

const assets = ref<MediaAsset[]>([]);
const loading = ref(true);
const error = ref<string | null>(null);
const busy = ref<number | null>(null);

// --- metadata editing ---
const editingId = ref<number | null>(null);
const activeLocale = ref<Locale>("cs");
const emptyLoc = (): LocalizedText => ({ cs: "", en: "", es: "" });
const meta = reactive<{ alt: LocalizedText; caption: LocalizedText; description: LocalizedText }>({
  alt: emptyLoc(),
  caption: emptyLoc(),
  description: emptyLoc(),
});

function startEdit(a: MediaAsset) {
  editingId.value = a.id;
  activeLocale.value = "cs";
  Object.assign(meta, {
    alt: { ...a.alt },
    caption: { ...a.caption },
    description: { ...a.description },
  });
}

function cancelEdit() {
  editingId.value = null;
}

async function saveMeta(a: MediaAsset) {
  busy.value = a.id;
  error.value = null;
  try {
    await api(`/api/media/admin/assets/${a.id}`, {
      method: "PUT",
      auth: true,
      body: JSON.stringify({ alt: meta.alt, caption: meta.caption, description: meta.description }),
    });
    editingId.value = null;
    await load();
  } catch (e) {
    if (!handleAuthError(e)) error.value = (e as Error).message;
  } finally {
    busy.value = null;
  }
}

function handleAuthError(e: unknown) {
  if (e instanceof ApiError && (e.status === 401 || e.status === 403)) {
    auth.logout();
    router.replace({ name: "admin-login" });
    return true;
  }
  return false;
}

let pollTimer: ReturnType<typeof setTimeout> | undefined;

async function load() {
  loading.value = true;
  error.value = null;
  try {
    assets.value = await api<MediaAsset[]>("/api/media/admin/assets", { auth: true });
    // Auto-refresh while images are still being processed off-request.
    clearTimeout(pollTimer);
    if (assets.value.some((a) => a.status === "processing")) {
      pollTimer = setTimeout(load, 3000);
    }
  } catch (e) {
    if (!handleAuthError(e)) error.value = (e as Error).message;
  } finally {
    loading.value = false;
  }
}

onUnmounted(() => clearTimeout(pollTimer));

// --- folders (flat categories) ---
const selectedFolder = ref<string | null>(null); // null = all, "" = unfiled

const folders = computed(() => {
  const counts = new Map<string, number>();
  for (const a of assets.value) counts.set(a.folder, (counts.get(a.folder) ?? 0) + 1);
  const named = [...counts.entries()]
    .filter(([name]) => name !== "")
    .map(([name, count]) => ({ name, count }))
    .sort((x, y) => x.name.localeCompare(y.name));
  return { named, unfiled: counts.get("") ?? 0 };
});

// Known folder names for the move datalist.
const folderNames = computed(() => folders.value.named.map((f) => f.name));

const filtered = computed(() => {
  if (selectedFolder.value === null) return assets.value;
  return assets.value.filter((a) => a.folder === selectedFolder.value);
});

async function moveAsset(a: MediaAsset, folder: string) {
  const next = folder.trim();
  if (next === a.folder) return;
  busy.value = a.id;
  error.value = null;
  try {
    await api(`/api/media/admin/assets/${a.id}/folder`, {
      method: "PUT",
      auth: true,
      body: JSON.stringify({ folder: next }),
    });
    await load();
  } catch (e) {
    if (!handleAuthError(e)) error.value = (e as Error).message;
  } finally {
    busy.value = null;
  }
}

async function renameFolder(name: string) {
  const to = window.prompt(`Rename folder "${name}" to:`, name);
  if (to === null || to.trim() === name) return;
  error.value = null;
  try {
    await api("/api/media/admin/folders/rename", {
      method: "POST",
      auth: true,
      body: JSON.stringify({ src: name, dst: to.trim() }),
    });
    if (selectedFolder.value === name) selectedFolder.value = to.trim() || null;
    await load();
  } catch (e) {
    if (!handleAuthError(e)) error.value = (e as Error).message;
  }
}

function thumb(a: MediaAsset): string {
  const m = a.variants.find((v) => v.name === "mobile") ?? a.variants[0];
  return m?.url ?? a.url;
}

function fmtSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(0)} KB`;
  return `${(bytes / 1024 / 1024).toFixed(1)} MB`;
}

function variantLabel(v: MediaVariant): string {
  return `${v.name} · ${v.width}px · ${fmtSize(v.bytes)}`;
}

async function remove(a: MediaAsset) {
  const warn = a.used_in.length
    ? `\n\n⚠ Still used in: ${a.used_in.map((u) => `${u.kind} “${u.label}”`).join(", ")}.\nDeleting will break those references.`
    : "";
  if (!window.confirm(`Physically delete this image and all its size variants?${warn}`)) return;
  busy.value = a.id;
  error.value = null;
  try {
    await api(`/api/media/admin/assets/${a.id}`, { method: "DELETE", auth: true });
    await load();
  } catch (e) {
    if (!handleAuthError(e)) error.value = (e as Error).message;
  } finally {
    busy.value = null;
  }
}

onMounted(load);
</script>

<template>
  <section>
    <div class="flex items-center justify-between">
      <div>
        <RouterLink to="/admin" class="text-sm text-brand-600 hover:underline">&larr; Admin</RouterLink>
        <h1 class="mt-1 text-3xl font-bold">Media library</h1>
      </div>
      <p class="text-sm text-slate-500">{{ assets.length }} image(s)</p>
    </div>

    <p class="mt-2 text-sm text-slate-500">
      Every upload is stored as mobile / tablet / desktop WebP variants plus the original.
      Deleting removes all variants from storage permanently.
    </p>

    <p v-if="error" class="mt-4 text-sm text-red-600">{{ error }}</p>
    <datalist id="media-folders">
      <option v-for="name in folderNames" :key="name" :value="name" />
    </datalist>

    <p v-if="loading" class="mt-6 text-slate-500">Loading…</p>
    <p v-else-if="!assets.length" class="mt-6 text-slate-500">
      No images uploaded yet. Images added to trips appear here.
    </p>

    <div v-else class="mt-6 grid gap-6 lg:grid-cols-[210px_1fr]">
      <!-- folder sidebar -->
      <aside class="space-y-1" aria-label="Folders">
        <button
          type="button"
          class="flex w-full items-center justify-between rounded-lg px-3 py-2 text-left text-sm"
          :class="selectedFolder === null ? 'bg-brand-50 text-brand-700' : 'hover:bg-slate-100'"
          @click="selectedFolder = null"
        >
          <span>All</span><span class="text-xs text-slate-400">{{ assets.length }}</span>
        </button>
        <div v-for="f in folders.named" :key="f.name" class="flex items-center gap-1">
          <button
            type="button"
            class="flex flex-1 items-center justify-between overflow-hidden rounded-lg px-3 py-2 text-left text-sm"
            :class="selectedFolder === f.name ? 'bg-brand-50 text-brand-700' : 'hover:bg-slate-100'"
            @click="selectedFolder = f.name"
          >
            <span class="truncate">📁 {{ f.name }}</span>
            <span class="ml-2 shrink-0 text-xs text-slate-400">{{ f.count }}</span>
          </button>
          <button
            type="button"
            class="rounded-lg px-1.5 py-1 text-xs text-slate-400 hover:bg-slate-100 hover:text-slate-700"
            title="Rename folder"
            aria-label="Rename folder"
            @click="renameFolder(f.name)"
          >
            ✎
          </button>
        </div>
        <button
          v-if="folders.unfiled"
          type="button"
          class="flex w-full items-center justify-between rounded-lg px-3 py-2 text-left text-sm"
          :class="selectedFolder === '' ? 'bg-brand-50 text-brand-700' : 'hover:bg-slate-100'"
          @click="selectedFolder = ''"
        >
          <span class="text-slate-500">Unfiled</span>
          <span class="text-xs text-slate-400">{{ folders.unfiled }}</span>
        </button>
      </aside>

      <!-- filtered grid -->
      <div>
        <p v-if="!filtered.length" class="text-sm text-slate-500">No images in this folder.</p>
        <div class="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
          <div v-for="a in filtered" :key="a.id" class="card overflow-hidden p-0">
        <a :href="a.url" target="_blank" rel="noopener noreferrer" class="relative block bg-slate-100">
          <img :src="thumb(a)" :alt="a.original_name" loading="lazy" class="h-40 w-full object-cover" />
          <span
            v-if="a.status === 'processing'"
            class="absolute left-2 top-2 rounded-full bg-amber-500/90 px-2 py-0.5 text-xs font-medium text-white"
          >
            ⏳ Processing…
          </span>
          <span
            v-else-if="a.status === 'failed'"
            class="absolute left-2 top-2 rounded-full bg-red-600/90 px-2 py-0.5 text-xs font-medium text-white"
          >
            ⚠ Failed
          </span>
        </a>
        <div class="p-4">
          <p class="truncate text-sm font-medium" :title="a.original_name">
            {{ a.original_name || "(unnamed)" }}
          </p>
          <p class="mt-1 text-xs text-slate-500">
            {{ a.width }}×{{ a.height }} · {{ fmtSize(a.size_bytes) }} total
          </p>
          <ul class="mt-2 space-y-0.5">
            <li v-for="v in a.variants" :key="v.name" class="font-mono text-[11px] text-slate-400">
              {{ variantLabel(v) }}
            </li>
          </ul>

          <p v-if="a.used_in.length" class="mt-2 text-xs text-amber-600">
            Used in: {{ a.used_in.map((u) => u.label).join(", ") }}
          </p>
          <p v-else class="mt-2 text-xs text-slate-400">Unused</p>

          <!-- folder -->
          <div class="mt-2 flex items-center gap-1">
            <span class="text-xs text-slate-400" aria-hidden="true">📁</span>
            <input
              :value="a.folder"
              list="media-folders"
              placeholder="Unfiled"
              aria-label="Folder"
              class="input h-7 px-2 py-1 text-xs"
              :disabled="busy === a.id"
              @change="moveAsset(a, ($event.target as HTMLInputElement).value)"
            />
          </div>

          <!-- metadata editor -->
          <div v-if="editingId === a.id" class="mt-3 rounded-md border border-slate-200 p-2">
            <div class="flex gap-1 border-b border-slate-200">
              <button
                v-for="loc in SUPPORTED_LOCALES"
                :key="loc"
                type="button"
                class="-mb-px border-b-2 px-2 py-1 text-xs font-medium"
                :class="
                  activeLocale === loc
                    ? 'border-brand-600 text-brand-700'
                    : 'border-transparent text-slate-500'
                "
                @click="activeLocale = loc"
              >
                {{ loc.toUpperCase() }}
              </button>
            </div>
            <label class="mt-2 block text-[11px] font-medium text-slate-500">Alt text</label>
            <input v-model="meta.alt[activeLocale]" class="input mt-0.5 text-sm" />
            <label class="mt-2 block text-[11px] font-medium text-slate-500">Caption</label>
            <input v-model="meta.caption[activeLocale]" class="input mt-0.5 text-sm" />
            <label class="mt-2 block text-[11px] font-medium text-slate-500">Description</label>
            <textarea
              v-model="meta.description[activeLocale]"
              rows="2"
              class="input mt-0.5 text-sm"
            ></textarea>
            <div class="mt-2 flex gap-2">
              <button class="btn-primary px-2 py-1 text-xs" :disabled="busy === a.id" @click="saveMeta(a)">
                {{ busy === a.id ? "Saving…" : "Save" }}
              </button>
              <button class="btn-ghost px-2 py-1 text-xs" @click="cancelEdit">Cancel</button>
            </div>
          </div>
          <template v-else>
            <p class="mt-2 text-xs text-slate-500">
              <span class="font-medium">Caption:</span>
              {{ a.caption.cs || a.caption.en || a.caption.es || "—" }}
            </p>
          </template>

          <div class="mt-3 flex gap-2">
            <button
              v-if="editingId !== a.id"
              class="btn-ghost px-2 py-1 text-xs"
              @click="startEdit(a)"
            >
              Edit metadata
            </button>
            <button
              class="btn-ghost px-2 py-1 text-xs text-red-600 hover:bg-red-50"
              :disabled="busy === a.id"
              @click="remove(a)"
            >
              {{ busy === a.id ? "Deleting…" : "Delete permanently" }}
            </button>
          </div>
          </div>
        </div>
        </div>
      </div>
    </div>
  </section>
</template>
