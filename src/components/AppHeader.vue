<script setup lang="ts">
import { computed, ref, watch } from "vue";
import { RouterLink, useRoute, useRouter } from "vue-router";
import { useI18n } from "vue-i18n";
import {
  DEFAULT_LOCALE,
  SUPPORTED_LOCALES,
  isLocale,
  localizedPath,
  setLocale,
  type Locale,
} from "@/i18n";

const route = useRoute();
const router = useRouter();
const { t, locale } = useI18n();
const open = ref(false);

const currentLocale = computed<Locale>(() => locale.value as Locale);

const FLAGS: Record<Locale, string> = { cs: "🇨🇿", en: "🇬🇧", es: "🇪🇸" };

const links = computed(() => [
  { path: "/about", label: t("nav.about") },
  { path: "/trips", label: t("nav.trips") },
  { path: "/projects", label: t("nav.projects") },
  { path: "/contact", label: t("nav.contact") },
]);

function lp(path: string): string {
  return localizedPath(path, currentLocale.value);
}

function switchLocale(target: Locale) {
  if (target === currentLocale.value) return;

  // Apply + persist immediately so the choice survives navigation.
  setLocale(target);

  // Admin routes aren't locale-prefixed; switch in place without navigating
  // (prefixing them would produce a route that matches nothing).
  if (route.path.startsWith("/admin")) return;

  // Public route: rebuild the same path under the target locale prefix.
  const segments = route.path.split("/").filter(Boolean);
  if (isLocale(segments[0])) segments.shift();
  const rest = "/" + segments.join("/");
  const next = target === DEFAULT_LOCALE ? rest : `/${target}${rest === "/" ? "" : rest}`;
  router.push(next + (route.hash || ""));
}

watch(
  () => route.fullPath,
  () => {
    open.value = false;
  },
);
</script>

<template>
  <header class="sticky top-0 z-40 border-b border-slate-200/60 glass">
    <div class="mx-auto flex max-w-6xl items-center justify-between px-4 py-3.5">
      <RouterLink
        :to="lp('/')"
        class="group flex items-center gap-2 font-mono text-sm font-semibold text-slate-800"
      >
        <span
          class="flex h-8 w-8 items-center justify-center rounded-lg bg-gradient-to-br from-brand-600 to-lagoon-500 text-white shadow-glow"
        >
          ◢
        </span>
        <span class="text-slate-400">~/</span><span class="gradient-text">petr</span>
        <span class="animate-pulse text-brand-500 group-hover:opacity-100">▸</span>
      </RouterLink>

      <nav :aria-label="t('a11y.primaryNav')" class="hidden items-center gap-1 md:flex">
        <RouterLink v-for="l in links" :key="l.path" :to="lp(l.path)" class="nav-link">
          {{ l.label }}
        </RouterLink>

        <!-- Language switcher: row of flag buttons -->
        <div class="ml-2 flex items-center gap-1" role="group" aria-label="Language">
          <button
            v-for="loc in SUPPORTED_LOCALES"
            :key="loc"
            type="button"
            class="flex h-8 w-8 items-center justify-center rounded-full text-lg leading-none transition hover:bg-slate-100"
            :class="
              loc === currentLocale
                ? 'ring-2 ring-brand-500 ring-offset-1'
                : 'opacity-60 hover:opacity-100'
            "
            :aria-label="t(`common.languages.${loc}`)"
            :aria-pressed="loc === currentLocale"
            :title="t(`common.languages.${loc}`)"
            @click="switchLocale(loc)"
          >
            {{ FLAGS[loc] }}
          </button>
        </div>
      </nav>

      <button
        class="rounded-lg p-2 text-slate-600 hover:bg-slate-100 md:hidden"
        :aria-label="t('a11y.menu')"
        :aria-expanded="open"
        aria-controls="mobile-nav"
        @click="open = !open"
      >
        <svg
          v-if="!open"
          xmlns="http://www.w3.org/2000/svg"
          class="h-6 w-6"
          fill="none"
          viewBox="0 0 24 24"
          stroke="currentColor"
          stroke-width="2"
        >
          <path stroke-linecap="round" stroke-linejoin="round" d="M4 7h16M4 12h16M4 17h16" />
        </svg>
        <svg
          v-else
          xmlns="http://www.w3.org/2000/svg"
          class="h-6 w-6"
          fill="none"
          viewBox="0 0 24 24"
          stroke="currentColor"
          stroke-width="2"
        >
          <path stroke-linecap="round" stroke-linejoin="round" d="M6 6l12 12M18 6L6 18" />
        </svg>
      </button>
    </div>

    <Transition
      enter-active-class="transition duration-200 ease-out"
      enter-from-class="-translate-y-2 opacity-0"
      leave-active-class="transition duration-150 ease-in"
      leave-to-class="-translate-y-2 opacity-0"
    >
      <nav
        v-if="open"
        id="mobile-nav"
        :aria-label="t('a11y.primaryNav')"
        class="border-t border-slate-200/60 px-4 py-3 md:hidden"
      >
        <RouterLink
          v-for="l in links"
          :key="l.path"
          :to="lp(l.path)"
          class="block rounded-lg px-3 py-2.5 text-sm font-medium text-slate-700 hover:bg-slate-100"
        >
          {{ l.label }}
        </RouterLink>
        <div class="my-2 border-t border-slate-200"></div>
        <div class="flex items-center gap-2 px-3 py-2" role="group" aria-label="Language">
          <button
            v-for="loc in SUPPORTED_LOCALES"
            :key="loc"
            type="button"
            class="flex h-9 w-9 items-center justify-center rounded-full text-xl leading-none transition hover:bg-slate-100"
            :class="
              loc === currentLocale
                ? 'ring-2 ring-brand-500 ring-offset-1'
                : 'opacity-60'
            "
            :aria-label="t(`common.languages.${loc}`)"
            :aria-pressed="loc === currentLocale"
            @click="switchLocale(loc)"
          >
            {{ FLAGS[loc] }}
          </button>
        </div>
      </nav>
    </Transition>
  </header>
</template>
