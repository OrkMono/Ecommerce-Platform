"use client";

import { useState, useEffect } from "react";
import { getLanguagePreference, type LanguageCode } from "@/lib/preferences";
import { getTranslations, type Translations } from "@/lib/i18n";

/**
 * useTranslation()
 * Reactive hook — returns the translation dictionary for the currently selected language.
 * Updates automatically whenever the user changes the language in the Navbar.
 * Hydration-safe: always returns EN translations on first render to match server.
 */
export function useTranslation(): Translations {
  const [lang, setLang] = useState<LanguageCode>("en");
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
    // Read the persisted language on mount (client-side only)
    setLang(getLanguagePreference());

    const handler = () => setLang(getLanguagePreference());
    window.addEventListener("shopwave-preferences-changed", handler);
    return () => window.removeEventListener("shopwave-preferences-changed", handler);
  }, []);

  // Always return EN on initial render to match server
  // Client will update after hydration
  return getTranslations(lang);
}
