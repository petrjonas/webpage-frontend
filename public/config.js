// Runtime configuration. In production the container entrypoint overwrites this
// file from the API_BASE_URL environment variable, so one image works in every
// environment. Empty here → the app falls back to VITE_API_BASE_URL (dev).
window.__APP_CONFIG__ = { apiBaseUrl: "" };
