<script setup lang="ts">
import { nextTick, ref } from "vue";
import { useI18n } from "vue-i18n";
import { a11y, resetA11y } from "@/lib/a11y";

const { t } = useI18n();
const open = ref(false);
const panel = ref<HTMLElement | null>(null);

async function toggle() {
  open.value = !open.value;
  if (open.value) {
    await nextTick();
    panel.value?.querySelector<HTMLElement>("button, [tabindex]")?.focus();
  }
}

function onKeydown(e: KeyboardEvent) {
  if (e.key === "Escape") open.value = false;
}
</script>

<template>
  <div class="fixed bottom-4 left-4 z-50 print:hidden" @keydown="onKeydown">
    <!-- Toggle button -->
    <button
      type="button"
      class="flex h-12 w-12 items-center justify-center rounded-full bg-brand-600 text-white shadow-glow transition hover:bg-brand-700 focus:outline-none focus:ring-2 focus:ring-brand-500 focus:ring-offset-2"
      :aria-expanded="open"
      aria-controls="a11y-panel"
      :aria-label="t('a11y.title')"
      @click="toggle"
    >
      <!-- universal access icon -->
      <svg class="h-7 w-7" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
        <path
          d="M12 2a2 2 0 110 4 2 2 0 010-4zm8 5.2c-.2-.6-.9-.9-1.5-.7L15 7.9c-.9.3-1.9.5-3 .5s-2.1-.2-3-.5L5.5 6.5c-.6-.2-1.3.1-1.5.7-.2.6.1 1.3.7 1.5l3.8 1.3v2.3l-1.7 5.6c-.2.7.2 1.4.9 1.6.7.2 1.4-.2 1.6-.9L11 15.5h2l1.7 4.9c.2.7.9 1.1 1.6.9.7-.2 1.1-.9.9-1.6l-1.7-5.6v-2.3l3.8-1.3c.6-.2 1-.9.7-1.5z"
        />
      </svg>
    </button>

    <!-- Panel -->
    <Transition
      enter-active-class="transition duration-150 ease-out"
      enter-from-class="translate-y-2 opacity-0"
      leave-active-class="transition duration-100 ease-in"
      leave-to-class="translate-y-2 opacity-0"
    >
      <div
        v-if="open"
        id="a11y-panel"
        ref="panel"
        role="region"
        :aria-label="t('a11y.title')"
        class="absolute bottom-14 left-0 w-72 rounded-2xl border border-slate-200 bg-white p-4 shadow-card"
      >
        <div class="flex items-center justify-between">
          <h2 class="text-sm font-semibold text-slate-900">{{ t("a11y.title") }}</h2>
          <button
            type="button"
            class="rounded-lg p-1 text-slate-500 hover:bg-slate-100 focus:outline-none focus:ring-2 focus:ring-brand-500"
            :aria-label="t('a11y.close')"
            @click="open = false"
          >
            ✕
          </button>
        </div>

        <!-- Font size -->
        <fieldset class="mt-4">
          <legend class="text-xs font-medium text-slate-600">{{ t("a11y.fontSize") }}</legend>
          <div class="mt-1.5 flex gap-1" role="group">
            <button
              v-for="lvl in [1, 2, 3]"
              :key="lvl"
              type="button"
              class="flex-1 rounded-lg border py-1.5 focus:outline-none focus:ring-2 focus:ring-brand-500"
              :class="
                a11y.fontScale === lvl
                  ? 'border-brand-500 bg-brand-50 text-brand-700'
                  : 'border-slate-200 text-slate-600 hover:bg-slate-50'
              "
              :style="{ fontSize: `${0.8 + lvl * 0.15}rem` }"
              :aria-pressed="a11y.fontScale === lvl"
              :aria-label="`${t('a11y.fontSize')} ${lvl}`"
              @click="a11y.fontScale = lvl as 1 | 2 | 3"
            >
              A
            </button>
          </div>
        </fieldset>

        <!-- Toggles -->
        <div class="mt-3 space-y-1">
          <button
            type="button"
            class="flex w-full items-center justify-between rounded-lg px-2 py-2 text-left text-sm hover:bg-slate-50 focus:outline-none focus:ring-2 focus:ring-brand-500"
            :aria-pressed="a11y.contrast"
            @click="a11y.contrast = !a11y.contrast"
          >
            {{ t("a11y.contrast") }}
            <span :class="a11y.contrast ? 'text-brand-600' : 'text-slate-300'" aria-hidden="true">
              {{ a11y.contrast ? "◉" : "○" }}
            </span>
          </button>
          <button
            type="button"
            class="flex w-full items-center justify-between rounded-lg px-2 py-2 text-left text-sm hover:bg-slate-50 focus:outline-none focus:ring-2 focus:ring-brand-500"
            :aria-pressed="a11y.reduceMotion"
            @click="a11y.reduceMotion = !a11y.reduceMotion"
          >
            {{ t("a11y.reduceMotion") }}
            <span :class="a11y.reduceMotion ? 'text-brand-600' : 'text-slate-300'" aria-hidden="true">
              {{ a11y.reduceMotion ? "◉" : "○" }}
            </span>
          </button>
          <button
            type="button"
            class="flex w-full items-center justify-between rounded-lg px-2 py-2 text-left text-sm hover:bg-slate-50 focus:outline-none focus:ring-2 focus:ring-brand-500"
            :aria-pressed="a11y.underline"
            @click="a11y.underline = !a11y.underline"
          >
            {{ t("a11y.underline") }}
            <span :class="a11y.underline ? 'text-brand-600' : 'text-slate-300'" aria-hidden="true">
              {{ a11y.underline ? "◉" : "○" }}
            </span>
          </button>
        </div>

        <button
          type="button"
          class="mt-3 w-full rounded-lg py-1.5 text-xs text-slate-500 hover:bg-slate-100 focus:outline-none focus:ring-2 focus:ring-brand-500"
          @click="resetA11y"
        >
          {{ t("a11y.reset") }}
        </button>
      </div>
    </Transition>
  </div>
</template>
