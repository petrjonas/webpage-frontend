<script setup lang="ts">
import { computed } from "vue";
import { useHead } from "@unhead/vue";
import { useI18n } from "vue-i18n";
import AppHeader from "@/components/AppHeader.vue";
import ImageLightbox from "@/components/ImageLightbox.vue";
import AccessibilityPanel from "@/components/AccessibilityPanel.vue";
import { initA11y } from "@/lib/a11y";

const { t, locale } = useI18n();
const year = computed(() => new Date().getFullYear());

initA11y();

useHead({
  titleTemplate: (title?: string) =>
    title ? `${title} · ${t("meta.siteName")}` : t("meta.siteName"),
  meta: [
    { name: "description", content: () => t("meta.siteDescription") },
    { property: "og:type", content: "website" },
  ],
  htmlAttrs: { lang: () => locale.value },
});
</script>

<template>
  <div class="relative flex min-h-screen flex-col">
    <!-- Skip to main content (visible on keyboard focus) -->
    <a
      href="#main"
      class="sr-only z-50 rounded-lg bg-brand-600 px-4 py-2 text-sm font-medium text-white focus:not-sr-only focus:absolute focus:left-4 focus:top-4"
    >
      {{ t("a11y.skipToContent") }}
    </a>

    <!-- ambient background -->
    <div class="pointer-events-none fixed inset-0 -z-10 overflow-hidden">
      <div class="absolute inset-0 bg-hero-grid [background-size:28px_28px]"></div>
      <div
        class="absolute -left-32 -top-32 h-96 w-96 rounded-full bg-brand-300/30 blur-3xl"
      ></div>
      <div
        class="absolute -right-32 top-40 h-96 w-96 rounded-full bg-lagoon-400/20 blur-3xl"
      ></div>
      <div
        class="absolute bottom-0 left-1/2 h-80 w-[40rem] -translate-x-1/2 rounded-full bg-sunset-400/10 blur-3xl"
      ></div>
    </div>

    <AppHeader />

    <main id="main" tabindex="-1" class="mx-auto w-full max-w-6xl flex-1 px-4 py-10 focus:outline-none md:py-14">
      <RouterView v-slot="{ Component }">
        <Transition
          mode="out-in"
          enter-active-class="transition duration-300 ease-out"
          enter-from-class="translate-y-2 opacity-0"
          leave-active-class="transition duration-150 ease-in"
          leave-to-class="opacity-0"
        >
          <component :is="Component" />
        </Transition>
      </RouterView>
    </main>

    <footer class="border-t border-slate-200/60 py-8">
      <div
        class="mx-auto flex max-w-6xl flex-col items-center justify-between gap-3 px-4 text-sm text-slate-500 sm:flex-row"
      >
        <p class="font-mono">
          <span class="text-slate-400">$</span> echo
          "{{ t("footer.copyright", { year }) }}"
        </p>
        <p class="font-mono text-xs text-slate-400">{{ t("footer.builtWith") }}</p>
      </div>
    </footer>

    <ImageLightbox />
    <AccessibilityPanel />
  </div>
</template>
