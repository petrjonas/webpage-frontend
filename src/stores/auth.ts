import { defineStore } from "pinia";
import { api } from "@/lib/api";

interface State {
  token: string | null;
  email: string | null;
}

export const useAuthStore = defineStore("auth", {
  state: (): State => ({
    token: localStorage.getItem("token"),
    email: localStorage.getItem("email"),
  }),
  getters: {
    isAuthenticated: (s) => !!s.token,
  },
  actions: {
    async login(email: string, password: string) {
      const data = await api<{ access_token: string }>("/api/auth/login", {
        method: "POST",
        body: JSON.stringify({ email, password }),
      });
      this.token = data.access_token;
      this.email = email;
      localStorage.setItem("token", data.access_token);
      localStorage.setItem("email", email);
    },
    logout() {
      this.token = null;
      this.email = null;
      localStorage.removeItem("token");
      localStorage.removeItem("email");
    },
  },
});
