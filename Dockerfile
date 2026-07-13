# syntax=docker/dockerfile:1.7

# ---------- base ----------
FROM node:20-alpine AS base
WORKDIR /app
COPY package.json ./
RUN npm install

# ---------- dev ----------
FROM base AS dev
COPY . .
EXPOSE 5173
CMD ["npm", "run", "dev", "--", "--host", "0.0.0.0"]

# ---------- build ----------
FROM base AS build
COPY . .
RUN npm run build

# ---------- prod (nginx) ----------
# API URL is injected at container start (see docker-entrypoint.sh), not baked
# at build time — so one image runs in dev and prod. Set API_BASE_URL per env.
FROM nginx:1.27-alpine AS prod
COPY --from=build /app/dist /usr/share/nginx/html
COPY nginx.conf /etc/nginx/conf.d/default.conf
COPY docker-entrypoint.sh /docker-entrypoint.d/40-runtime-config.sh
RUN chmod +x /docker-entrypoint.d/40-runtime-config.sh
EXPOSE 80
CMD ["nginx", "-g", "daemon off;"]
