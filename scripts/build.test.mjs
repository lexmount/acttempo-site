import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { validate, render } from "./build.mjs";
const study = () => JSON.parse(readFileSync("results/study.json", "utf8"));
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
