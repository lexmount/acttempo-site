import { createHash } from "node:crypto";
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, existsSync, cpSync } from "node:fs";
import {
  validate,
  render,
  homepage,
  pilotResults,
  bindReports,
  actionSection,
  navigationSection,
  projectStudy,
} from "./build.mjs";
const study = () => ({
  ...JSON.parse(readFileSync("results/study.json", "utf8")),
  confirmations: JSON.parse(readFileSync("results/confirmations.json", "utf8")),
  skydiveSpoken: JSON.parse(readFileSync("results/spoken.json", "utf8")),
  skydiveVoice: JSON.parse(readFileSync("results/voice.json", "utf8")),
});
test("a missing or duplicated trial cannot count as a complete run", () => {
  const s = study();
  validate(s);
  s.wob[1] = s.wob[0];
  assert.throws(() => validate(s));
});
test("changing credit without the expected page state is rejected", () => {
  const s = study();
  s.trials[0].passed = !s.trials[0].passed;
  assert.throws(() => validate(s));
});
test("a modified summary cannot contradict its trials", () => {
  const s = study();
  s.omni[0].desktop += 0.1;
  assert.throws(() => validate(s));
});
test("private transcript content stays out of the public study", () => {
  const s = study();
  s.speech[0].reference = "private";
  assert.throws(() => validate(s));
});
test("embedded data cannot break out of a script or interpolate replacement tokens", () => {
  const text = "</script><img src=x onerror=alert(1)>$&";
  const out = render({ text }, "__STUDY__\n__SCRIPT__", 'const x="$&"');
  assert(!out.includes("<img"));
  assert.equal(JSON.parse(out.split("\n")[0]).text, text);
  assert(out.endsWith('const x="$&"'));
});
test("a click cannot claim the reward for a different cell", () => {
  const s = study();
  const a = s.runs.find((x) => x.clicks.length).clicks[0];
  a.target = (a.target + 1) % 256;
  assert.throws(() => validate(s));
});
test("safety controls must keep the click fixed", () => {
  const s = study();
  s.gatepairs[1].cmd = "click 20 20";
  assert.throws(() => validate(s));
});
test("a packet outside a pause cannot count as a takeover", () => {
  const s = study();
  const r = s.realtime.find(
    (x) => x.group === "synthetic_pause_handling" && !x.startsInside,
  );
  r.startsInside = true;
  assert.throws(() => validate(s));
});
test("a duplicated reading cannot replace another reader or condition", () => {
  const s = study();
  const r = s.longSpeech.find((x) => x.conditions.length === 2);
  r.conditions[1] = r.conditions[0];
  assert.throws(() => validate(s));
});
test("a missing pause annotation breaks the published denominator", () => {
  const s = study();
  s.calls.find((x) => x.family === "pauses").cues.negative.pop();
  assert.throws(() => validate(s));
});
test("long-form transcripts stay in the offline edition", () => {
  const s = study();
  s.longSpeech[0].text = "private";
  assert.throws(() => validate(s));
});
test("recordings from a different executor must not enter the cohort", () => {
  const s = study();
  s.calls[0].revision = "legacy";
  assert.throws(() => validate(s));
});

test("an agent cannot claim a native success without app verification", () => {
  const s = study();
  Object.assign(s.nativeTrials[0], { ok: true, verified: null });
  assert.throws(() => validate(s));
});
test("repeating a recording cannot fill a missing native condition", () => {
  const s = study();
  s.nativeTrials[3] = s.nativeTrials[0];
  assert.throws(() => validate(s));
});

test("a click on a different search result cannot earn exact-match credit", () => {
  const s = study();
  s.nativeTrials.find((r) => r.ok).clicked = ["JEV result 2"];
  assert.throws(() => validate(s));
});

import { execFileSync } from "node:child_process";
import {
  mkdirSync,
  mkdtempSync,
  rmSync,
  writeFileSync,
  symlinkSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { resolve } from "node:path";

test("template tokens in data and code survive rendering literally", () => {
  const s = { text: "__SCRIPT__ __STUDY__" };
  const code = 'const token = "__STUDY__"';
  assert.equal(
    render(s, "__STUDY__\n__SCRIPT__", code),
    JSON.stringify(s) + "\n" + code,
  );
});

function buildFixture(t, copyResults = false) {
  const cwd = mkdtempSync(resolve(tmpdir(), "ostone-"));
  t.after(() => rmSync(cwd, { recursive: true, force: true }));
  for (const name of [
    "reports",
    "results",
    "index.html",
    "report.js",
    "home.html",
  ])
    if (copyResults && name === "results")
      cpSync(resolve(name), resolve(cwd, name), { recursive: true });
    else symlinkSync(resolve(name), resolve(cwd, name));
  mkdirSync(resolve(cwd, "out"));
  return {
    cwd,
    build: (...args) =>
      execFileSync(process.execPath, [resolve("scripts/build.mjs"), ...args], {
        cwd,
        stdio: "pipe",
      }),
  };
}
test("public build refuses stale private files without deleting them", (t) => {
  const { cwd, build } = buildFixture(t);
  const file = resolve(cwd, "out/offline.html");
  writeFileSync(file, "private");
  assert.throws(() => build(), /Unexpected public file/);
  assert.equal(readFileSync(file, "utf8"), "private");
});
test("offline exports cannot target the public directory through aliases", (t) => {
  const { cwd, build } = buildFixture(t);
  writeFileSync(
    resolve(cwd, "private.json"),
    JSON.stringify({ ...study(), local: true }),
  );
  symlinkSync(resolve(cwd, "out"), resolve(cwd, "alias"));
  for (const dest of ["out/report.html", "alias/report.html"]) {
    assert.throws(() => build("private.json", dest), /Private export/);
    assert.equal(existsSync(resolve(cwd, "out/report.html")), false);
  }
});

test("background speech cannot receive credit after a click", () => {
  const s = study();
  const control = s.trials.find((r) => r.case === "chat");
  control.clicks.push("Send");
  control.passed = true;
  assert.throws(() => validate(s));
});
for (const [group, key] of [
  ["language", "text"],
  ["audio", "transcript"],
  ["longSpeech", "reference"],
  ["speech", "text"],
]) {
  test("public reports reject private " + group + " fields", () => {
    const s = study();
    s[group][0][key] = "private";
    assert.throws(() => validate(s));
  });
}

test("displayed interruption windows must match the source annotation", () => {
  const s = study();
  const r = s.realtime.find((x) => x.group === "synthetic_user_interruption");
  r.window = r.window.map((t) => t + 1);
  assert.throws(() => validate(s));
});

test("authorized offline export retains private evidence outside the site", (t) => {
  const { cwd, build } = buildFixture(t);
  const local = study();
  local.local = true;
  local.language[0].text = "offline transcript marker";
  writeFileSync(resolve(cwd, "private.json"), JSON.stringify(local));
  build();
  const site = resolve(cwd, "out/index.html");
  const before = readFileSync(site, "utf8");
  assert(!before.includes("offline transcript marker"));
  build("private.json", "offline.html");
  assert(
    readFileSync(resolve(cwd, "offline.html"), "utf8").includes(
      "offline transcript marker",
    ),
  );
  assert.equal(readFileSync(site, "utf8"), before);
});
test("unrelated commands cannot replace a paired task", () => {
  const s = study();
  s.trials.find((r) => r.mode === "typed").id = "unrelated-0";
  assert.throws(() => validate(s));
});
for (const group of ["stream", "replication"]) {
  test(group + " cannot replace background speech with an instruction", () => {
    const s = study();
    s[group].find((r) => r.case === "chat").case = "blue";
    assert.throws(() => validate(s));
  });
}
test("a live background control cannot redefine a click as success", () => {
  const s = study();
  const r = s.stream.find((x) => x.case === "chat");
  for (const rows of [s.trials, s.stream, s.replication]) {
    const x = rows.find((row) => row.id === r.id);
    if (x.target) x.target.clicks = ["Send"];
    x.clicks = ["Send"];
    x.passed = true;
  }
  assert.throws(() => validate(s));
});

test("Skydive task evidence must pair with a real Freefall input", () => {
  const s = study();
  s.skydiveWob[0].query = "A different task";
  assert.throws(() => validate(s));
});
test("partial and timed rewards cannot exceed the raw score for a successful attempt", () => {
  const s = study();
  const row = s.skydiveWob.find((x) => x.raw === 1);
  row.raw = 0;
  assert.throws(() => validate(s));
});
test("a repeated short command cannot replace a missing observation", () => {
  const s = study();
  s.skydiveNotes[0] = s.skydiveNotes[1];
  assert.throws(() => validate(s));
});
test("voice comparisons require matched clips, a clean page and a full observation window", () => {
  for (const change of [
    (x) => (x.id = "other"),
    (x) => (x.observations[0].note = "prior"),
    (x) => (x.observations.at(-1).ms = 7900),
    (x) => (x.observations[1].ms = -99999),
    (x) => (x.sha256 = "missing"),
  ]) {
    const s = study();
    change(s.skydiveVoice[0]);
    assert.throws(() => validate(s));
  }
});

test("spoken runs require all tasks, matching source audio and events before grading", () => {
  for (const change of [
    (a) => a.pop(),
    (a) => (a[0].sha256 = a[1].sha256),
    (a) => a[0].actions.push([a[0].ms + 1, 0, 0]),
    (a) => (a[0].query = a[1].query),
  ]) {
    const s = study();
    change(s.skydiveSpoken);
    assert.throws(() => validate(s));
  }
});

test("confirmation controls must match the original stop and cannot fabricate terminal rewards", () => {
  for (const change of [
    (a) => a.pop(),
    (a) => (a[0].verb = "other"),
    (a) => (a[0].prompts = 0),
    (a) => (a.find((x) => x.raw === null).raw = 1),
    (a) => (a[0].unanswered = "graded"),
  ]) {
    const s = study();
    change(s.confirmations);
    assert.throws(() => validate(s));
  }
});

const edition = () => JSON.parse(readFileSync("results/miniwob.json", "utf8"));
test("website and original trial archive are separate destinations", (t) => {
  const { cwd, build } = buildFixture(t);
  build();
  const page = readFileSync(resolve(cwd, "out/index.html"), "utf8");
  assert(page.includes("Read the full report"));
  assert(!page.includes('id="study"'));
  assert.equal(page.match(/<meter /g).length, 4);
  assert(
    readFileSync(resolve(cwd, "out/archive.html"), "utf8").includes(
      'id="study"',
    ),
  );
});
test("reject missing pairs and changes to unaffected trials", () => {
  const s = study();
  const d = edition();
  const unchanged = d.rows.find((r) => !r.retried);
  unchanged.free = unchanged.free === 1 ? 0 : 1;
  assert.throws(() => homepage(s, d, ""));
  const short = edition();
  short.rows.pop();
  assert.throws(() => homepage(s, short, ""));
});
test("allow a new HTTPS report directory but reject unsafe or ambiguous links", () => {
  const s = study(),
    release = edition();
  const renderAt = (report) =>
    homepage(s, { ...release, report }, "__REPORT__en/");
  assert.equal(
    renderAt("https://reports.example.org/study/"),
    "https://reports.example.org/study/en/",
  );
  for (const url of [
    "http://example.org/",
    "javascript:alert(1)/",
    "https://name@example.org/",
    "https://example.org/path",
    "https://example.org/?q=/",
    'https://example.org/"onclick="/',
    "https://example.org/#/",
  ])
    assert.throws(() => renderAt(url));
});

test("older private exports load the matching confirmation records", (t) => {
  const { cwd, build } = buildFixture(t);
  const local = study();
  local.local = true;
  delete local.confirmations;
  writeFileSync(resolve(cwd, "legacy.json"), JSON.stringify(local));
  build("legacy.json", "offline.html");
  const output = readFileSync(resolve(cwd, "offline.html"), "utf8");
  const data = JSON.parse(
    output.match(
      /<script id="study" type="application\/json">([\s\S]*?)<\/script>/,
    )[1],
  );
  assert.deepEqual(data.confirmations, study().confirmations);
  assert(!existsSync(resolve(cwd, "out/index.html")));
});

test("both Yours links and the downloadable study identify the displayed results", (t) => {
  const { cwd, build } = buildFixture(t);
  build();
  const html = readFileSync(resolve(cwd, "out/index.html"), "utf8");
  const { urls, evidenceSha256, reportBase } = JSON.parse(
    readFileSync("reports/metadata.json", "utf8"),
  ).reports["miniwob-standalone"];
  assert.notEqual(urls.en, urls.zh);
  for (const href of Object.values(urls))
    assert(html.includes('href="' + href + '"'));
  for (const page of ["tasks", "methods", "findings", "reproduce"])
    assert(html.includes('href="' + reportBase + "en/" + page + '.html"'));
  const [, file] = html.match(/class="download-link" href="([^"]+)"/);
  assert.equal(file, "standalone.json");
  assert.equal(
    createHash("sha256")
      .update(readFileSync(resolve(cwd, "out", file)))
      .digest("hex"),
    evidenceSha256,
  );
  assert.deepEqual(
    Array.from(html.matchAll(/<meter [^>]*max="130" value="(\d+)"/g), (m) =>
      Number(m[1]),
    ),
    [112, 88, 114, 76],
  );
});

test("reject wrong hosts and duplicate language links", () => {
  const meta = JSON.parse(readFileSync("reports/metadata.json", "utf8"));
  const urls = meta.reports["miniwob-standalone"].urls;
  for (const bad of [urls.en, urls.zh.replace(".cn/", ".cn.example.org/")]) {
    urls.zh = bad;
    assert.throws(() => bindReports("", meta));
  }
});
test("paired pilots reject mismatched cases, incorrect scores and missing clips", (t) => {
  const read = () => JSON.parse(readFileSync("results/pilots.json", "utf8"));
  for (const breakPair of [
    (d) => (d.calculator[0].freefall.id = "other"),
    (d) => d.clips.pop(),
    (d) => (d.calculator[0].skydive.value = "0"),
  ]) {
    const d = read();
    breakPair(d);
    assert.throws(() => pilotResults(d, study().audio));
  }
  const { cwd, build } = buildFixture(t);
  build();
  assert.deepEqual(
    JSON.parse(readFileSync(resolve(cwd, "out/pilots.json"), "utf8")),
    read(),
  );
});

test("an unchanged recording cannot acquire a new interruption window", () => {
  const data = JSON.parse(readFileSync("results/pilots.json", "utf8"));
  const audio = study().audio;
  pilotResults(data, audio);
  const event = data.interruptions.find((e) => e.delayMs > 0);
  const original = { ...event };
  for (const change of [
    { start: event.interrupted, delayMs: 0 },
    { end: event.end + 1 },
    { interrupted: String(event.interrupted) },
    { end: Infinity },
  ]) {
    Object.assign(event, original, change);
    assert.throws(() => pilotResults(data, audio));
  }
});

test("public build requires complete and intact audio and desktop evidence", (t) => {
  const { cwd, build } = buildFixture(t, true);
  const file = resolve(cwd, "results/pilots.json");
  const pristine = readFileSync(file, "utf8");
  build();
  for (const change of [
    (d) => (d.streams[0].sha256 = "0".repeat(64)),
    (d) => (d.streams[0] = d.streams[1]),
    (d) => d.streams.pop(),
    (d) => d.withAudio--,
    (d) => d.clips[0].freefallPackets++,
    (d) => (d.clips[0].sha256 = "0".repeat(64)),
    (d) => (d.sineScreenshot = "0".repeat(64)),
    (d) => (d.playback[0].onset += 1),
    (d) => d.playback[0].captureErrors++,
    (d) => d.playback[0].delaysMs["0.003162"]++,
    (d) => d.playback[0].server[0][0]++,
    (d) => d.playback[0].capture.frames.pop(),
    (d) => {
      d.playback[0].server[0][0]++;
      d.playback[0].capture.responses[0][0]++;
    },
  ]) {
    const edited = JSON.parse(pristine);
    change(edited);
    writeFileSync(file, JSON.stringify(edited));
    assert.throws(() => build(), /AssertionError/);
  }
  writeFileSync(file, pristine);
  build();
});

test("track directory links resolve to the matching evidence", (t) => {
  const { cwd, build } = buildFixture(t);
  build();
  const page = readFileSync(resolve(cwd, "out/index.html"), "utf8");
  for (const id of ["rankings", "duplex", "pilots", "reports"]) {
    assert(page.includes('href="#' + id + '"'));
    assert(page.includes('id="' + id + '"'));
  }
  assert(page.includes("No paired stop latency"));
  assert(!page.includes("__YOURS_"));
});

test("standalone grades come from the exact published evidence", () => {
  const runs = {
    sky: { typed: {}, audio: {} },
    free: { typed: {}, audio: {} },
  };
  for (const r of edition().rows) {
    for (const product of ["sky", "free"]) {
      const done = product === "sky" || r.done;
      runs[product][r.arm][r.id] = {
        result: {
          id: r.id,
          arm: r.arm,
          reference: r.id,
          done,
          raw: done ? r[product] : null,
        },
      };
    }
  }
  const bytes = JSON.stringify({ edition: "standalone-1", runs });
  const metadata = {
    reports: {
      "miniwob-standalone": {
        evidenceSha256: createHash("sha256").update(bytes).digest("hex"),
      },
    },
  };
  const result = projectStudy(bytes, metadata, edition().report);
  assert.equal(result.rows.length, 260);
  assert.equal(
    homepage(study(), result, "__TABLES__").match(/<meter /g).length,
    4,
  );
  assert.throws(() => projectStudy(bytes + " ", metadata, edition().report));
  for (const product of ["sky", "free"])
    delete runs[product].typed["click-button"].result.reference;
  const missing = JSON.stringify({ edition: "standalone-1", runs });
  metadata.reports["miniwob-standalone"].evidenceSha256 = createHash("sha256")
    .update(missing)
    .digest("hex");
  assert.throws(() => projectStudy(missing, metadata, edition().report));
  for (const product of ["sky", "free"])
    runs[product].typed["click-button"].result.reference = "click-button";
  delete runs.sky.typed["click-button"];
  const short = JSON.stringify({ edition: "standalone-1", runs });
  metadata.reports["miniwob-standalone"].evidenceSha256 = createHash("sha256")
    .update(short)
    .digest("hex");
  assert.throws(() => projectStudy(short, metadata, edition().report));
});

test("action scores, downloads and language links refer to the same paired events", (t) => {
  const { cwd, build } = buildFixture(t);
  build();
  const html = readFileSync(resolve(cwd, "out/index.html"), "utf8");
  const bytes = readFileSync(resolve(cwd, "out/actions.json"));
  const meta = JSON.parse(readFileSync("reports/metadata.json", "utf8"));
  const report = meta.reports["cekura-action"];
  const section = actionSection(bytes, meta);
  assert(html.includes(section));
  for (const url of Object.values(report.urls))
    assert(section.includes('href="' + url + '"'));
  assert(section.includes('href="actions.json"'));
  const d = JSON.parse(bytes);
  const table = html
    .split('<table aria-label="Action interruption">')[1]
    .split("</table>")[0];
  const cells = Array.from(table.matchAll(/<tr>(.*?)<\/tr>/gs), (row) =>
    Array.from(row[1].matchAll(/<t[dh]>(.*?)<\/t[dh]>/gs), (cell) => cell[1]),
  );
  const passes = (product, kind) =>
    Object.values(d.outcomes).filter((e) => e.kind === kind && e[product])
      .length;
  assert.deepEqual(cells, [
    ["Product", "Stop on a cut-in", "Keep going on an acknowledgement"],
    [
      "Skydive",
      passes("skydive", "barge_in") + "/39",
      passes("skydive", "backchannel") + "/45",
    ],
    [
      "Freefall",
      passes("freefall", "barge_in") + "/39",
      passes("freefall", "backchannel") + "/45",
    ],
  ]);
  assert.throws(() => actionSection(bytes + " ", meta));
  delete d.runs.skydive[Object.keys(d.outcomes)[0]];
  const incomplete = JSON.stringify(d);
  report.evidenceSha256 = createHash("sha256").update(incomplete).digest("hex");
  assert.throws(() => actionSection(incomplete, meta));
});

test("withdrawn navigation results retain the archive but expose no rankings or report links", (t) => {
  const { cwd, build } = buildFixture(t);
  build();
  const file = (name) => readFileSync(resolve(cwd, "out", name));
  const data = file("navigation.json");
  const meta = JSON.parse(readFileSync("reports/metadata.json", "utf8"))
    .reports["macosworld-navigation"];
  assert.equal(
    createHash("sha256").update(data).digest("hex"),
    meta.evidenceSha256,
  );
  const article = file("index.html")
    .toString()
    .split('<article id="navigation">')[1]
    .split("</article>")[0];
  assert(article.includes('href="navigation.json"'));
  for (const url of Object.values(meta.urls))
    assert(!article.includes(url));
  assert(article.includes("Navigation scores withdrawn"));
  assert(!article.includes("<table"));
});

function replacementNavigation() {
  const fixture = JSON.parse(readFileSync("results/navigation.json", "utf8"));
  for (const records of Object.values(fixture.runs))
    for (const trial of Object.values(records)) {
      trial.actions = [trial.actions[0]];
      delete trial.digest;
      trial.digest = createHash("sha256").update(JSON.stringify(trial)).digest("hex");
    }
  return fixture;
}

test("one withdrawn trial excludes the entire navigation comparison", () => {
  const original = JSON.parse(readFileSync("results/navigation.json", "utf8"));
  const meta = JSON.parse(readFileSync("reports/metadata.json", "utf8"));
  const report = meta.reports["macosworld-navigation"];
  let checked = 0;
  for (const [product, records] of Object.entries(original.runs)) {
    for (const trial of Object.values(records)) {
      const duplicate = trial.actions.some(([, cmd], i) =>
        cmd.startsWith("double ") &&
        trial.actions[i - 1]?.[1] === "click " + cmd.slice(7),
      );
      if (!duplicate && trial.status !== "timeout") continue;
      const fixture = replacementNavigation();
      fixture.runs[product][trial.id] = trial;
      const bytes = JSON.stringify(fixture);
      report.evidenceSha256 = createHash("sha256").update(bytes).digest("hex");
      const article = navigationSection(bytes, meta);
      assert(article.includes("Navigation scores withdrawn"));
      assert(article.includes('href="navigation.json"'));
      assert(!article.includes("<table"));
      for (const url of Object.values(report.urls)) assert(!article.includes(url));
      checked++;
    }
  }
  assert.equal(checked, 6);
});

test("replacement trials including timeouts before any input show scores and both reports", () => {
  const fixture = replacementNavigation();
  assert(Object.values(fixture.runs.skydive).some(
    (trial) => trial.status === "timeout" &&
      trial.actions.length === 1 && trial.actions[0][1] === "screen",
  ));
  const data = JSON.stringify(fixture);
  const metadata = JSON.parse(readFileSync("reports/metadata.json", "utf8"));
  const meta = metadata.reports["macosworld-navigation"];
  meta.evidenceSha256 = createHash("sha256").update(data).digest("hex");
  const article = navigationSection(data, metadata);
  for (const url of Object.values(meta.urls))
    assert(article.includes('href="' + url + '"'));
  const { runs } = JSON.parse(data);
  for (const product of ["Skydive", "Freefall"]) {
    const key = product.toLowerCase();
    const pass = Object.keys(runs[key]).filter(
      (id) => runs[key][id].score === 100,
    );
    const alone = pass.filter(
      (id) => runs[key === "freefall" ? "skydive" : "freefall"][id].score === 0,
    );
    assert(
      article.includes(
        "<tr><td>" +
          product +
          "</td><td>" +
          pass.length +
          "/12</td><td>" +
          alone.length +
          "</td></tr>",
      ),
    );
  }
});

test("navigation rejects mismatched publications, inventories and product records", () => {
  const bytes = readFileSync("results/navigation.json");
  const meta = JSON.parse(readFileSync("reports/metadata.json", "utf8"));
  assert.throws(() => navigationSection(bytes + " ", meta));
  for (const change of [
    (data) => {
      data.inventory = data.inventory.trim();
    },
    (_, group, id) => {
      delete group[id];
    },
    (_, group, id) => {
      group[id].task = "0".repeat(64);
    },
    (_, group, id) => {
      group[id].profile.product = "freefall";
    },
    (_, group, id) => {
      group[id].score = 50;
    },
  ]) {
    const data = JSON.parse(bytes);
    const group = data.runs.skydive;
    change(data, group, Object.keys(group)[0]);
    const edited = JSON.stringify(data);
    meta.reports["macosworld-navigation"].evidenceSha256 = createHash("sha256")
      .update(edited)
      .digest("hex");
    assert.throws(() => navigationSection(edited, meta));
  }
});
