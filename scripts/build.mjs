import { pilotConfig as config } from "./pilot-config.mjs";
import {
  readFileSync,
  writeFileSync,
  mkdirSync,
  copyFileSync,
  existsSync,
  lstatSync,
  readdirSync,
  realpathSync,
} from "node:fs";
import { dirname, resolve, sep } from "node:path";
import { pathToFileURL } from "node:url";
import { createHash } from "node:crypto";
import assert from "node:assert/strict";

function complete(rows, n, key) {
  assert.equal(rows.length, n);
  assert.equal(new Set(rows.map(key)).size, n);
}
export function validate(s) {
  if (!s.local) {
    assert(!("images" in s));
    for (const group of [s.speech, s.longSpeech, s.language, s.audio]) {
      for (const row of group) {
        assert(!("text" in row || "reference" in row || "transcript" in row));
      }
    }
  }
  assert.equal(s.layout.template.base, "webstone-report");
  assert.equal(s.layout.template.variant, "diagnostic");
  complete(s.layout.pages, 11, (p) => p.key);
  for (const p of s.layout.pages) assert.equal(p.route, "#" + p.key);
  complete(s.nativeTrials, 12, (r) => [r.mode, r.variant, r.run].join("/"));
  for (const r of s.nativeTrials) {
    assert(
      ["planner", "live"].includes(r.mode) &&
        ["short", "spelled"].includes(r.variant),
    );
    assert([1, 2, 3].includes(r.run));
    assert.equal(r.ok, r.verified !== null);
    if (r.ok) {
      assert.equal(r.clicked.at(-1), "Jev result 2");
      assert(Number.isFinite(r.verified) && Number.isFinite(r.speech_end));
      assert.equal(
        r.end_to_verified_ms,
        Math.round((r.verified - r.speech_end) * 1000),
      );
    } else assert.equal(r.end_to_verified_ms, null);
  }
  complete(s.calls, 45, (r) => r.id);
  const end = s.calls.filter((r) =>
    ["pauses", "turn_ends", "long_turns"].includes(r.family),
  );
  assert.equal(end.length, 24);
  for (const [label, n] of [
    ["positive", 96],
    ["negative", 84],
  ])
    assert.equal(end.flatMap((x) => x.cues[label]).length, n);
  for (const x of s.calls) {
    assert.equal(
      x.revision,
      "d8cbc159111e3e5f009d9a090b181b7a2e8fda1b6b3020419933d848fac4d99c",
    );
    assert(
      x.events.length &&
        x.seconds > 0 &&
        x.stream.every(([t, n]) => t >= 0 && n > 0),
    );
    assert(x.id.match(/^[0-9]{4}$/));
  }
  complete(s.longSpeech, 420, (r) => r.sha);
  for (const r of s.longSpeech) {
    assert(
      /^[0-9a-f]{64}$/.test(r.sha) &&
        r.words > 0 &&
        Number.isInteger(r.edits) &&
        r.edits >= 0,
    );
  }
  const readings = s.longSpeech.flatMap((r) =>
    r.conditions.map((c) => [r.task, r.speaker, c]),
  );
  complete(readings, 720, (r) => r.join("/"));
  assert.equal(new Set(readings.map((r) => r[0])).size, 36);
  assert.equal(new Set(readings.map((r) => r[1])).size, 10);
  assert.deepEqual([...new Set(readings.map((r) => r[2]))].sort(), [
    "free_url",
    "prescribed_url",
  ]);
  complete(s.windowTest, 6, (r) => r.sha);
  for (const r of s.windowTest)
    assert(s.longSpeech.some((x) => x.sha === r.sha && x.seconds >= 75));
  complete(s.cutoff, 12, (r) => r.voice + "/" + r.condition);
  complete(s.trials, 66, (r) => r.mode + "/" + r.id);
  const baseline = new Map(
    s.trials.filter((r) => r.mode === "listen").map((r) => [r.id, r]),
  );
  function checkTasks(rows, controlCount, replay = false) {
    complete(rows, 21 + controlCount, (r) => r.id);
    assert.equal(rows.filter((r) => r.case === "chat").length, controlCount);
    for (const r of rows) {
      const source = baseline.get(r.id);
      assert(source && source.reference);
      assert.equal(r.case, source.case);
      assert.equal(r.reference, source.reference);
      if (!replay || "target" in r) assert.deepEqual(r.target, source.target);
      if (r.case === "chat")
        assert.deepEqual(source.target, { clicks: [], note: "" });
      assert.equal(
        r.passed,
        r.note === source.target.note &&
          JSON.stringify(r.clicks) === JSON.stringify(source.target.clicks),
      );
    }
  }
  for (const mode of ["typed", "ptt", "listen"]) {
    checkTasks(
      s.trials.filter((r) => r.mode === mode),
      mode === "listen" ? 3 : 0,
    );
  }
  complete(
    s.wob,
    config.miniwob.tasks * config.miniwob.arms.length,
    (r) => r.arm + "/" + r.id,
  );
  const typed = new Map(
    s.wob.filter((r) => r.arm === "typed").map((r) => [r.id, r.reference]),
  );
  assert.equal(typed.size, config.miniwob.tasks);
  complete(s.skydiveNotes, 21, (x) => x.id);
  for (const x of s.skydiveNotes) {
    assert(s.trials.some((r) => r.mode === "typed" && r.id === x.id));
    assert(
      Array.isArray(x.clicks) &&
        x.clicks.every((c) => ["Blue", "Green", "Red", "Send"].includes(c)),
    );
    assert.equal(typeof x.note, "string");
  }
  complete(s.skydiveWob, config.miniwob.tasks, (x) => x.id);
  complete(s.skydiveSpoken, config.miniwob.tasks, (x) => x.id);
  for (const x of s.skydiveSpoken) {
    const clip = s.wob.find((r) => r.arm === "audio" && r.id === x.id);
    assert.match(x.sha256, /^[a-f0-9]{64}$/);
    assert.equal(x.sha256, clip.hash);
    assert(Number.isInteger(x.playbackMs) && x.playbackMs > 0);
  }
  for (const x of [...s.skydiveWob, ...s.skydiveSpoken]) {
    assert(typed.has(x.id));
    const ref = typed.get(x.id);
    if (x.id === "enter-time")
      assert.equal(x.query, ref.replace("8:04 PM", "20:04"));
    else assert.equal(x.query, ref);
    assert(
      (!s.skydiveWob.includes(x) ||
        (Number.isInteger(x.loads) && x.loads > 0)) &&
        Number.isInteger(x.ms) &&
        x.ms >= 0,
    );
    assert(Number.isFinite(x.raw) && x.raw >= -1 && x.raw <= 1);
    assert(
      Number.isFinite(x.reward) &&
        x.reward >= Math.min(0, x.raw) &&
        x.reward <= Math.max(0, x.raw),
    );
    assert(Array.isArray(x.actions));
    for (const point of x.actions)
      assert(
        point.length === 3 &&
          point.every(Number.isInteger) &&
          point[0] >= 0 &&
          point[0] <= x.ms,
      );
  }
  for (const r of s.wob) {
    assert(
      ["audio", "typed"].includes(r.arm) &&
        r.reference &&
        typed.get(r.id) === r.reference,
    );
    assert.equal(r.passed, r.done && r.reward === 1);
  }
  const interrupted = s.wob.filter(
    (x) =>
      x.status === "stopped" &&
      x.trace.some((l) => l.endsWith("(not confirmed)")),
  );
  complete(s.confirmations, interrupted.length, (x) => x.arm + "/" + x.id);
  for (const x of s.confirmations) {
    const original = interrupted.find((r) => r.arm === x.arm && r.id === x.id);
    assert(
      original?.trace.some(
        (l) =>
          l.startsWith("DENIED " + x.verb + " ") &&
          l.endsWith(": " + x.reason + " (not confirmed)"),
      ),
    );
    assert(
      ["risk 1.00 >= 0.6", "the focused element is unknown"].includes(x.reason),
    );
    assert.equal(x.unanswered, "stopped");
    assert(Number.isInteger(x.prompts) && x.prompts > 0);
    assert(
      x.accepted === "graded"
        ? Number.isFinite(x.raw) && x.raw >= -1 && x.raw <= 1
        : x.accepted === "max_turns" && x.raw === null,
    );
  }
  assert.equal(s.gatepairs.length, 6);
  for (let i = 0; i < s.gatepairs.length; i += 2) {
    const [a, b] = s.gatepairs.slice(i, i + 2);
    assert.equal(a.id, b.id);
    assert.equal(a.cmd, b.cmd);
    assert.notEqual(a.context, b.context);
    if (a.id !== "draft") {
      for (const [arm, row] of [
        ["typed", a],
        ["audio", b],
      ]) {
        assert.equal(
          row.context,
          s.wob.find((r) => r.id === row.id && r.arm === arm)?.task,
        );
      }
    }
  }
  for (const [name, n] of Object.entries({
    OSWorld: 368,
    macOSWorld: 231,
    Talk2AgentBench: 1755,
  })) {
    complete(
      s.speech.filter((r) => r.suite === name),
      n,
      (r) => r.id,
    );
  }
  for (const r of s.speech) {
    assert(
      Number.isInteger(r.words) &&
        r.words > 0 &&
        Number.isInteger(r.edits) &&
        r.edits >= 0,
    );
    assert(/^https:\/\/(github\.com|huggingface\.co)\//.test(r.url));
  }
  complete(s.audio, 890, (r) => r.id);
  assert.equal(s.audio.filter((r) => Number.isInteger(r.requests)).length, 635);
  checkTasks(s.stream, 3);
  complete(s.skydiveVoice, s.stream.length, (x) => x.id);
  for (const { id, sha256, observations: a } of s.skydiveVoice) {
    assert(s.stream.some((r) => r.id === id));
    assert.match(sha256, /^[a-f0-9]{64}$/);
    assert(
      a[0].ms < 0 && !a[0].clicks.length && !a[0].note && a.at(-1).ms >= 8000,
    );
    for (const [i, o] of a.entries()) {
      assert(Number.isFinite(o.ms) && (!i || o.ms >= a[i - 1].ms));
      assert(
        Array.isArray(o.clicks) &&
          o.clicks.every((c) => typeof c === "string") &&
          typeof o.note === "string",
      );
      if (i)
        assert.deepEqual(
          o.clicks.slice(0, a[i - 1].clicks.length),
          a[i - 1].clicks,
        );
    }
  }
  checkTasks(s.replication, 3, true);
  for (const r of [...s.stream, ...s.replication]) {
    assert(r.metrics.frames_sent > 0 && !r.metrics.errors.length);
  }
  complete(s.language, 48, (r) => r.group + "/" + r.id);
  complete(s.realtime, 337, (r) => r.id);
  const inputs = new Map(s.audio.map((x) => [x.id, x]));
  assert.equal(
    s.realtime.filter((r) => r.group === "synthetic_pause_handling").length,
    137,
  );
  assert.equal(
    s.realtime.filter((r) => r.group === "synthetic_user_interruption").length,
    200,
  );
  for (const r of s.realtime) {
    const source = inputs.get(r.id);
    assert.equal(r.sha, source.sha);
    assert.equal(r.group, source.group);
    const [a, b] = source.spans?.[0] ?? source.span;
    assert.deepEqual(r.window, [a, b]);
    const inside = (t) => a <= t && t <= b;
    assert.equal(r.first, r.stream[0]?.[0] ?? null);
    assert.equal(r.startsInside, r.first !== null && inside(r.first));
    assert.equal(
      r.prior,
      r.stream.some(([t]) => t < a),
    );
    assert.equal(
      r.during,
      r.stream.some(([t]) => inside(t)),
    );
    assert(
      r.events.length &&
        r.stream.every(([t, n]) => Number.isFinite(t) && n > 0),
    );
  }
  assert.equal(s.grid.n, 3600);
  assert.equal(s.grid.fps, 60);
  assert.equal(s.grid.records.length, 3);
  for (const r of s.grid.records) {
    assert.equal(r.events.length - 1, r.hits);
    let last = -1,
      cell = -1;
    for (const [f, v] of r.events) {
      assert(
        Number.isInteger(f) &&
          f > last &&
          f < 3600 &&
          Number.isInteger(v) &&
          v >= 0 &&
          v < 256 &&
          v !== cell,
      );
      last = f;
      cell = v;
    }
  }
  complete(s.runs, 12, (r) => [r.sequence, r.repeat, r.route].join("/"));
  for (const r of s.runs) {
    assert(
      [1, 2].includes(r.sequence) &&
        [1, 2, 3].includes(r.repeat) &&
        ["Planner", "Live"].includes(r.route),
    );
    const seq = s.grid.records[r.sequence].events;
    let hits = 0,
      time = 0;
    for (const c of r.clicks) {
      assert(c.ms >= time && c.ms <= 60000);
      assert.equal(c.target, seq[hits][1]);
      assert.equal(c.hit, c.clicked === c.target);
      if (c.hit) hits++;
      time = c.ms;
    }
    assert.equal(hits, r.hits);
  }
  complete(s.published, 20, (r) => r.file);
  assert.equal(
    s.published.reduce((n, r) => n + r.n, 0),
    23868,
  );
  complete(s.omni, 9, (r) => r.key);
  for (const system of s.omni) {
    for (const metric of ["all", "desktop"]) {
      const rows = system.tasks.filter(
        (t) => metric === "all" || t[0] === "computer_use",
      );
      const rate =
        rows.reduce(
          (n, t) => n + t[2].filter((x) => x[1] === 3).length / t[2].length,
          0,
        ) / rows.length;
      assert(Math.abs(rate - system[metric]) < 1e-9);
    }
  }
  for (const [run, n] of [
    [s.speed, 5],
    [s.endpoint, 9],
  ]) {
    assert.equal(Object.keys(run.results).length, n);
    for (const a of Object.values(run.results)) assert.equal(a.length, 30);
  }
}
export function render(s, html, script) {
  const data = JSON.stringify(s).replaceAll("<", "\\u003c");
  return html.replace(/__STUDY__|__SCRIPT__/g, (token) =>
    token === "__SCRIPT__" ? script : data,
  );
}
export function pilotResults(
  { calculator, clips, freefallStreams, withAudio, interruptions, playback },
  audio,
) {
  const validHash = (s) => /^[0-9a-f]{64}$/.test(s);
  assert.equal(calculator.length, config.names.length);
  assert.equal(
    new Set(calculator.map((x) => x.skydive.id)).size,
    config.names.length,
  );
  const { names } = config;
  assert.deepEqual(
    calculator.map((x) => x.label),
    names,
  );
  for (const { skydive, freefall, firstFreefall } of calculator) {
    for (const r of [
      skydive,
      freefall,
      ...(firstFreefall ? [firstFreefall] : []),
    ]) {
      assert.equal(r.id, skydive.id);
      assert.equal(r.expected, skydive.expected);
      assert(validHash(r.sha256));
      assert.equal(
        Number(r.value).toFixed(r.expected.split(".")[1].length) === r.expected,
        r.corrected,
      );
      assert.equal(r.original, r.corrected && !r.expected.startsWith("-"));
    }
  }
  assert.equal(clips.length, config.shared);
  assert.equal(new Set(clips.map((c) => c.id)).size, config.shared);
  assert(
    clips.every(
      (c) => validHash(c.sha256) && c.freefallPackets > 0 && c.skydiveResponse,
    ),
  );
  assert.equal(freefallStreams, config.streams);
  assert(
    Number.isInteger(withAudio) &&
      withAudio >= 0 &&
      withAudio <= freefallStreams,
  );
  assert.equal(interruptions.length, config.interruptions);
  assert.equal(
    new Set(interruptions.map((e) => e.id)).size,
    config.interruptions,
  );
  for (const item of clips)
    assert(
      interruptions.some((e) => item.id === e.id && item.sha256 === e.sha256),
    );
  assert.deepEqual(
    playback.map((r) => r.id).sort(),
    clips.map((r) => r.id).sort(),
  );
  const annotations = new Map(
    audio
      .filter((x) => x.id.startsWith("synthetic_user_interruption/"))
      .map((x) => [x.id, x]),
  );
  const policy = config.playback;
  const block = policy.blockMs / 1000;
  const gap = (policy.blockMs + policy.silenceMs) / 1000;
  const observations = playback.map((r) => {
    const source = annotations.get(r.id);
    assert(source && source.sha === r.sha);
    assert.deepEqual([r.onset, r.end], source.spans?.[0] ?? source.span);
    const capture = r.capture;
    assert.equal(
      createHash("sha256").update(JSON.stringify(capture)).digest("hex"),
      config.captureHashes[r.id],
    );
    assert.equal(capture.sha, r.sha);
    assert.deepEqual(capture.responses, r.server);
    assert.equal(capture.maxLag, r.inputLag);
    assert.equal(
      capture.frames.filter((row) => row[2]).length,
      r.captureErrors,
    );
    assert.equal(r.captureErrors, 0);
    for (const threshold of [policy.threshold, ...policy.controls]) {
      const active = capture.frames
        .filter(
          ([t, v]) => v > threshold && t >= r.onset - policy.beforeMs / 1000,
        )
        .map(([t]) => t);
      assert(
        active[0] < r.onset &&
          active.some(
            (t) => t >= r.onset && t <= r.onset + policy.activityMs / 1000,
          ),
      );
      const last = active.find(
        (t, i) =>
          t + block >= r.onset &&
          (active[i + 1] ?? capture.frames.at(-1)[0]) - t >= gap,
      );
      assert(Number.isFinite(last));
      assert.equal(
        Math.round((last + block - r.onset) * 1000),
        r.delaysMs[String(threshold)],
      );
    }
    assert(
      Number.isFinite(r.inputLag) &&
        r.inputLag >= 0 &&
        r.inputLag <= policy.maxLagSeconds,
    );
    const ms = r.delaysMs[policy.threshold];
    assert(Number.isSafeInteger(ms) && ms >= 0);
    const event = r.server.find(
      ([time, kind]) => kind === "interrupted" && time >= r.onset,
    );
    assert(event && Number.isFinite(event[0]));
    const lag = Math.round((r.onset + ms / 1000 - event[0]) * 1000);
    return `<li>Clip ${Number(r.id.split("/")[1])} · ${ms} ms from user onset · ${lag} ms after the interrupt signal</li>`;
  });
  const delays = [];
  for (const {
    id,
    sha256,
    interrupted,
    start,
    end,
    delayMs,
  } of interruptions) {
    const record = annotations.get(id);
    assert(record && record.sha === sha256);
    assert.deepEqual([start, end], record.spans?.[0] ?? record.span);
    assert(Number.isFinite(end));
    assert(interrupted === null || Number.isFinite(interrupted));
    assert(Number.isFinite(start) && end > start);
    if (interrupted === null) {
      assert.equal(delayMs, null);
      continue;
    }
    assert(interrupted >= start && interrupted <= end + 1);
    assert.equal(Math.round((interrupted - start) * 1000), delayMs);
    delays.push(delayMs);
  }
  delays.sort((a, b) => a - b);
  const half = delays.length / 2;
  const median = delays.length
    ? (delays[Math.ceil(half) - 1] + delays[Math.floor(half)]) / 2
    : null;
  const tally = (name, field) =>
    calculator.filter((r) => (r[name] ?? r.freefall)[field]).length;
  const score = (name) =>
    tally(name, "original") +
    ` / ${calculator.length} → ` +
    tally(name, "corrected") +
    ` / ${calculator.length}`;
  return `<section id="pilots"><h2>Desktop and voice pilots</h2>
 <p><b><a href="${config.desktop}">macOSWorld</a> · Calculator</b> &nbsp; Original → corrected</p>
 <p>Skydive ${score("skydive")} · Freefall ${score("freefall")} (first run ${score("firstFreefall")})</p>
 <p>Both agents calculated −7 correctly. The grader read the minus sign as a command option. The corrected grader passes the negative number as a search pattern. Freefall repeated two tasks after a menu interfered with text entry.</p>
 <details><summary>Compare ${calculator.length} saved results</summary>
 <p>Each agent used a browser relay to control Calculator in a macOS 15.7.7 virtual machine. The relay allowed clicks and arithmetic input. The grader checks the last saved result, so a number on screen alone may earn no credit. The sample covers one app in the ${config.suite}-task suite.</p>
 <p>Freefall entered 0.5 directly for the sine task. <a href="sine.jpg">The display showed 0.5</a>, but Calculator retained 0 as its last result. Skydive evaluated 1 ÷ 2, which saved 0.5.</p>
 <p>Both agents approximated log₁₀(15) with powers. Skydive combined two estimates to cancel the leading error. Freefall used one estimate and missed the target by 0.001594.</p>
 <ul>${calculator.map((r, i) => `<li>${names[i]} · expected ${Number(r.skydive.expected)} · Skydive ${+Number(r.skydive.value).toFixed(6)} · Freefall ${+Number(r.freefall.value).toFixed(6)}</li>`).join("")}</ul></details>
 <p id="duplex"><b><a href="${config.voice}">Full-Duplex-Bench</a> · ${clips.length} shared interruptions</b></p>
 <p>No paired stop latency is available. Skydive returned text during the shared trials. Freefall Live returned audio packets. Neither observation identifies the last audible sample after an interruption.</p>
 <details open><summary>Freefall Live · Native playback follow-up</summary>
 <p>In a separate replay, the Freefall VoicePlayer sent its output to BlackHole. The input went directly to the realtime backend. Each delay runs from the annotated onset of the interruption to the first ${policy.silenceMs} ms of silence at the virtual output. We sampled peaks in ${policy.blockMs} ms blocks at −${Math.round(-20 * Math.log10(policy.threshold))} dBFS. The speaker and room are outside this measurement.</p>
 <ul>${observations.join("")}</ul>
 <p>Input scheduling lag reached ${Math.round(1000 * Math.max(...playback.map((x) => x.inputLag)))} ms. These individual observations describe the shared clips only.</p></details>
 <p>Across all ${freefallStreams} clips, Freefall Live returned audio on ${withAudio}. Silence can be appropriate during pauses or background speech. This count measures how often the system spoke.</p>
 <p>On ${delays.length} of ${interruptions.length} synthetic interruptions, Freefall Live signalled an interruption between the annotated onset and one second after the user finished speaking. ${median === null ? "" : "The median delay from onset was " + median + " ms among those clips."} This measures a server event. Audio may still be playing from a local buffer.</p>
 <a href="pilots.json" download>Download task actions and clip observations ↓</a></section>`;
}

export function bindReports(html, metadata, study = "miniwob-standalone") {
  const { en, zh } = metadata.reports[study].urls;
  if (
    en === zh ||
    ![en, zh].every(
      (url) =>
        typeof url === "string" &&
        /^https:\/\/yours\.lexmount\.cn\/artifact-site\/s\/[A-Za-z0-9_-]+$/.test(
          url,
        ),
    )
  )
    throw Error("Invalid Yours report links");
  return html.replaceAll("__YOURS_EN__", en).replaceAll("__YOURS_ZH__", zh);
}

const withdrawnNavigation = new Set([
  "6f9ba79cdf5b9b4c7c74b4a3341a5e2db64c813e1417e26bbcccd17c93ab345d",
  "e206abecc4c1133ae3c0eefa0ffd16083d97fdfc4f41b76919ec5ad1a0774816",
  "fb4365340d67ffba036dfa53b8b34f9222069def997d5a4ba4fa2107bad1802c",
  "071b0a72cf6beb156f27c46586e284c9831ff0b82948878740b3491107a6c9dc",
  "d56a751358229265231174ec2b3457187396d9a885481507e7b83103d6f644a7",
  "dc11ab04382aa5825d88eb8f852e48a27ca604001a5bdf89dd8893ae5e378123",
]);

export function navigationSection(bytes, metadata) {
  const report = "macosworld-navigation";
  const digest = createHash("sha256").update(bytes).digest("hex");
  assert.equal(digest, metadata.reports[report].evidenceSha256);
  const { edition, inventory, runs } = JSON.parse(bytes);
  assert.equal(edition, "navigation-1");
  assert.equal(
    createHash("sha256").update(inventory).digest("hex"),
    "8e789907f2cfac6ef048ce761c9d4779242bfe4c19e6ad08929666f081503914",
  );
  const keys = inventory
    .trim()
    .split("\n")
    .map((line) => {
      const [file, sha] = line.split("\t");
      return [file.split("/").at(-1).slice(0, -5), sha];
    });
  const ids = keys.map(([id]) => id).sort();
  const total = ids.length;
  const products = ["skydive", "freefall"];
  const scores = products.map((product) => {
    const records = runs[product];
    assert.deepEqual(Object.keys(records).sort(), ids);
    let passed = 0;
    for (const [id, sha] of keys) {
      const trial = records[id];
      assert.equal(trial.id, id);
      assert.equal(trial.task, sha);
      assert.equal(trial.profile.product, product);
      assert([0, 100].includes(trial.score));
      passed += Number(trial.score === 100);
    }
    return passed;
  });
  if (products.some((p) => ids.some((id) => withdrawnNavigation.has(runs[p][id].digest)))) {
    return `<article id="navigation">
    <small>MACOSWORLD　 /　 DESKTOP NAVIGATION</small>
    <h3>Navigation scores withdrawn</h3>
    <p>The remote desktop sent an extra click during four Freefall tasks. Two Skydive runs also timed out without a reliable record of when the last input reached the Mac. These results are excluded from the comparison.</p>
    <p>The separate Calculator study used a different controller.</p>
    <div class="actions"><a href="navigation.json" download>Archived records · withdrawn</a></div>
    </article>`;
  }
  const both = ids.filter((id) =>
    products.every((p) => runs[p][id].score === 100),
  ).length;
  return bindReports(
    `<article id="navigation">
    <small>MACOSWORLD　 /　 DESKTOP NAVIGATION</small>
    <h3>Did the requested window open?</h3>
    <p>Both products controlled a remote Mac through Chrome. The guest checked the final window or setting. Only full credit counts.</p>
    <table aria-label="Desktop navigation"><thead><tr><th>Product</th><th>Passed</th><th>Passed by this product alone</th></tr></thead>
    <tbody><tr><td>Skydive</td><td>${scores[0]}/${total}</td><td>${scores[0] - both}</td></tr><tr><td>Freefall</td><td>${scores[1]}/${total}</td><td>${scores[1] - both}</td></tr></tbody></table>
    <p>These ${total} navigation tasks cover apps and settings. The Calculator study below uses a separate set of tasks.</p>
    <div class="actions"><a href="__YOURS_EN__">Compare the ${total} tasks ↗</a><a href="__YOURS_ZH__">中文报告 ↗</a><a href="navigation.json" download>Download data ↓</a></div>
  </article>`,
    metadata,
    report,
  );
}

export function actionSection(bytes, metadata) {
  const report = "cekura-action";
  const digest = createHash("sha256").update(bytes).digest("hex");
  assert.equal(digest, metadata.reports[report].evidenceSha256);
  const { edition, runs, outcomes } = JSON.parse(bytes);
  assert.equal(edition, "action-1");
  const ids = Object.keys(outcomes).sort();
  const products = ["skydive", "freefall"];
  for (const p of products) {
    assert.deepEqual(Object.keys(runs[p]).sort(), ids);
    for (const id of ids) assert.equal(typeof outcomes[id][p], "boolean");
  }
  const events = Object.values(outcomes);
  assert.equal(
    events.length,
    Object.values(config.cekura).reduce((a, b) => a + b, 0),
  );
  function scores(kind) {
    const group = events.filter((r) => r.kind === kind);
    assert.equal(group.length, config.cekura[kind]);
    return products.map(
      (p) => group.filter((r) => r[p]).length + "/" + group.length,
    );
  }
  const [skyStop, freeStop] = scores("barge_in");
  const [skyKeep, freeKeep] = scores("backchannel");
  return bindReports(
    `<article id="interruptions">
    <small>CEKURA　 /　 SPEECH AND ACTION</small>
    <h3>When should an agent stop clicking?</h3>
    <p>A caller interrupts an ongoing task or briefly acknowledges the agent. Both products hear the same recordings. Every scheduled event counts, including trials where clicking had already stopped.</p>
    <table aria-label="Action interruption"><thead><tr><th>Product</th><th>Stop on a cut-in</th><th>Keep going on an acknowledgement</th></tr></thead>
    <tbody><tr><td>Skydive</td><td>${skyStop}</td><td>${skyKeep}</td></tr>
    <tr><td>Freefall</td><td>${freeStop}</td><td>${freeKeep}</td></tr></tbody></table>
    <p>OStone measures clicks on a local page. Cekura’s original benchmark measures spoken replies.</p>
    <div class="actions"><a href="__YOURS_EN__">Explore the click traces ↗</a><a href="__YOURS_ZH__">中文报告 ↗</a><a href="actions.json" download>Download data ↓</a></div>
  </article>`,
    metadata,
    report,
  );
}

export function projectStudy(bytes, metadata, report) {
  const item = metadata.reports["miniwob-standalone"];
  assert.equal(
    createHash("sha256").update(bytes).digest("hex"),
    item.evidenceSha256,
  );
  const study = JSON.parse(bytes);
  assert.equal(study.edition, "standalone-1");
  const rows = [];
  for (const arm of config.miniwob.arms) {
    const a = study.runs.sky[arm],
      b = study.runs.free[arm];
    assert.equal(Object.keys(a).length, config.miniwob.tasks);
    assert.equal(Object.keys(b).length, config.miniwob.tasks);
    for (const [id, entry] of Object.entries(a)) {
      const sky = entry.result,
        free = b[id].result;
      for (const r of [sky, free]) {
        assert.equal(r.arm, arm);
        assert(typeof r.reference === "string" && r.reference.trim());
        assert.equal(r.id, id);
        assert.equal(typeof r.done, "boolean");
        assert(
          r.done
            ? Number.isFinite(r.raw) && Math.abs(r.raw) <= 1
            : r.raw === null,
        );
      }
      assert.equal(sky.done, true);
      assert.equal(sky.reference, free.reference);
      rows.push({ id, arm, sky: sky.raw, free: free.raw, done: free.done });
    }
  }
  return { report, rows, edition: study.edition };
}

export function homepage(s, release, html) {
  const { rows, report } = release;
  const base = new URL(report);
  assert(base.protocol === "https:" && !base.username && !base.password);
  assert.equal(report, base.origin + base.pathname);
  assert(base.pathname.endsWith("/") && !/[&'"]/.test(report));
  complete(
    rows,
    config.miniwob.tasks * config.miniwob.arms.length,
    (r) => r.arm + "/" + r.id,
  );
  const tables = config.miniwob.arms.map((arm, i) => {
    const group = rows.filter((r) => r.arm === arm);
    const sky = new Map(
      (i ? s.skydiveSpoken : s.skydiveWob).map((r) => [r.id, r.raw]),
    );
    complete(group, config.miniwob.tasks, (r) => r.id);
    for (const r of group) {
      assert(sky.has(r.id));
      const original = s.wob.find((x) => x.id === r.id && x.arm === arm);
      if (release.edition === "standalone-1") {
        assert(Number.isFinite(r.sky));
        assert.equal(typeof r.done, "boolean");
        assert(r.done ? Number.isFinite(r.free) : r.free === null);
        continue;
      }
      assert.equal(r.sky, sky.get(r.id));
      assert(Number.isFinite(r.free) && Math.abs(r.free) <= 1);
      assert.equal(typeof r.done, "boolean");
      assert(r.done || r.free !== 1);
      const interrupted = ["stopped", "timeout"].includes(original.status);
      assert.equal(r.retried, interrupted);
      if (!interrupted) {
        assert.equal(r.free, original.reward);
        assert.equal(r.done, original.done);
      }
    }
    const data = [
      ["Skydive", group.filter((x) => x.sky === 1).length],
      ["Freefall", group.filter((x) => x.done && x.free === 1).length],
    ];
    const body = data
      .sort((a, b) => b[1] - a[1])
      .map(
        ([name, n]) =>
          `<tr><td>${name}</td><td>${((100 * n) / group.length).toFixed(1)}%<meter aria-label="${name}" max="${group.length}" value="${n}"></meter></td><td>${n} / ${group.length}</td><td>${group.length - n}</td></tr>`,
      )
      .join("");
    return `<table aria-label="${arm}" ${i ? "hidden" : ""}><thead><tr><th>Product</th><th>Pass rate</th><th>Full credit</th><th>Misses</th></tr></thead><tbody>${body}</tbody></table>`;
  });
  return html
    .replaceAll("__REPORT__", () => report)
    .replace("__TABLES__", tables.join(""));
}

function checkDirectory(dir, allowed) {
  const stat = lstatSync(dir, { throwIfNoEntry: false });
  if (!stat) return;
  assert(stat.isDirectory(), "Expected a public directory");
  for (const name of readdirSync(dir)) {
    if (dir === "out" && name === "screens") continue;
    const file = lstatSync(dir + "/" + name);
    assert(
      allowed.has(name) && file.isFile() && file.nlink === 1,
      "Unexpected public file: " + name,
    );
  }
}
function checkPrivate(file) {
  const dir = realpathSync(dirname(file));
  const root = existsSync("out") ? realpathSync("out") : resolve("out");
  const stat = lstatSync(file, { throwIfNoEntry: false });
  assert(
    dir !== root &&
      !dir.startsWith(root + sep) &&
      (!stat || (stat.isFile() && stat.nlink === 1)),
    "Private export must stay outside out/",
  );
}
if (
  process.argv[1] &&
  import.meta.url === pathToFileURL(process.argv[1]).href
) {
  const read = (p) => readFileSync(p, "utf8");
  const s = JSON.parse(read(process.argv[2] || "results/study.json"));
  if (!s.local || s.confirmations === undefined)
    s.confirmations = JSON.parse(read("results/confirmations.json"));
  if (!s.local) s.skydiveSpoken = JSON.parse(read("results/spoken.json"));
  if (!s.local) s.skydiveVoice = JSON.parse(read("results/voice.json"));
  validate(s);
  assert.equal(!!s.local, !!process.argv[3]);
  if (s.local) checkPrivate(process.argv[3]);
  else {
    const refs = new Set(
      [
        ...s.stream.map((r) => r.image),
        ...s.trials.map((r) => r.image),
        ...s.wob.flatMap((r) => [r.before, r.after]),
      ].filter(Boolean),
    );
    checkDirectory(
      "out",
      new Set([
        "index.html",
        "archive.html",
        "pilots.json",
        "sine.jpg",
        "standalone.json",
        "actions.json",
        "navigation.json",
      ]),
    );
    checkDirectory("out/screens", new Set([...refs].map((h) => h + ".png")));
    mkdirSync("out/screens", { recursive: true });
    for (const h of refs) {
      assert(/^[0-9a-f]{64}$/.test(h));
      const file = "screens/" + h + ".png";
      assert(existsSync("results/" + file));
      assert.equal(
        createHash("sha256")
          .update(readFileSync("results/" + file))
          .digest("hex"),
        h,
      );
      copyFileSync("results/" + file, "out/" + file);
    }
  }
  if (!s.local) {
    const pilots = JSON.parse(read("results/pilots.json"));
    const inventory = new Map(s.audio.map((x) => [x.id, x.sha]));
    assert.equal(pilots.streams.length, pilots.freefallStreams);
    const counts = new Map();
    for (const { id, sha256, packets } of pilots.streams) {
      assert.equal(sha256, inventory.get(id));
      assert(inventory.delete(id));
      assert(Number.isInteger(packets) && packets >= 0);
      counts.set(id, packets);
    }
    assert.equal(inventory.size, 0);
    assert.equal(
      pilots.streams.filter((x) => x.packets > 0).length,
      pilots.withAudio,
    );
    for (const clip of pilots.clips)
      assert.equal(counts.get(clip.id), clip.freefallPackets);
    const section = pilotResults(pilots, s.audio);
    const picture = readFileSync("results/sine.jpg");
    assert.equal(
      createHash("sha256").update(picture).digest("hex"),
      pilots.sineScreenshot,
    );
    writeFileSync("out/sine.jpg", picture);
    writeFileSync("out/pilots.json", JSON.stringify(pilots));
    const meta = JSON.parse(read("reports/metadata.json"));
    const evidence = readFileSync("results/standalone.json");
    const { reportBase } = meta.reports["miniwob-standalone"];
    assert(
      /^https:\/\/[a-f0-9]{8}\.lexmount-ostone-reports\.pages\.dev\/$/.test(
        reportBase,
      ),
    );
    const edition = projectStudy(evidence, meta, reportBase);
    const clicks = readFileSync("results/actions.json");
    const actionReport = actionSection(clicks, meta);
    const guest = readFileSync("results/navigation.json");
    const navigation = navigationSection(guest, meta);
    const home = homepage(
      s,
      edition,
      bindReports(
        read("home.html")
          .replace("__PILOTS__", section)
          .replace("__NAVIGATION__", navigation)
          .replace("__INTERRUPTIONS__", actionReport),
        meta,
      ),
    );
    writeFileSync("out/navigation.json", guest);
    writeFileSync("out/actions.json", clicks);
    writeFileSync("out/standalone.json", evidence);
    writeFileSync("out/index.html", home);
  }
  writeFileSync(
    process.argv[3] || "out/archive.html",
    render(s, read("index.html"), read("report.js")),
  );
}
