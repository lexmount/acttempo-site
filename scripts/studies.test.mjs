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
  assert.deepEqual(counts,[
    [[[226,260],[112,130],[114,130]],[[164,260],[88,130],[76,130]]],
    [[[74,84],[30,39],[44,45]],[[57,84],[22,39],[35,45]]],
    [[[475,498],[382,400],[93,98]],[[375,498],[287,400],[88,98]]],
    [[[128,168],[33,37],[23,29],[22,29],[10,16],[9,13],[8,12],[19,24],[4,8]],
     [[22,168],[5,37],[4,29],[4,29],[0,16],[0,13],[2,12],[6,24],[1,8]]],
    [[[0,400],[0,200],[0,200]],[[399,400],[199,200],[200,200]]],
  ]);
  metadata.reports['cekura-action'].evidenceSha256='0'.repeat(64);
  await assert.rejects(loadStudies('results',catalog,metadata));
});

test('Malformed catalogs and unknown studies fail before importing evidence',async()=>{
  for(const value of [null,[],42]) assert.throws(()=>validateCatalog(value),/Invalid benchmark catalog/);
  await assert.rejects(loadStudies('results',{benchmarks:[{id:'unknown'}]},{}),/No study importer for unknown/);
});
