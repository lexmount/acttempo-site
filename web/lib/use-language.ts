"use client";

import { useEffect, useState } from "react";
import { LANGUAGE_KEY, linkedLanguage, localizedPath, type Language } from "./i18n";

// The page language is fixed when the HTML is built. LanguageRedirect has already opened the other copy when needed.
export function useLanguage(initial: Language) {
  const [language, setLanguage] = useState<Language>(initial);
  function save(next: Language) {
    try { localStorage.setItem(LANGUAGE_KEY, next); } catch { /* Switching still works without storage. */ }
  }
  useEffect(() => {
    // Opening a Chinese page or a link that names a language is a choice. Remember it for the next page.
    if (initial === "zh" || linkedLanguage(window.location.search)) save(initial);
  }, [initial]);
  useEffect(() => {
    document.documentElement.lang = language;
    // Keep the address on the copy being shown, including after Back or Forward, so a reload or a shared link matches.
    function syncAddress() {
      const url = new URL(window.location.href);
      if (linkedLanguage(url.search)) url.searchParams.delete("lang");
      url.pathname = localizedPath(url.pathname, language);
      if (url.href !== window.location.href) window.history.replaceState(window.history.state, "", url);
    }
    syncAddress();
    window.addEventListener("popstate", syncAddress);
    return () => window.removeEventListener("popstate", syncAddress);
  }, [language]);
  function chooseLanguage(next: Language) {
    setLanguage(next);
    save(next);
  }
  return [language, chooseLanguage] as const;
}
