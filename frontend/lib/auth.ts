// lib/auth.ts
// Helpers for storing/reading JWT auth state in localStorage.

import { User, TokenResponse } from "@/types";

const TOKEN_KEY = "shopwave_token";
const USER_KEY = "shopwave_user";
const AUTH_CHANGED_EVENT = "shopwave-auth-changed";

function emitAuthChanged() {
  if (typeof window !== "undefined") {
    window.dispatchEvent(new Event(AUTH_CHANGED_EVENT));
  }
}

export function saveAuth(data: TokenResponse) {
  localStorage.setItem(TOKEN_KEY, data.access_token);
  localStorage.setItem(USER_KEY, JSON.stringify(data.user));
  emitAuthChanged();
}

export function getToken(): string | null {
  return localStorage.getItem(TOKEN_KEY);
}

export function getUser(): User | null {
  const raw = localStorage.getItem(USER_KEY);
  return raw ? JSON.parse(raw) : null;
}

export function clearAuth() {
  localStorage.removeItem(TOKEN_KEY);
  localStorage.removeItem(USER_KEY);
  emitAuthChanged();
}

export function isLoggedIn(): boolean {
  return !!getToken();
}
