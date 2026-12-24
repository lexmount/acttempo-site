import { readFileSync } from "node:fs";
import { RELEASE } from "../lib/release.generated";
import type { Language } from "../lib/i18n";
import type { Catalog, ReportFile } from "../lib/results";
import reportMetadata from "../../reports/metadata.json";
import Dashboard from "./dashboard";
import LanguageRedirect from "./language-redirect";

// Export a navigable home page with aggregate counts only, without past editions or trial rows in HTML.
export default function HomePage({ language }: { language: Language }) {
  const source: Catalog = JSON.parse(readFileSync("public/benchmarks/catalog.json", "utf8"));
  const files: ReportFile[] = JSON.parse(readFileSync("public/results/reports.json", "utf8"));
  const catalog: Catalog = {
    schemaVersion: source.schemaVersion, tracks: source.tracks, navigationGroups: source.navigationGroups,
    translations: source.translations, methods: [], productNames: {}, providerUrls: {},
    benchmarks: source.benchmarks.map(bench => ({...bench, definitions: []})),
  };
  const reports = files.filter(({report})=>Object.hasOwn(reportMetadata.reports,report.id)).map(({report}) => ({
    id: report.id, performance: report.performance, benchmarks: report.benchmarks.map(({id,reportUrl}) => ({id,reportUrl})),
  }));
  return <>
    <LanguageRedirect language={language} />
    <script dangerouslySetInnerHTML={{__html: `{
      const params = new URLSearchParams(location.search);
      if (params.get("track") || params.get("benchmark")) {
        document.documentElement.dataset.results = "";
        const link = document.createElement("link");
        link.rel = "preload";
        link.as = "fetch";
        link.crossOrigin = "anonymous";
        link.href = "/results/dashboard.json?release=${RELEASE}";
        document.head.append(link);
      }
    }`}} />
    <Dashboard home={{catalog,reports}} initialLanguage={language} />
  </>;
}
