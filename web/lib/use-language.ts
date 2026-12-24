"use client";

import { useEffect, useState } from "react";
import { initialLanguage, LANGUAGE_KEY, linkedLanguage, type Language } from "./i18n";

export function useLanguage() {
  const [language, setLanguage] = useState<Language>("en");
  useEffect(() => {
    const linked = linkedLanguage(window.location.search);
    if (linked) {
      // Remember the choice for the next page, then drop it from the address so a later switch cannot contradict the URL.
      chooseLanguage(linked);
      const url = new URL(window.location.href);
      url.searchParams.delete("lang");
      window.history.replaceState(window.history.state, "", url);
      return;
    }
    try { setLanguage(initialLanguage(localStorage.getItem(LANGUAGE_KEY))); } catch { /* English is the default. */ }
  }, []);
  useEffect(() => { document.documentElement.lang = language; }, [language]);
  function chooseLanguage(next: Language) {
    setLanguage(next);
    try { localStorage.setItem(LANGUAGE_KEY, next); } catch { /* Switching still works without storage. */ }
  }
  return [language, chooseLanguage] as const;
}
