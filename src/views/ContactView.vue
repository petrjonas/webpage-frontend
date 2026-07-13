<script setup lang="ts">
import { reactive, ref } from "vue";
import { useHead } from "@unhead/vue";
import { useI18n } from "vue-i18n";
import { api } from "@/lib/api";

const { t } = useI18n();
useHead({ title: () => t("meta.contactTitle") });

const form = reactive({ name: "", email: "", subject: "", message: "" });
const sent = ref(false);
const error = ref<string | null>(null);
const submitting = ref(false);

function validate(): string | null {
  if (!form.name.trim()) return t("contact.validation.name");
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email)) return t("contact.validation.email");
  if (!form.subject.trim()) return t("contact.validation.subject");
  if (form.message.trim().length < 5) return t("contact.validation.message");
  return null;
}

async function submit() {
  error.value = validate();
  if (error.value) return;
  submitting.value = true;
  try {
    await api("/api/contact", { method: "POST", body: JSON.stringify(form) });
    sent.value = true;
  } catch (e) {
    error.value = (e as Error).message;
  } finally {
    submitting.value = false;
  }
}
</script>

<template>
  <section class="grid gap-10 lg:grid-cols-2">
    <div>
      <p class="kicker">~/contact</p>
      <h1 class="mt-2 text-4xl font-extrabold tracking-tight">{{ t("contact.heading") }}</h1>
      <p class="mt-3 max-w-md text-slate-600">{{ t("contact.intro") }}</p>
      <div class="mt-8 rounded-2xl border border-slate-200 bg-ink p-5 font-mono text-sm">
        <p class="text-slate-500">
          <span class="text-emerald-400">~</span> {{ t("contact.terminal.command") }}
        </p>
        <p class="mt-2 text-brand-300">
          {{ t("contact.terminal.awaiting") }}<span class="animate-pulse">_</span>
        </p>
      </div>
    </div>

    <div class="card">
      <form
        v-if="!sent"
        class="space-y-4"
        novalidate
        :aria-describedby="error ? 'contact-error' : undefined"
        @submit.prevent="submit"
      >
        <div class="grid gap-4 sm:grid-cols-2">
          <div>
            <label for="contact-name" class="block text-sm font-medium text-slate-700">
              {{ t("contact.form.name") }}
            </label>
            <input
              id="contact-name"
              v-model="form.name"
              autocomplete="name"
              required
              aria-required="true"
              class="input mt-1.5"
            />
          </div>
          <div>
            <label for="contact-email" class="block text-sm font-medium text-slate-700">
              {{ t("contact.form.email") }}
            </label>
            <input
              id="contact-email"
              v-model="form.email"
              type="email"
              autocomplete="email"
              required
              aria-required="true"
              class="input mt-1.5"
            />
          </div>
        </div>
        <div>
          <label for="contact-subject" class="block text-sm font-medium text-slate-700">
            {{ t("contact.form.subject") }}
          </label>
          <input
            id="contact-subject"
            v-model="form.subject"
            required
            aria-required="true"
            class="input mt-1.5"
          />
        </div>
        <div>
          <label for="contact-message" class="block text-sm font-medium text-slate-700">
            {{ t("contact.form.message") }}
          </label>
          <textarea
            id="contact-message"
            v-model="form.message"
            rows="5"
            required
            aria-required="true"
            class="input mt-1.5"
          />
        </div>
        <p v-if="error" id="contact-error" role="alert" class="text-sm text-red-600">{{ error }}</p>
        <button type="submit" class="btn-primary w-full" :disabled="submitting">
          {{ submitting ? t("contact.form.sending") : t("contact.form.send") }}
        </button>
      </form>

      <div v-else role="status" class="flex flex-col items-center py-10 text-center">
        <div
          class="flex h-14 w-14 items-center justify-center rounded-full bg-emerald-100 text-2xl"
          aria-hidden="true"
        >
          ✓
        </div>
        <p class="mt-4 text-lg font-semibold text-slate-900">{{ t("contact.success.title") }}</p>
        <p class="mt-1 text-sm text-slate-600">{{ t("contact.success.body") }}</p>
      </div>
    </div>
  </section>
</template>
