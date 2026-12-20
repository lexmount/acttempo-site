import {counts as expected} from "../tests/publication-v1.mjs";
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {loadStudies,validateCatalog} from './prepare-data.mjs';

test('Only paired studies enter the leaderboard and every denominator is retained',async()=>{
  const catalog=JSON.parse(await readFile('benchmarks/catalog.json'));
  const metadata=JSON.parse(await readFile('reports/metadata.json'));
  validateCatalog(catalog);
  const studies=await loadStudies('results',catalog,metadata);
  assert.deepEqual(studies.map(x=>x.report.id),['miniwob-standalone','cekura-action','fdb-action','mac-desktop','fdb-acoustic']);
  const counts=studies.map(x=>x.report.benchmarks[0].providers.map(p=>
    Object.values(p.counts).map(c=>[c.count,c.total])));
  assert.deepEqual(counts,expected);
  metadata.reports['cekura-action'].evidenceSha256='0'.repeat(64);
  await assert.rejects(loadStudies('results',catalog,metadata));
});

test('Malformed catalogs and unknown studies fail before importing evidence',async()=>{
  for(const value of [null,[],42]) assert.throws(()=>validateCatalog(value),/Invalid benchmark catalog/);
  await assert.rejects(loadStudies('results',{benchmarks:[{id:'unknown'}]},{}),/No study importer for unknown/);
});
