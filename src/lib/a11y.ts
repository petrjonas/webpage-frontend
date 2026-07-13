import { reactive, watch } from "vue";

export interface A11yState {
  fontScale: 1 | 2 | 3; // 100% / 115% / 130%
  contrast: boolean;
  reduceMotion: boolean;
  underline: boolean; // underline links + larger click targets
}

const KEY = "a11y";
const DEFAULT: A11yState = {
  fontScale: 1,
  contrast: false,
  reduceMotion: false,
  underline: false,
};

function load(): A11yState {
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) return { ...DEFAULT, ...JSON.parse(raw) };
  } catch {
    /* storage unavailable */
  }
  return { ...DEFAULT };
}

export const a11y = reactive<A11yState>(load());

/** Reflect the current settings as classes on <html>, consumed by style.css. */
export function applyA11y(): void {
  const el = document.documentElement;
  el.classList.toggle("a11y-font-2", a11y.fontScale === 2);
  el.classList.toggle("a11y-font-3", a11y.fontScale === 3);
  el.classList.toggle("a11y-contrast", a11y.contrast);
  el.classList.toggle("a11y-reduce-motion", a11y.reduceMotion);
  el.classList.toggle("a11y-underline", a11y.underline);
}

/** Apply immediately and persist on every change. Call once at app start. */
export function initA11y(): void {
  applyA11y();
  watch(
    a11y,
    () => {
      applyA11y();
      try {
        localStorage.setItem(KEY, JSON.stringify(a11y));
      } catch {
        /* ignore */
      }
    },
    { deep: true },
  );
}

export function resetA11y(): void {
  Object.assign(a11y, DEFAULT);
}
