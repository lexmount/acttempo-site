import test from "node:test";
import assert from "node:assert/strict";
import {readFile} from "node:fs/promises";
import {applyPublications} from "./publications.mjs";
import {loadStudies} from "./prepare-data.mjs";

test("Publishing requires both languages for all three reports and unchanged results",async()=>{
  const catalog=JSON.parse(await readFile("benchmarks/catalog.json"));
  const metadata=JSON.parse(await readFile("reports/metadata.json"));
  const entries={};
  for(const id of ["mac-desktop","fdb-action","fdb-acoustic"]){
    const base="https://yours.lexmount.cn/artifact-site/s/"+id;
    entries[id]={...metadata.reports[id],urls:{en:base+"en",zh:base+"zh"},versions:{en:"v1",zh:"v2"}};
  }
  for(const bad of [{urls:{en:entries["fdb-action"].urls.en}},{evidenceSha256:"bad"},{urls:entries["mac-desktop"].urls}]){
    const inputs=structuredClone(entries);
    Object.assign(inputs["fdb-action"],bad);
    assert.throws(()=>applyPublications(catalog,metadata,inputs));
    assert.match(metadata.reports["mac-desktop"].urls.en,/^\/studies\//);
  }
  applyPublications(catalog,metadata,entries);
  const studies=await loadStudies("results",catalog,metadata);
  assert.equal(studies.length,5);
  assert(studies.every(s=>s.report.source.url.startsWith("https://yours.lexmount.cn/")));
});
