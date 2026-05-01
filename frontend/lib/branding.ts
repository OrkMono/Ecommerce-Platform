// lib/branding.ts
// Simple branding preferences store (logo URL) using localStorage.

const LOGO_KEY = "shopwave_logo_url";
export const BRANDING_CHANGED_EVENT = "shopwave-branding-changed";

export const DEFAULT_LOGO_URL = "/logo-khshop.svg";

export function getLogoUrl(): string {
  if (typeof window === "undefined") return DEFAULT_LOGO_URL;
  try {
    const value = localStorage.getItem(LOGO_KEY);
    return value && value.trim().length > 0 ? value : DEFAULT_LOGO_URL;
  } catch {
    return DEFAULT_LOGO_URL;
  }
}

export function setLogoUrl(url: string): void {
  if (typeof window === "undefined") return;
  const next = url.trim();
  if (!next) {
    localStorage.removeItem(LOGO_KEY);
  } else {
    localStorage.setItem(LOGO_KEY, next);
  }
  window.dispatchEvent(new Event(BRANDING_CHANGED_EVENT));
}
