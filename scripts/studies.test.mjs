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
  assert.deepEqual(studies.map(x=>x.report.id),['miniwob-standalone','cekura-action','fdb-action','mac-desktop','fdb-acoustic','game-bench']);
  const counts=studies.map(x=>x.report.benchmarks[0].providers.map(p=>
    Object.values(p.counts).map(c=>[c.count,c.total])));
  assert.deepEqual(counts,expected);
  const [game] = studies.at(-1).report.benchmarks[0].providers;
  assert.equal(game.id,"skydive");
  assert.equal(game.scores.points,73.4);
  assert.equal(game.scores.overall,72);
  const cekura=catalog.benchmarks.find(item=>item.id==='cekura');
  assert.deepEqual(cekura.pending,['glide']);
  assert(!studies[1].report.benchmarks[0].providers.some(p=>p.id==='glide'));
  for(const pending of [['skydive'],['unknown'],'glide']) {
    cekura.pending=pending;
    await assert.rejects(loadStudies('results',catalog,metadata),/pending product/);
  }
  cekura.pending=['glide'];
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
  for (const {file} of studies) await copyFile(join("results",file), join(dir,file));
  const catalog = JSON.parse(await readFile("benchmarks/catalog.json"));
  const metadata = JSON.parse(await readFile("reports/metadata.json"));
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
