import { execFileSync } from "node:child_process";
import { studies } from "./studies.mjs";
import { tagsForMethod } from "../web/lib/method-tags.mjs";
import { copyFile, readFile, readdir, mkdir, writeFile, lstat, rm } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import path from "node:path";
import { createHash } from "node:crypto";

import { isSemanticVersion, versionParts } from "../web/lib/result-version.mjs";

const root = fileURLToPath(new URL("../", import.meta.url));
const catalogPath = path.join(root, "benchmarks/catalog.json");
const resultRoot = path.join(root, "results");
const outputRoot = path.join(root, "web/public/results");

function uniqueIds(items, label) {
  if (!Array.isArray(items) || !items.length || items.some(item => !item || typeof item !== "object" || Array.isArray(item) || typeof item.id !== "string" || !item.id)) throw new Error(`Invalid ${label}`);
  if (new Set(items.map(item => item.id)).size !== items.length) throw new Error(`Duplicate ${label} id`);
}

function httpsUrl(value) {
  try {
    const url = new URL(value);
    return url.protocol === "https:" && !url.username && !url.password;
  } catch { return false; }
}

export function publicEvidenceUrl(value) {
  if (!httpsUrl(value)) return false;
  const host = new URL(value).hostname.toLowerCase().replace(/\.$/, "");
  // Evidence is linked, never fetched by the validator. Reviewers still verify access.
  return host.includes(".") && !host.includes(":") && !/^\d+\.\d+\.\d+\.\d+$/.test(host) &&
    !/(^|\.)(localhost|local|internal|test|invalid)$/.test(host);
}

function record(value) {
  return value !== null && typeof value === "object" && !Array.isArray(value);
}

function validateTranslations(value) {
  if (value === undefined) return;
  if (!record(value) || Object.entries(value).some(([language, messages]) =>
    !["en", "zh"].includes(language) || !record(messages) || Object.entries(messages).some(([key, text]) => !key || typeof text !== "string" || !text.trim()))) throw new Error("Invalid display translations");
}

// A project URL is evidence for review, never an instruction to merge products.
export function projectKey(value) {
  const url = new URL(value);
  const host = url.hostname.replace(/^www\./, "").replace(/\.$/, "");
  const parts = url.pathname.split("/").filter(Boolean).map(decodeURIComponent);
  if (host === "github.com" && parts.length >= 2)
    return "github:" + parts[0].toLowerCase() + "/" + parts[1].replace(/\.git$/i, "").toLowerCase();
  return host + "/" + parts.join("/");
}

function validateProductIdentities(catalog) {
  const roots = new Map();
  const names = new Map();
  const projects = new Map();
  for (const method of catalog.methods) {
    const id = method.productId;
    if (!method.variantOf) {
      if (roots.has(id)) throw new Error("Shared product identity requires an explicit variantOf: " + id);
      roots.set(id,method.id);
    }
    const display = Object.hasOwn(catalog.productNames,id) ? catalog.productNames[id] : method.name;
    // Ignore a trailing release when checking stable product names. Never infer an alias.
    const key = display.normalize("NFKC").trim().toLowerCase()
      .replace(/\s+(?:v(?:ersion)?\s*\d+|\d+\.\d+)(?:\.\d+)*(?:[-+][\w.-]+)?$/, "");
    if (names.has(key) && names.get(key)!==id) throw new Error("Conflicting product identity or version: "+display);
    names.set(key,id);
    for (const alias of method.providerIds) {
      const url = catalog.providerUrls[alias];
      const project = url === null ? null : projectKey(url);
      if (projects.has(id) && projects.get(id)!==project) throw new Error("Product identity spans different projects: "+id);
      projects.set(id,project);
    }
  }
  for (const method of catalog.methods) {
    if (method.variantOf!==undefined && (typeof method.variantOf!=="string" || !method.variantOf ||
        roots.get(method.productId)!==method.variantOf || method.id===method.variantOf))
      throw new Error("Invalid variantOf for product identity: "+method.id);
  }
}

export function validateCatalog(catalog) {
  if (!record(catalog)) throw new Error("Invalid benchmark catalog");
  validateTranslations(catalog.translations);
  if (catalog.schemaVersion !== 1) throw new Error("Invalid benchmark catalog");
  if (!catalog.providerUrls || typeof catalog.providerUrls !== "object" || Array.isArray(catalog.providerUrls) || !Object.keys(catalog.providerUrls).length || !Object.values(catalog.providerUrls).every(url => url === null || httpsUrl(url))) throw new Error("Missing or invalid provider project URL");
  if (!Array.isArray(catalog.methods) || !catalog.methods.length) throw new Error("Missing global method registry");
  uniqueIds(catalog.methods, "method");
  const methodMembers = [];
  for (const method of catalog.methods) {
    if (![method.id, method.productId, method.name].every(value => typeof value === "string" && value.trim()) ||
      !Array.isArray(method.providerIds) || !method.providerIds.length || method.providerIds.some(id => typeof id !== "string" || !Object.hasOwn(catalog.providerUrls, id))) throw new Error("Invalid global method identity");
    if (Object.hasOwn(catalog.providerUrls, method.id) && !method.providerIds.includes(method.id)) throw new Error("Method ID collides with another participant");
    if (method.tags !== undefined) {
      if (!Array.isArray(method.tags) || method.tags.some(tag => typeof tag !== "string") ||
          new Set(method.tags).size !== method.tags.length) throw new Error("Invalid method tags");
      tagsForMethod("", method.tags);
    }
    methodMembers.push(...method.providerIds);
  }
  if (new Set(methodMembers).size !== methodMembers.length) throw new Error("Ambiguous global method identity");
  if (Object.keys(catalog.providerUrls).some(id => !methodMembers.includes(id))) throw new Error("Missing global method identity");
  if (!record(catalog.productNames) || Object.entries(catalog.productNames).some(([id,name]) =>
    !catalog.methods.some(method=>method.productId===id) || typeof name!=="string" || !name.trim())) throw new Error("Invalid product display name");
  validateProductIdentities(catalog);
  if (catalog.pricingSources !== undefined && (!record(catalog.pricingSources) || Object.entries(catalog.pricingSources).some(([id, sources]) =>
    !Object.hasOwn(catalog.providerUrls, id) || !Array.isArray(sources) || sources.length === 0 || sources.some(source =>
      !record(source) || typeof source.label !== "string" || !source.label.trim() || !publicEvidenceUrl(source.url))))) throw new Error("Invalid official pricing sources");
  uniqueIds(catalog.tracks, "track");
  uniqueIds(catalog.benchmarks, "benchmark");
  if (catalog.navigationGroups !== undefined) {
    uniqueIds(catalog.navigationGroups, "navigation group");
    const upcoming = [];
    for (const group of catalog.navigationGroups) {
      if (![group.name, group.description].every(value => typeof value === "string" && value.trim())) throw new Error("Missing navigation group information");
      if (group.upcoming !== undefined && !Array.isArray(group.upcoming)) throw new Error("Invalid upcoming tracks");
      for (const item of group.upcoming ?? []) {
        if (!record(item) || ![item.name, item.description].every(value => typeof value === "string" && value.trim()) || catalog.tracks.some(track => track.id === item.id)) throw new Error("An upcoming track must be separate from published tracks");
        upcoming.push(item);
      }
    }
    if (upcoming.length) uniqueIds(upcoming, "upcoming track");
    if (catalog.tracks.some(track => !catalog.navigationGroups.some(group => group.id === track.groupId))) throw new Error("Unknown track navigation group");
  }

  for (const track of catalog.tracks) {
    if (track.url !== undefined && !httpsUrl(track.url)) throw new Error("Invalid external track URL");
    const hasBenchmarks = catalog.benchmarks.some(benchmark => benchmark.trackId === track.id);
    if (track.url ? hasBenchmarks : !hasBenchmarks) throw new Error("A track must have either local benchmarks or an external URL");
    if (track.overview !== undefined) {
      if (track.url || !record(track.overview)) throw new Error("Invalid track overview");
      if (Object.keys(track.overview).length) throw new Error("Overview identities belong in the global method registry");
    }
  }
  for (const benchmark of catalog.benchmarks) {
    if (!catalog.tracks.some(track => track.id === benchmark.trackId)) throw new Error("Unknown benchmark track");
    if (![benchmark.name, benchmark.datasetName, benchmark.description, benchmark.providerLabel].every(value => typeof value === "string" && value)) throw new Error("Missing benchmark information");
    const preview = /^\/studies\/[a-z][a-z0-9-]*\/en\/index\.html$/.test(benchmark.reportUrl);
    if (!httpsUrl(benchmark.datasetUrl) || (!preview && !httpsUrl(benchmark.reportUrl))) throw new Error("Missing or invalid benchmark resource URL");
    if (benchmark.datasetUrl === benchmark.reportUrl) throw new Error("Dataset and report must have separate URLs");
    if (new URL(benchmark.datasetUrl).pathname.split("/").filter(Boolean).at(-1) !== benchmark.datasetName) throw new Error("Dataset name must match its URL");
    if (benchmark.releaseTransitions !== undefined) {
      if (!Array.isArray(benchmark.releaseTransitions) || new Set(benchmark.releaseTransitions.map(item => item?.version)).size !== benchmark.releaseTransitions.length) throw new Error("Invalid approved release transitions");
      for (const transition of benchmark.releaseTransitions) {
        if (!record(transition) || !isSemanticVersion(transition.previous) || !isSemanticVersion(transition.version)
          || transition.kind !== "protocol" || !/^v[1-9]\d*\.0\.0$/.test(transition.version)
          || versionParts(transition.version)[0] <= versionParts(transition.previous)[0]
          || typeof transition.reason !== "string" || !transition.reason.trim() || /\p{Script=Han}/u.test(transition.reason)) throw new Error("Invalid approved release transition");
      }
    }
    if (benchmark.example !== undefined) {
      const example = benchmark.example;
      if (!record(example) || ![example.taskId, example.input, example.outputLabel, example.output, example.check].every(value => typeof value === "string" && value.trim())
        || !publicEvidenceUrl(example.sourceUrl) || (example.referenceUrl !== undefined && !publicEvidenceUrl(example.referenceUrl))
        || !Array.isArray(example.steps) || example.steps.length < 2 || example.steps.some(step => typeof step !== "string" || !step.trim())) throw new Error("Invalid benchmark example");
      if (example.recording !== undefined && (!record(example.recording)
        || typeof example.recording.provider !== "string" || !example.recording.provider.trim()
        || !publicEvidenceUrl(example.recording.reportUrl)
        || typeof example.recording.file !== "string" || !/^[a-zA-Z0-9_-]+\/[a-zA-Z0-9_.-]+\.json$/.test(example.recording.file)
        || !/^[a-f0-9]{64}$/.test(example.recording.sha256))) throw new Error("Invalid recorded example provenance");
    }
    uniqueIds(benchmark.definitions, "definition");
    for (const definition of benchmark.definitions) {
      if (definition.comparisonMode !== undefined && (definition.comparisonMode !== "reported" || definition.rankable === false)) throw new Error("Invalid reported-value comparison");
      if (definition.rankable !== undefined && typeof definition.rankable !== "boolean") throw new Error("Invalid ranking presentation");
      uniqueIds(definition.metrics, "metric");
      if (!definition.metrics.some(metric => metric.id === definition.primaryMetric)) throw new Error("Unknown primary metric");
      if (!Array.isArray(definition.keyMetricIds) || definition.keyMetricIds[0] !== definition.primaryMetric
        || new Set(definition.keyMetricIds).size !== definition.keyMetricIds.length
        || definition.keyMetricIds.some(id => !definition.metrics.some(metric => metric.id === id))) throw new Error("Invalid key metric presentation");
      const means = definition.metrics.filter(metric => ["ms", "seconds"].includes(metric.unit)
        && /\b(mean|avg|average)\b/i.test(metric.label));
      const costs = definition.metrics.filter(metric => metric.unit === "usd");
      for (const group of [means, costs]) {
        if (group.length && !group.some(metric => definition.keyMetricIds.includes(metric.id))) {
          throw new Error(`Key metrics must include a representative mean time and cost when defined for ${benchmark.id}`);
        }
      }
      if (definition.leadingMetricIds && (new Set(definition.leadingMetricIds).size !== definition.leadingMetricIds.length || definition.leadingMetricIds.some(id => !definition.metrics.some(metric => metric.id === id)))) throw new Error("Unknown or duplicate leading metric");
      if (definition.categories) uniqueIds(definition.categories, "category");
      for (const metric of definition.metrics) {
        if (!["percent", "score", "seconds", "usd", "ratio", "ms", "mib", "points", "count", "characters"].includes(metric.unit)) throw new Error("Invalid metric unit");
        if (metric.measuredCost !== undefined && (metric.measuredCost !== true || metric.unit !== "usd" ||
            metric.direction !== "asc" || metric.comparisonMode === "reported" || metric.highlightBest === false))
          throw new Error("Invalid measured cost metric");
        if (!["asc", "desc"].includes(metric.direction)) throw new Error("Invalid metric direction");
        if (metric.highlightBest !== undefined && typeof metric.highlightBest !== "boolean") throw new Error("Invalid metric highlight rule");
        if (metric.comparisonMode !== undefined && (metric.comparisonMode !== "reported" || metric.highlightBest === false)) throw new Error("Invalid reported metric comparison");
        if (metric.chartRange !== undefined && (!Array.isArray(metric.chartRange) || metric.chartRange.length !== 2 || metric.chartRange[0] !== 0 || !Number.isFinite(metric.chartRange[1]) || metric.chartRange[1] <= 0)) throw new Error("Invalid metric chart range");
        if (metric.signed !== undefined && typeof metric.signed !== "boolean") throw new Error("Invalid metric sign");
        if (metric.decimals !== undefined && (!Number.isInteger(metric.decimals) || metric.decimals < 0 || metric.decimals > 6)) throw new Error("Invalid metric display precision");
        if ("sampleCount" in metric || "scope" in metric) throw new Error("Metric samples belong in the result file");
      }
    }
  }
}

export async function releaseFingerprint(files, sourceRoot = root) {
  const hash = createHash("sha256");
  async function add(relative) {
    hash.update(relative).update("\0").update(await readFile(path.join(sourceRoot, relative))).update("\0");
  }
  async function visit(relative) {
    for (const name of (await readdir(path.join(sourceRoot, relative))).sort()) {
      if (name === "release.generated.ts" || /\.test\./.test(name)) continue;
      if (relative === "web/public" && ["benchmarks", "results", "release.json"].includes(name)) continue;
      const child = path.join(relative, name);
      if ((await lstat(path.join(sourceRoot, child))).isDirectory()) await visit(child);
      else await add(child);
    }
  }
  for (const folder of ["web/app", "web/components", "web/lib", "web/public"]) await visit(folder);
  for (const file of ["benchmarks/catalog.json", "benchmarks/dataset-profiles.json", "reports/metadata.json", "web/next.config.ts", "web/package.json", "package-lock.json"]) await add(file);
  await add("scripts/prepare-data.mjs");
  hash.update(JSON.stringify(files));
  return hash.digest("hex");
}


import assert from "node:assert/strict";

export async function loadStudies(directory, catalog, metadata) {
  const outputs = [];
  for (const {id} of catalog.benchmarks) {
    assert(studies.some(item=>item.id===id), `No study importer for ${id}`);
  }
  const selected = studies.filter(s => metadata.reports[s.source] || catalog.benchmarks.some(b => b.id === s.id));
  const python = process.env.LIVESTAGE_PYTHON ?? path.resolve(root, "../livestage/.venv/controller/bin/python");
  const snapshots = JSON.parse(execFileSync(python, ["-I", "-m", "livestage.cli", "snapshot",
    ...selected.map(s => path.resolve(directory, s.file))], {encoding:"utf8"}));
  assert.equal(snapshots.length, selected.length);
  for (const [index, config] of selected.entries()) {
    const {id,source,file} = config;
    const study = metadata.reports[source];
    const info = catalog.benchmarks.find(item => item.id === id);
    if (!study && !info) continue;
    if (!study) throw new Error(`Missing report metadata for ${source}`);
    if (!info) throw new Error(`Missing benchmark ${id}`);
    const { version } = study;
    assert(isSemanticVersion(version), `Invalid version for ${source}`);
    const raw = await readFile(path.join(directory, file));
    assert.deepEqual(study.benchmarkIds, [id]);
    assert.equal(info.reportUrl, study.urls.en);
    const {samples, sha256, benchmark, points, performance, observation} = snapshots[index];
    assert.equal(createHash("sha256").update(raw).digest("hex"), study.evidenceSha256);
    assert.equal(sha256, study.evidenceSha256, "Renderer read different evidence");
    assert.equal(benchmark, id);
    if (id === "game-bench") assert(points && !performance);
    else assert(performance);
    if (performance?.freefall.times.silence) assert.equal(info.definitions[0].rankable, false);
    assert.equal(samples.length,config.count);
    const [definition] = info.definitions;
    const metrics = definition.metrics.map(metric => metric.id);
    assert.deepEqual(new Set(metrics), new Set(config.partialCredit ? ["overall","full-credit"] : ["overall", ...samples.map(s => s.group), ...(points ? ["points"] : [])]));
    // A product joins a benchmark once its evidence has a graded sample for every task.
    const measured = catalog.methods.filter(({id}) => samples.some(row => id in row));
    assert.deepEqual(new Set(measured.map(({id}) => id)), new Set(Object.keys(performance ?? points)));
    const pending = info.pending ?? [];
    assert(Array.isArray(pending) && pending.every(item => catalog.methods.some(({id}) => id === item)
      && !measured.some(({id}) => id === item)), "A pending product must be known and have no results");
    const providers = measured.map(({ id, name }) => {
      const scores = {}, counts = {};
      if (config.partialCredit) {
        const values = samples.map(row => row[id]);
        assert(values.every(v => Number.isFinite(v) && v >= 0 && v <= 1));
        const count = values.filter(v => v === 1).length;
        scores.overall = values.reduce((sum,v) => sum + v, 0) * 100 / values.length;
        scores["full-credit"] = count * 100 / values.length;
        counts["full-credit"] = {count, total:values.length};
        return {id, name, mode:"Agent", description:name, scores, counts, passed:count};
      }
      for (const { id: metric } of definition.metrics) {
        if (metric === "points") {
          assert(Number.isFinite(points[id]) && points[id] >= 0 && points[id] <= 100);
          scores[metric] = points[id];
          continue;
        }
        const group = samples.filter(r => metric === "overall" || r.group === metric);
        assert(group.length && group.every(r => typeof r[id] === "boolean"));
        const count = group.filter(r => r[id]).length;
        counts[metric] = { count, total: group.length };
        scores[metric] = count * 100 / group.length;
      }
      if (performance?.[id].times.silence) {
        assert.equal(performance[id].clips, counts.overall.total);
        performance[id].detected = counts.overall.count;
      }
      return { id, name, mode: "Agent", description: name, scores, counts, passed: definition.rankable === false ? null : counts.overall.count };
    });
    outputs.push({ file: id + "/" + id + "-" + version + "-report.json", report: {
      id: source, version, performance, observation, datasetDifference: info.description,
      source: { url: study.urls.en, title: study.title, sha256: study.evidenceSha256,
        importedAt: study.publishedAt, method: study.summary, scope: info.description, dateNote: "Published" },
      benchmarks: [{ id, definitionId: definition.id, taskCount: samples.length, providers,
        notes: [info.description], reportUrl: study.urls.en }],
      evidence: [{ id, section: info.name, text: study.summary }],
    }});
  }
  return outputs;
}

export async function prepareData({ write = true } = {}) {
  const catalogBytes = await readFile(catalogPath);
  const catalog = JSON.parse(catalogBytes);
  validateCatalog(catalog);
  const metadata = JSON.parse(await readFile(path.join(root, "reports/metadata.json"), "utf8"));
  const files = await loadStudies(resultRoot, catalog, metadata);
  const python = process.env.LIVESTAGE_PYTHON ?? path.resolve(root, "../livestage/.venv/controller/bin/python");
  const sources = studies.filter(s=>files.some(f=>f.report.id===s.source)).map(s=>path.join(resultRoot,s.file));
  if (write) await rm(outputRoot, {recursive:true, force:true});
  // Use the same evidence-bound clips and copy as the standalone reports.
  const clipRoot = path.join(outputRoot, "examples");
  const publicClipPath = path.relative(path.join(root, "web/public"), clipRoot).split(path.sep).join("/");
  const samples = JSON.parse(execFileSync(python, ["-I","-m","livestage.showcase",
    clipRoot,...files.map(({report})=>report.source.sha256),
    ...(write ? [] : ["--check"])],{encoding:"utf8"}));
  // These clips are separate from the scored rows. Bind each one only to this
  // edition of its study and leave the renderer and scored rows unchanged.
  const clips = [{
    study:"95556ed0c60202915095c173b4f556065e84e7bf8576e4f9e35e4e9a34ca68a0",
    source:"osworld-044.mp4", sha256:"1c36e402fab12b226b9ece264fa4784ff6d440ee813705438ecf0384630ad8a7",
    task:"OSWorld 2.1 · 044",
    en:["Can both agents export a video in Shotcut?",
        "Watch the same 38 seconds of both runs, starting 24 seconds after handoff.",
        "Skydive reaches the export settings while Freefall is still looking for the project. File names and settings are masked."],
    zh:["两款智能体都能用 Shotcut 导出视频吗？",
        "从接手任务的第 24 秒开始，并排看两款智能体在接下来 38 秒里的操作。",
        "Skydive 已经进入导出设置，Freefall 还在找项目文件。文件名和参数已遮挡。"]
  }, {
    study:"075eacea652b77806d89a0c884672a7437e7dd2dbb16073d88101f3e2e5ba7b2",
    source:"game-bench-slalom.mp4", sha256:"67aded77dfb0ecd40547d90a13f2b49c577b7ef425e766ce97b48d37037d6986",
    task:"Game Bench · Slalom",
    en:["Can both agents ski through all 12 gates?",
        "Both agents get the same course. Watch the first 26 seconds at real speed.",
        "Skydive clears all 12 gates in 24.4 seconds. Freefall keeps missing the first gate and has cleared none."],
    zh:["两款智能体都能滑过全部 12 道旗门吗？",
        "赛道完全相同，按真实速度并排看开局后的 26 秒。",
        "Skydive 用 24.4 秒穿过全部 12 道旗门，Freefall 一直错过第一道，一道都没过。"],
    note:{
      en:"Silent recordings, excluded from the leaderboard. Skydive is on the left in a replay made after its scored run. Freefall is on the right in a separate run with gpt-6-luna.",
      zh:"无声录屏，不计入榜单。左侧为 Skydive，是正式测试后的重玩；右侧为 Freefall，来自另一场使用 gpt-6-luna 的测试。"}
  }];
  for (const {study, source, sha256, ...clip} of clips) {
    if (!Object.hasOwn(samples, study) || samples[study]) continue;
    const raw = await readFile(path.join(root, "benchmarks/examples", source));
    const digest = createHash("sha256").update(raw).digest("hex");
    if (digest !== sha256) throw new Error(`Example video ${source} failed its integrity check`);
    const file = digest + ".mp4";
    if (write) {
      await mkdir(clipRoot, {recursive:true});
      await writeFile(path.join(clipRoot, file), raw);
    }
    samples[study] = {file, bytes:raw.length, kind:"paired", silent:true, ...clip};
  }
  for (const {report} of files) {
    const sample=samples[report.source.sha256];

    const [bench]=report.benchmarks;
    const info=catalog.benchmarks.find(item=>item.id===bench.id);
    if (sample) info.sample = { ...sample, url: `/${publicClipPath}/${sample.file}` };
    info.evidenceSha256 = report.source.sha256;
    info.observation = report.observation;
    info.overview=bench.providers.map(({id,name,counts,scores})=>{
      if (counts["full-credit"]) return {id,name,mean:scores.overall/100,...counts["full-credit"]};
      if (!report.performance?.[id].times.silence) return {id,name,...counts.overall};
      const data=report.performance[id];
      return {id,name,count:data.overlap && data.within1s !== null ? data.times.silence.n : null,total:data.clips,detected:counts.overall.count};
    });
  }
  const release = await releaseFingerprint([files,catalog.benchmarks.map(b=>b.sample)]);
  if (write) {
    const builtAt = new Date().toISOString();
    await mkdir(path.join(root, "web/public"), { recursive: true });
    await writeFile(path.join(root, "web/public/release.json"), JSON.stringify({ release, builtAt }) + "\n");
    await writeFile(path.join(root, "web/lib/release.generated.ts"), `// Generated by prepare:data.\nexport const RELEASE = "${release}";\nexport const BUILT_AT = "${builtAt}";\n`);
    await mkdir(outputRoot, { recursive: true });
    await mkdir(path.join(root, "web/public/benchmarks"), { recursive: true });
    await writeFile(path.join(root, "web/public/benchmarks/catalog.json"), JSON.stringify(catalog) + "\n");
    await writeFile(path.join(outputRoot, "reports.json"), JSON.stringify(files) + "\n");
    await writeFile(path.join(outputRoot, "dashboard.json"), JSON.stringify({release,catalog,files}));
    // Keep the previous version reachable without ranking its rows twice.
    const previous = "osworld-v1.0.0-report.json";
    await mkdir(path.join(outputRoot, "osworld"), {recursive:true});
    await copyFile(path.join(resultRoot, "history/osworld", previous), path.join(outputRoot, "osworld", previous));
    await copyFile(path.join(resultRoot, "history/osworld/paired.json"), path.join(outputRoot, "osworld/osworld-v1.0.0-paired.json"));
    for (const file of files) {
      const target = path.join(outputRoot, file.file);
      await mkdir(path.dirname(target), { recursive: true });
      await writeFile(target, JSON.stringify(file.report) + "\n");
    }
  }
  return { files: files.length, benchmarks: new Set(files.flatMap(item => item.report.benchmarks.map(benchmark => benchmark.id))).size };
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const summary = await prepareData();
  console.log(`Prepared ${summary.files} result versions with ${summary.benchmarks} benchmark views.`);
}
