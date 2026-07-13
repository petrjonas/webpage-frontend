import { createI18n } from "vue-i18n";
import cs from "./locales/cs.json";
import en from "./locales/en.json";
import es from "./locales/es.json";

export const SUPPORTED_LOCALES = ["cs", "en", "es"] as const;
export type Locale = (typeof SUPPORTED_LOCALES)[number];
export const DEFAULT_LOCALE: Locale = "cs";

export function isLocale(value: unknown): value is Locale {
  return typeof value === "string" && (SUPPORTED_LOCALES as readonly string[]).includes(value);
}

export const i18n = createI18n({
  legacy: false,
  globalInjection: true,
  locale: detectInitialLocale(),
  fallbackLocale: DEFAULT_LOCALE,
  messages: { cs, en, es },
});

export function setLocale(locale: Locale): void {
  i18n.global.locale.value = locale;
  document.documentElement.setAttribute("lang", locale);
  try {
    localStorage.setItem("locale", locale);
  } catch {
    /* storage may be unavailable */
  }
}

export function detectInitialLocale(): Locale {
  try {
    const stored = localStorage.getItem("locale");
    if (isLocale(stored)) return stored;
  } catch {
    /* ignore */
  }
  const browser = navigator.language.slice(0, 2).toLowerCase();
  return isLocale(browser) ? browser : DEFAULT_LOCALE;
}

/** Prepend the locale prefix to a path, unless we're on the default (cs). */
export function localizedPath(path: string, locale: Locale): string {
  if (locale === DEFAULT_LOCALE) return path;
  return `/${locale}${path}`;
}

/**
 * Resolve a localized field to a single string, falling back through
 * the chosen locale → Czech → English → Spanish, returning "" if nothing is set.
 */
export function pickLocalized(
  field: { cs?: string; en?: string; es?: string } | null | undefined,
  locale: Locale,
): string {
  if (!field) return "";
  const order: Locale[] = [locale, ...SUPPORTED_LOCALES.filter((l) => l !== locale)];
  for (const l of order) {
    const v = field[l];
    if (v && v.trim()) return v;
  }
  return "";
}
