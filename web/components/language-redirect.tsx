import { LANGUAGE_KEY, type Language } from "../lib/i18n";

// Runs before the page content is parsed, so readers never see the other language first.
// A link that names a language wins over the saved choice. /zh ignores a saved English choice.
export default function LanguageRedirect({ language }: { language: Language }) {
  const target = language === "en"
    ? `linked === "zh" || (linked !== "en" && saved === "zh") ? ("/zh" + location.pathname).replace(/\\/$/, "") : ""`
    : `linked === "en" ? location.pathname.slice(3) || "/" : ""`;
  return <script dangerouslySetInnerHTML={{ __html: `{
    const linked = new URLSearchParams(location.search).get("lang");
    let saved = null;
    try { saved = localStorage.getItem("${LANGUAGE_KEY}"); } catch {}
    const target = ${target};
    if (target) {
      document.documentElement.style.visibility = "hidden";
      location.replace(target + location.search + location.hash);
    }
  }` }} />;
}
