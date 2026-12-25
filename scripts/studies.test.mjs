import {counts as expected} from "../tests/publication-v1.mjs";
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {loadStudies,validateCatalog} from './prepare-data.mjs';

test('Every leaderboard entry retains its measured products and denominators',async()=>{
  const catalog=JSON.parse(await readFile('benchmarks/catalog.json'));
  const metadata=JSON.parse(await readFile('reports/metadata.json'));
  validateCatalog(catalog);
  const studies=await loadStudies('results',catalog,metadata);
  assert.deepEqual(studies.map(x=>x.report.id),['miniwob-standalone','cekura-action','fdb-action','mac-desktop','fdb-acoustic','game-bench','osworld-v21']);
  const counts=studies.map(x=>x.report.benchmarks[0].providers.map(p=>
    Object.values(p.counts).map(c=>[c.count,c.total])));
  assert.deepEqual(counts,expected);
  const games = studies.find(s=>s.report.id==="game-bench").report.benchmarks[0].providers;
  assert.deepEqual(games.map(p=>[p.id,p.scores.overall,p.scores.points]),[["skydive",72,73.4],["freefall",6,11.2],["glide",28,37.2]]);
  assert.equal(catalog.benchmarks.find(item=>item.id==='cekura').pending,undefined);
  assert.equal(studies[1].report.performance.glide.times.switch.n,35);
  assert.equal(studies[2].report.performance.glide.times.switch.n,326);
  assert(catalog.benchmarks.every(item=>item.pending===undefined));
  const audio=catalog.benchmarks.find(item=>item.id==='full-duplex-audio');
  for(const pending of [['skydive'],['unknown'],'glide']) {
    audio.pending=pending;
    await assert.rejects(loadStudies('results',catalog,metadata),/pending product/);
  }
  audio.pending=['glide'];
  await loadStudies('results',catalog,metadata);
  delete audio.pending;
  metadata.reports['cekura-action'].evidenceSha256='0'.repeat(64);
  await assert.rejects(loadStudies('results',catalog,metadata));
});

test('Malformed catalogs and unknown studies fail before importing evidence',async()=>{
  for(const value of [null,[],42]) assert.throws(()=>validateCatalog(value),/Invalid benchmark catalog/);
  await assert.rejects(loadStudies('results',{benchmarks:[{id:'unknown'}]},{}),/No study importer for unknown/);
});

test("Playback data follows replacement evidence and never inherits prior observations", async t => {
  const {mkdtemp, copyFile, rm, writeFile} = await import("node:fs/promises");
  const {tmpdir} = await import("node:os");
  const {join} = await import("node:path");
  const {createHash} = await import("node:crypto");
  const {studies} = await import("./studies.mjs");
  const dir = await mkdtemp(join(tmpdir(), "studies-"));
  t.after(() => rm(dir, {recursive:true, force:true}));
  const catalog = JSON.parse(await readFile("benchmarks/catalog.json"));
  const metadata = JSON.parse(await readFile("reports/metadata.json"));
  for (const {source,file} of studies) {
    if (metadata.reports[source]) await copyFile(join("results",file), join(dir,file));
  }
  const file = join(dir,"fdb-acoustic.json");
  const input = JSON.parse(await readFile(file));
  for (const row of input.rows) {
    row.sky_active = true;
    row.free_active = false;
    row.status = "no verified overlap";
    row.stop_ms = row.signal_ms = null;
  }
  const raw = JSON.stringify(input);
  await writeFile(file, raw);
  metadata.reports["fdb-acoustic"].evidenceSha256 = createHash("sha256").update(raw).digest("hex");
  const {report} = (await loadStudies(dir,catalog,metadata)).find(s=>s.report.id==="fdb-acoustic");
  assert.equal(report.observation, null);
  assert.equal(report.performance.skydive.detected,400);
  assert.equal(report.performance.freefall.detected,0);
  assert.equal(report.performance.freefall.times.silence.medianMs,null);
  assert.deepEqual(report.benchmarks[0].providers[1].counts.v1_5,{count:0,total:200});
  assert.deepEqual(report.benchmarks[0].providers[1].counts.v1_0,{count:0,total:200});
  assert.doesNotMatch(JSON.stringify(report), /399 clips|248 verified|lighthouse/);
});

test("OSWorld preserves partial credit separately from full completions", async t => {
  const {mkdtemp, rm, writeFile} = await import("node:fs/promises");
  const {tmpdir} = await import("node:os");
  const {join} = await import("node:path");
  const {createHash} = await import("node:crypto");
  const dir = await mkdtemp(join(tmpdir(), "osworld-"));
  t.after(() => rm(dir, {recursive:true, force:true}));
  const trial = {actions:1, first_ms:400, elapsed_ms:3400, status:"finish"};
  const rows = Array.from({length:108}, (_, i) => ({
    id: String(i+1).padStart(3,"0"),
    skydive: {...trial, model:"1002633", score:i<54 ? 0.25 : 1},
    freefall: {...trial, model:"gpt-6-luna", max_tokens:16384, score:0},
  }));
  const raw = JSON.stringify({edition:"osworld-v2.1",rows});
  await writeFile(join(dir,"osworld-v21.json"),raw);
  const metadata = {reports:{"osworld-v21":{
    version:"v1.0.0", benchmarkIds:["osworld"], urls:{en:"example"},
    evidenceSha256:createHash("sha256").update(raw).digest("hex")
  }}};
  const catalog = {methods:[{id:"skydive"},{id:"freefall"}],benchmarks:[{
    id:"osworld", reportUrl:"example",definitions:[{metrics:[{id:"overall"},{id:"full-credit"}]}]
  }]};
  const [{report}] = await loadStudies(dir,catalog,metadata);
  const [sky, free] = report.benchmarks[0].providers;
  assert.equal(sky.scores.overall,62.5);
  assert.equal(sky.scores["full-credit"],50);
  assert.equal(sky.passed,54);
  assert.equal(free.scores.overall,0);
  assert.equal(report.performance.skydive.times.session.n,108);
});
