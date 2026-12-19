import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {loadStudies,validateCatalog} from './prepare-data.mjs';

test('Only paired studies enter the leaderboard and every denominator is retained',async()=>{
  const catalog=JSON.parse(await readFile('benchmarks/catalog.json'));
  const metadata=JSON.parse(await readFile('reports/metadata.json'));
  validateCatalog(catalog);
  const studies=await loadStudies('results',catalog,metadata);
  assert.deepEqual(studies.map(x=>x.report.id),['miniwob-standalone','cekura-action']);
  const counts=studies.map(x=>x.report.benchmarks[0].providers.map(p=>
    Object.values(p.counts).map(c=>[c.count,c.total])));
  assert.deepEqual(counts,[
    [[[226,260],[112,130],[114,130]],[[164,260],[88,130],[76,130]]],
    [[[74,84],[30,39],[44,45]],[[57,84],[22,39],[35,45]]]
  ]);
  metadata.reports['cekura-action'].evidenceSha256='0'.repeat(64);
  await assert.rejects(loadStudies('results',catalog,metadata));
});
