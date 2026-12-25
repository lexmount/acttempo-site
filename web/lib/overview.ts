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
const FEATURED_BENCHMARKS = ["macosworld","miniwob","osworld","cekura","full-duplex-bench"];
export const featuredReport = {
  date: "2026-12-24",
  zh: { url:"https://yours.lexmount.cn/artifact-site/s/akkNHIVdQZv_",
    title:"Freefall vs Skydive：多维度的专业评测证明，Skydive 没那么容易复刻",
    summary:"四轮对比，共 1,167 个用例：操作 Mac 应用、完成网页任务、听懂插话、做长任务。看差距有多大，两款产品各有哪些问题。" },
  en: { url:"https://yours.page/s/XEw5CvmHiuOE",
    title:"Freefall vs. Skydive: Tested Across the Board, Skydive Proves Hard to Copy",
    summary:"Four rounds and 1,167 cases: Mac apps, web tasks, interruptions and long tasks. See how big the gap is and where each agent breaks." }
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

const reportTitles: Record<string, Record<Language, string>> = {
  "miniwob-standalone": { en:"Skydive, Freefall and Glide on 130 web tasks, typed and spoken", zh:"130 道网页任务，打字和开口说各测一遍" },
  "mac-desktop": { en:"Skydive and Freefall on 217 real Mac tasks", zh:"217 项真实 Mac 任务，Skydive 对比 Freefall" },
  "osworld-v21": { en:"Skydive and Freefall on 108 long Ubuntu tasks", zh:"108 道 Ubuntu 长任务，Skydive 对比 Freefall" },
  "game-bench": { en:"Skydive, Freefall and Glide on 50 timed browser games", zh:"50 款限时网页游戏，三款产品谁能通关" },
  "cekura-action": { en:"Telling “wait” from “mm-hmm” in 84 voice clips", zh:"84 段插话录音，“等一下”和“嗯”分得清吗" },
  "fdb-action": { en:"Changing course mid-task across 498 voice clips", zh:"498 段插话录音，中途改口跟得上吗" },
  "fdb-acoustic": { en:"Does the agent stop talking when you interrupt?", zh:"AI 说话时被打断，停得下来吗" },
};

/** One sentence of results, written from the published scores so it can never fall behind them. */
export function reportFinding(bench: BenchmarkInfo, language: Language) {
  const zh = language === "zh", rows = bench.overview ?? [];
  const list = (parts: string[]) => zh ? parts.join("，") : parts.length < 2 ? parts.join("") : parts.slice(0,-1).join(", ") + " and " + parts[parts.length-1];
  const silent = rows.find(row => row.detected === 0), spoken = rows.find(row => row.detected && row.count !== null);
  if (silent && spoken) return zh
    ? `${spoken.name} 在 ${spoken.total} 次插话中停下 ${spoken.count} 次。${silent.name} 没有出声，这项不适用。`
    : `${spoken.name} stopped in ${spoken.count} of ${spoken.total} clips. ${silent.name} never spoke, so the test doesn’t apply to it.`;
  if (rows.some(row => row.mean !== undefined)) return zh
    ? `平均得分（满分 100）：${list(rows.map(row => `${row.name} ${(row.mean! * 100).toFixed(1)}`))}。做对一部分也计分。`
    : `Average scores out of 100: ${list(rows.map(row => `${row.name} ${(row.mean! * 100).toFixed(1)}`))}. Partly finished tasks earn partial credit.`;
  const total = rows[0]?.total;
  return zh ? `共 ${total} 个用例，${list(rows.map(row => `${row.name} 通过 ${row.count} 个`))}。`
    : `Out of ${total} cases, ${list(rows.map((row,i) => i ? `${row.name} ${row.count}` : `${row.name} passed ${row.count}`))}.`;
}

/** Cards for the Reports section: the full comparison first, then the newest benchmark reports. */
export function reportCards(catalog: Catalog, studies: ReturnType<typeof evaluationReports>, language: Language) {
  const benches = trackOverview(catalog).flatMap(track => track.benchmarks);
  const tracksOf = (items: BenchmarkInfo[]) => catalog.tracks.filter(track => items.some(bench => bench.trackId === track.id));
  const covered = benches.filter(bench => FEATURED_BENCHMARKS.includes(bench.id));
  const cards = studies.map(study => ({
    id: study.source, href: study.href, date: study.date, benchmarks: study.benchmarks, tracks: tracksOf(study.benchmarks),
    title: reportTitles[study.source]?.[language] ?? study.title, summary: reportFinding(study.benchmarks[0], language),
  }));
  if (!studies.some(study => study.benchmarks.some(bench => FEATURED_BENCHMARKS.includes(bench.id)))) return cards;
  const { url, title, summary } = featuredReport[language];
  return [{ id: FEATURED_REPORT_ID, href: url, date: featuredReport.date, benchmarks: covered, tracks: tracksOf(covered), title, summary }, ...cards];
}
