#!/bin/sh
# Runs on container start (nginx image executes /docker-entrypoint.d/*.sh before
# launching nginx). Regenerates the runtime config from API_BASE_URL so a single
# image serves any environment.
set -e
cat > /usr/share/nginx/html/config.js <<EOF
window.__APP_CONFIG__ = { apiBaseUrl: "${API_BASE_URL:-}" };
EOF
