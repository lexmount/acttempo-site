import reportMetadata from "../../reports/metadata.json";
import type { Language } from "./i18n.ts";
import type { BenchmarkInfo, Catalog, Snapshot } from "./results.ts";

export const DATASETS_URL = "https://github.com/lexmount/livestage#prepare-a-new-live-run";

export const WEBSTONE_REPOSITORY_URL = "https://github.com/lexmount/livestage";
export const FEEDBACK_URL = "https://github.com/lexmount/livestage-site/issues";
export const EVALUATION_URL = WEBSTONE_REPOSITORY_URL + "#prepare-a-new-live-run";
export const EVALUATION_SKILL = "https://github.com/lexmount/livestage/blob/main/.agents/skills/livestage/SKILL.md";

export const SUBMISSION_URL = "https://github.com/lexmount/livestage-site#for-agents";
export const SUBMISSION_SKILL = "https://github.com/lexmount/livestage-site/blob/main/.agents/skills/submit-livestage-result/SKILL.md";

// Relative links keep the reader on the English or Chinese copy of the page.
export function trackHref(id: string) {
  return `?${new URLSearchParams({track: id})}`;
}

export function benchmarkHref(id: string) {
  return `?${new URLSearchParams({ benchmark: id })}`;
}

export function navigationGroups(catalog: Catalog) {
  const groups = catalog.navigationGroups ?? [{ id: "tracks", name: "Tracks", description: "" }];
  return groups.map(group => ({
    ...group,
    upcoming: group.upcoming ?? [],
    tracks: catalog.tracks.filter(track => !catalog.navigationGroups || track.groupId === group.id).map(track => ({
      ...track, benchmarks: catalog.benchmarks.filter(benchmark => benchmark.trackId === track.id),
    })),
  }));
}

export function outputLayers(benchmarks: BenchmarkInfo[]) {
  return [...new Set(benchmarks.flatMap(bench=>bench.outputLayer ? [bench.outputLayer] : []))].sort();
}

export function benchmarkTabs(benchmarks: BenchmarkInfo[]) {
  return benchmarks.filter((bench,index)=>!bench.searchGroup ||
    benchmarks.findIndex(item=>item.searchGroup===bench.searchGroup)===index);
}

export function trackOverview(catalog: Catalog) {
  return navigationGroups(catalog).flatMap(group => group.tracks.filter(track => !track.url).map(track => ({
    ...track, groupName: group.name, views: track.benchmarks,
    benchmarks: benchmarkTabs(track.benchmarks),
  })));
}

type ReportMetadata = {
  version?: string;
  publishedAt: string;
  title: string;
  summary: string;
  benchmarkIds: string[];
  versionReport?: boolean;
  urls?: Partial<Record<Language, string>>;
  originalLanguage?: string;
};
const reports: Record<string, ReportMetadata> = reportMetadata.reports;

// The bilingual article compares every round. Its two editions share one identity in analytics.
export const FEATURED_REPORT_ID = "freefall-vs-skydive";
export const featuredReport = {
  zh: { url:"https://yours.lexmount.cn/artifact-site/s/akkNHIVdQZv_",
    title:"Freefall vs Skydive：多维度的专业评测证明，Skydive 没那么容易复刻",
    summary:"四轮对比，共 1,167 个用例：操作 Mac 应用、完成网页任务、听懂插话、做长任务。看差距有多大，两款产品各有哪些问题。" },
  en: { url:"https://yours.page/s/XEw5CvmHiuOE",
    title:"Freefall vs. Skydive: Tested Across the Board, Skydive Proves Hard to Copy",
    summary:"Four rounds and 1,167 cases: Mac apps, web tasks, interruptions and long tasks. See how big the gap is and where each agent breaks." }
};

// Card headlines ask what the benchmark answers. Scores come from the data beside them.
export const reportQuestions: Record<string, Record<Language, string>> = {
  "miniwob-standalone": { en:"Does speaking work as well as typing?", zh:"开口说和打字，效果一样吗？" },
  "mac-desktop": { en:"How well do they use real Mac apps?", zh:"真实的 Mac 应用，用得怎么样？" },
  "osworld-v21": { en:"Can they finish long, realistic tasks?", zh:"换成真正的长任务，还能做完吗？" },
  "game-bench": { en:"Can they beat a timed game?", zh:"限时小游戏，来得及通关吗？" },
  "cekura-action": { en:"“Wait” or “mm-hmm”: can they tell?", zh:"“等一下”和“嗯”，分得清吗？" },
  "fdb-action": { en:"Do they change course when you cut in?", zh:"中途改口，跟得上吗？" },
  "fdb-acoustic": { en:"Can you interrupt the agent’s speech?", zh:"AI 正在说话，能打断吗？" },
};

export function localizedReport(id: string | undefined, fallback: string, language: Language) {
  if (id && reports[id]?.version) return `/studies/${id}/${language}/index.html`;
  return reportDestination(reports[id ?? ""] ?? {}, fallback, language).href;
}

export function reportDestination(metadata: Pick<ReportMetadata, "urls" | "originalLanguage">, fallback: string, language: Language) {
  const available = metadata.urls?.[language];
  if (available) return { href: available, language };
  const originalLanguage = metadata.originalLanguage;
  if (originalLanguage === "en" || originalLanguage === "zh") return { href: fallback, language: originalLanguage };
  return { href: fallback, language: undefined };
}

export type ReportReference = Pick<Snapshot, "id" | "performance"> & {
  benchmarks: Pick<Snapshot["benchmarks"][number], "reportUrl" | "id">[];
};

export function evaluationReports(catalog: Catalog, snapshots: ReportReference[], current?: BenchmarkInfo, language: Language = "en") {
  const benches = trackOverview(catalog).flatMap(track => track.benchmarks);
  const base = current?.searchGroup
    ? benches.find(bench => bench.trackId === current.trackId && bench.searchGroup === current.searchGroup)
    : current;

  return Object.entries(reports).flatMap(([source, { publishedAt, title, summary, benchmarkIds, versionReport, urls, originalLanguage }]) => {
    if (current && (!base || !benchmarkIds.includes(base.id))) return [];
    const snapshot = snapshots.find(item => item.id === source);
    const benchmarks = benches.filter(bench => benchmarkIds.includes(bench.id));
    const date = publishedAt.slice(0, 10);
    const href = versionReport ? snapshot?.benchmarks[0]?.reportUrl : benchmarks[0]?.reportUrl;
    if (!snapshot || !date || !href || !benchmarks.length) return [];
    const destination = reportDestination({ urls, originalLanguage }, href, language);
    const track = catalog.tracks.find(item => item.id === benchmarks[0].trackId);
    const groupLabel = track && catalog.tracks.some(other=>other.id!==track.id && other.name===track.name)
      ? catalog.navigationGroups?.find(group=>group.id===track.groupId)?.name : undefined;
    const trackLanding = track && benches.find(bench => bench.trackId === track.id);
    return track && trackLanding ? [{ source, groupLabel, title, summary, date, publishedAt, href: localizedReport(source, href, language), yours: destination.href.startsWith("https://yours.lexmount.cn/") ? destination.href : undefined, language: destination.language, benchmarks, track, trackLanding }] : [];
  }).sort((a, b) => b.publishedAt.localeCompare(a.publishedAt));
}
