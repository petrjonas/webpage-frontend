<script setup lang="ts">
import { nextTick, onMounted, onUnmounted, ref, watch } from "vue";
import { useI18n } from "vue-i18n";
import { lightbox, closeLightbox } from "@/lib/lightbox";

const { t } = useI18n();
const closeBtn = ref<HTMLElement | null>(null);
let lastFocused: HTMLElement | null = null;

function onKey(e: KeyboardEvent) {
  if (!lightbox.src) return;
  if (e.key === "Escape") {
    closeLightbox();
  } else if (e.key === "Tab") {
    // Only the close button is focusable — keep focus trapped on it.
    e.preventDefault();
    closeBtn.value?.focus();
  }
}

// Move focus into the dialog on open, restore it to the trigger on close.
watch(
  () => lightbox.src,
  async (src) => {
    if (src) {
      lastFocused = document.activeElement as HTMLElement;
      await nextTick();
      closeBtn.value?.focus();
    } else if (lastFocused) {
      lastFocused.focus();
      lastFocused = null;
    }
  },
);

onMounted(() => window.addEventListener("keydown", onKey));
onUnmounted(() => window.removeEventListener("keydown", onKey));
</script>

<template>
  <Teleport to="body">
    <Transition name="fade">
      <div
        v-if="lightbox.src"
        role="dialog"
        aria-modal="true"
        :aria-label="lightbox.caption || lightbox.alt || t('a11y.imageViewer')"
        class="fixed inset-0 z-50 flex items-center justify-center bg-black/85 p-4"
        @click="closeLightbox"
      >
        <button
          ref="closeBtn"
          class="absolute right-4 top-4 text-3xl leading-none text-white/80 hover:text-white focus:outline-none focus:ring-2 focus:ring-white"
          :aria-label="t('a11y.close')"
          @click="closeLightbox"
        >
          &times;
        </button>
        <figure class="flex max-h-[90vh] max-w-[90vw] flex-col items-center" @click.stop>
          <img
            :src="lightbox.src"
            :alt="lightbox.alt"
            class="max-h-[80vh] max-w-full rounded-lg object-contain shadow-2xl"
          />
          <figcaption
            v-if="lightbox.caption || lightbox.description"
            class="mt-3 max-w-2xl text-center text-sm text-white/90"
          >
            <span v-if="lightbox.caption" class="font-medium">{{ lightbox.caption }}</span>
            <span v-if="lightbox.description" class="mt-1 block text-white/70">
              {{ lightbox.description }}
            </span>
          </figcaption>
        </figure>
      </div>
    </Transition>
  </Teleport>
</template>

<style scoped>
.fade-enter-active,
.fade-leave-active {
  transition: opacity 0.15s ease;
}
.fade-enter-from,
.fade-leave-to {
  opacity: 0;
}
</style>
