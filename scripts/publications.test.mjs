import test from "node:test";
import assert from "node:assert/strict";
import {readFile} from "node:fs/promises";
import {applyPublications} from "./publications.mjs";
import {loadStudies} from "./prepare-data.mjs";

test("Publishing requires both languages for all reports and unchanged results",async()=>{
  const catalog=JSON.parse(await readFile("benchmarks/catalog.json"));
  const metadata=JSON.parse(await readFile("reports/metadata.json"));
  const entries={};
  for(const id of ["mac-desktop","fdb-action","fdb-acoustic","miniwob-standalone","cekura-action","game-bench","osworld-v21"]){
    const base="https://yours.lexmount.cn/artifact-site/"+(id==="osworld-v21"?"v":"s")+"/"+id;
    entries[id]={...metadata.reports[id],urls:{en:base+"en",zh:base+"zh"},versions:{en:"v1",zh:"v2"}};
  }
  for(const bad of [...[true, {}, " "].map(en=>({versions:{en,zh:"v2"}})),{urls:{en:entries["fdb-action"].urls.en}},{evidenceSha256:"bad"},{urls:entries["mac-desktop"].urls}]){
    const inputs=structuredClone(entries);
    Object.assign(inputs["fdb-action"],bad);
    const before = structuredClone({catalog,metadata});
    assert.throws(()=>applyPublications(catalog,metadata,inputs));
    assert.deepEqual({catalog,metadata},before);
  }
  const beforePublication=await loadStudies("results",catalog,metadata);
  applyPublications(catalog,metadata,entries);
  const studies=await loadStudies("results",catalog,metadata);
  const results=({report})=>({id:report.id,version:report.version,benchmarks:report.benchmarks.map(({id,providers,taskCount})=>({id,providers,taskCount}))});
  assert.deepEqual(studies.map(results),beforePublication.map(results));
  assert.equal(studies.length,7);
  assert(studies.every(s=>s.report.source.url.startsWith("https://yours.lexmount.cn/")));
});

test("Recording downloads show the actual row count",async()=>{
  const catalog=JSON.parse(await readFile("benchmarks/catalog.json"));
  const downloads=catalog.benchmarks.filter(b=>b.recordings);
  assert.deepEqual(downloads.map(b=>b.id).sort(),["cekura","full-duplex-audio"]);
  for(const {recordings} of downloads){
    const csv=await readFile("web/public"+recordings.url,"utf8");
    assert.equal(csv.trim().split("\n").length-1,recordings.count);
  }
});

test("A stale release can retry after a failed refresh",async()=>{
  const {shouldReloadRelease}=await import("../web/lib/release.ts");
  const old="a".repeat(64), next="b".repeat(64);
  assert.equal(shouldReloadRelease(old,next,next+":100",101),false);
  assert.equal(shouldReloadRelease(old,next,next+":100",60100),true);
  assert.equal(shouldReloadRelease(next,next,null),false);
});
