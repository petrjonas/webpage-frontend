# webpage-frontend

Vue 3 single-page app for the personal website — public pages (home, trips,
projects, about, contact) and the admin area for managing content.

## Tech
Vue 3 + TypeScript · Vite · Tailwind CSS · Vue Router · Pinia · vue-i18n
(**CS / EN / ES**) · marked + DOMPurify (Markdown).

## Highlights
- **Runtime config** — the backend API URL is injected at container start into
  `config.js` (`window.__APP_CONFIG__`), so **one image runs in every
  environment** (dev/prod). See `docker-entrypoint.sh` and `src/lib/api.ts`.
- **i18n** with a flag switcher; localized content resolved via `pickLocalized`.
- **Responsive images** — `srcset` from the media variants (mobile/tablet/desktop).
- **Accessibility** — skip link, focus-visible, reduced-motion, and a user
  panel (font size, high contrast, reduce motion, underline links).

## Layout
```
src/
├── views/               public pages + admin/ (trips, projects, about, media)
├── components/          AppHeader, ImageLightbox, AccessibilityPanel
├── stores/              Pinia (auth)
├── lib/                 api, upload, markdown, mediaMeta, a11y, lightbox
├── i18n/                locales cs/en/es + helpers
└── router/             routes + auth guard
public/config.js         runtime config (overwritten per environment at start)
```

## Run locally
Easiest via the monorepo `docker-compose.yml` (in the `webpage-ai` repo).
Standalone:
```bash
npm install
npm run dev            # Vite dev server on :5173
npm run type-check
npm run build          # production build → dist/ (served by nginx in prod)
```

## Configuration
- Dev: `VITE_API_BASE_URL` (build/runtime env) → default `http://localhost:8000`.
- Prod: `API_BASE_URL` env on the container → written into `/config.js` at start.

## CI/CD
`azure-pipelines.yml`: type-check → build `web-frontend` image (nginx) → deploy
the frontend Container App (Dev → approval → Prod), injecting `API_BASE_URL`.
