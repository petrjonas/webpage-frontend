<script setup lang="ts">
import { onMounted, ref } from "vue";
import { useHead } from "@unhead/vue";
import { useRouter, RouterLink } from "vue-router";
import { api } from "@/lib/api";
import { useAuthStore } from "@/stores/auth";
import type { Project, Trip } from "@/types";

const router = useRouter();
const auth = useAuthStore();
const trips = ref<Trip[]>([]);
const projects = ref<Project[]>([]);

useHead({ title: "Admin" });

onMounted(async () => {
  try {
    [trips.value, projects.value] = await Promise.all([
      api<Trip[]>("/api/trips/admin/all", { auth: true }),
      api<Project[]>("/api/projects/admin/all", { auth: true }),
    ]);
  } catch {
    auth.logout();
    router.replace({ name: "admin-login" });
  }
});

function signOut() {
  auth.logout();
  router.replace({ name: "admin-login" });
}
</script>

<template>
  <section>
    <div class="flex items-center justify-between">
      <h1 class="text-3xl font-bold">Admin</h1>
      <button class="btn-ghost" @click="signOut">Sign out</button>
    </div>
    <p class="mt-2 text-sm text-slate-500">Signed in as {{ auth.email }}</p>

    <div class="mt-8 grid gap-6 md:grid-cols-2">
      <RouterLink to="/admin/trips" class="card block hover:border-brand-500">
        <div class="flex items-center justify-between">
          <h2 class="text-lg font-semibold">Trips ({{ trips.length }})</h2>
          <span class="text-sm text-brand-600">Manage &rarr;</span>
        </div>
        <ul class="mt-3 space-y-1 text-sm">
          <li v-for="t in trips" :key="t.id" class="flex items-center justify-between">
            <span class="truncate">{{ t.title.cs || t.title.en || t.title.es || "(untitled)" }}</span>
            <span v-if="!t.published" class="text-xs text-slate-500">draft</span>
          </li>
          <li v-if="!trips.length" class="text-slate-500">No trips yet.</li>
        </ul>
      </RouterLink>
      <RouterLink to="/admin/projects" class="card block hover:border-brand-500">
        <div class="flex items-center justify-between">
          <h2 class="text-lg font-semibold">Projects ({{ projects.length }})</h2>
          <span class="text-sm text-brand-600">Manage &rarr;</span>
        </div>
        <ul class="mt-3 space-y-1 text-sm">
          <li v-for="p in projects" :key="p.id" class="flex items-center justify-between">
            <span class="truncate">{{ p.title.cs || p.title.en || p.title.es || "(untitled)" }}</span>
            <span v-if="!p.published" class="text-xs text-slate-500">draft</span>
          </li>
          <li v-if="!projects.length" class="text-slate-500">No projects yet.</li>
        </ul>
      </RouterLink>
      <RouterLink to="/admin/about" class="card block hover:border-brand-500">
        <div class="flex items-center justify-between">
          <h2 class="text-lg font-semibold">About</h2>
          <span class="text-sm text-brand-600">Manage &rarr;</span>
        </div>
        <p class="mt-3 text-sm text-slate-500">
          Profile, work experience, education and skills.
        </p>
      </RouterLink>
      <RouterLink to="/admin/media" class="card block hover:border-brand-500">
        <div class="flex items-center justify-between">
          <h2 class="text-lg font-semibold">Media library</h2>
          <span class="text-sm text-brand-600">Manage &rarr;</span>
        </div>
        <p class="mt-3 text-sm text-slate-500">
          Uploaded images, size variants, and permanent deletion.
        </p>
      </RouterLink>
    </div>
  </section>
</template>
