import { createRouter, createWebHistory } from "vue-router";
import { useAuthStore } from "@/stores/auth";
import { isLocale, setLocale } from "@/i18n";

const lp = "/:locale(en|es)?";

export const router = createRouter({
  history: createWebHistory(),
  routes: [
    { path: `${lp}`, name: "home", component: () => import("@/views/HomeView.vue") },
    { path: `${lp}/about`, name: "about", component: () => import("@/views/AboutView.vue") },
    { path: `${lp}/trips`, name: "trips", component: () => import("@/views/TripsView.vue") },
    {
      path: `${lp}/trips/:slug`,
      name: "trip-detail",
      component: () => import("@/views/TripDetailView.vue"),
    },
    {
      path: `${lp}/projects`,
      name: "projects",
      component: () => import("@/views/ProjectsView.vue"),
    },
    {
      path: `${lp}/contact`,
      name: "contact",
      component: () => import("@/views/ContactView.vue"),
    },
    {
      path: "/admin/login",
      name: "admin-login",
      component: () => import("@/views/admin/LoginView.vue"),
    },
    {
      path: "/admin",
      name: "admin",
      component: () => import("@/views/admin/DashboardView.vue"),
      meta: { requiresAuth: true },
    },
    {
      path: "/admin/trips",
      name: "admin-trips",
      component: () => import("@/views/admin/TripsManageView.vue"),
      meta: { requiresAuth: true },
    },
    {
      path: "/admin/projects",
      name: "admin-projects",
      component: () => import("@/views/admin/ProjectsManageView.vue"),
      meta: { requiresAuth: true },
    },
    {
      path: "/admin/about",
      name: "admin-about",
      component: () => import("@/views/admin/AboutManageView.vue"),
      meta: { requiresAuth: true },
    },
    {
      path: "/admin/media",
      name: "admin-media",
      component: () => import("@/views/admin/MediaManageView.vue"),
      meta: { requiresAuth: true },
    },
  ],
  scrollBehavior: () => ({ top: 0 }),
});

router.beforeEach((to) => {
  const param = to.params.locale;
  const urlLocale = typeof param === "string" ? param : "";
  // An explicit locale prefix wins and is persisted; otherwise keep the
  // user's chosen/detected locale (default-locale public paths and admin).
  if (isLocale(urlLocale)) setLocale(urlLocale);

  if (to.meta.requiresAuth) {
    const auth = useAuthStore();
    if (!auth.isAuthenticated) {
      return { name: "admin-login", query: { redirect: to.fullPath } };
    }
  }
});
