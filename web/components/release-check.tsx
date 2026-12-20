"use client";

import { useEffect, useState } from "react";
import { RELEASE } from "../lib/release.generated";
import { clearLegacyCache, shouldReloadRelease } from "../lib/release";

// An HTTP cache policy cannot replace JavaScript in an already-open page.
export default function ReleaseCheck({language}: {language:string}) {
  const [refresh,setRefresh] = useState(false);
  useEffect(() => {
    let active = true, pending = false, cacheResetAttempted = false;
    let request: AbortController | null = null;
    const key = "ostone-release-reload";
    async function check() {
      if (!active || pending || document.visibilityState !== "visible") return;
      pending = true;
      const controller = new AbortController();
      request = controller;
      const timeout = window.setTimeout(() => controller.abort(), 15_000);
      try {
        if (!cacheResetAttempted) {
          cacheResetAttempted = await clearLegacyCache(() => window.localStorage, () => fetch("/cache-reset", { cache: "no-store", signal: controller.signal }));
        }
        const response = await fetch(`/release.json?check=${Date.now()}`, { cache: "no-store", signal: controller.signal });
        if (!response.ok) return;
        const { release } = await response.json();
        if (active && release === RELEASE) setRefresh(false);
        let previous: string | null = null;
        try { if (release === RELEASE) sessionStorage.removeItem(key);
          else previous = sessionStorage.getItem(key); } catch { /* Storage may be disabled. */ }
        if (active && shouldReloadRelease(RELEASE, release, previous)) {
          try { sessionStorage.setItem(key, `${release}:${Date.now()}`); } catch { setRefresh(true); return; }
          window.location.reload();
        }
      } catch { /* An unavailable version check must not interrupt reading results. */ }
      finally { clearTimeout(timeout); pending = false; request = null; }
    }
    const restored = (event: PageTransitionEvent) => { if (event.persisted) void check(); };
    window.addEventListener("pageshow", restored);
    window.addEventListener("focus", check);
    document.addEventListener("visibilitychange", check);
    const timer = window.setInterval(check, 60_000);
    void check();
    return () => {
      active = false;
      request?.abort();
      clearInterval(timer);
      window.removeEventListener("pageshow", restored);
      window.removeEventListener("focus", check);
      document.removeEventListener("visibilitychange", check);
    };
  }, []);
  return refresh && <button type="button" style={{position:"fixed",bottom:16,right:16,zIndex:50,background:"white",padding:12,border:"1px solid currentColor"}} onClick={()=>window.location.reload()}>
    {language==="zh" ? "刷新查看最新结果" : "Refresh to see updated results"}
  </button>;
}
