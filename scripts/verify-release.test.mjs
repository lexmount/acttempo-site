import assert from "node:assert/strict";
import test from "node:test";
import {checkTag,verify} from "./verify-release.mjs";

test("Release tags carry three canonical numbers",()=>{
  for (const tag of ["v0.1.0","v1.27.10"]) checkTag(tag);
  for (const tag of ["v1","v01.2.3","1.2.3","v1.0.1-beta","v1.0.0\n"]) assert.throws(()=>checkTag(tag));
});

test("A current manifest cannot hide a stale dashboard or cached HTML",async()=>{
  const release = {release:"expected", builtAt:"today"};
  const page = text => new Response(text,{headers:{
    "content-security-policy":"script-src 'self' 'sha256-test'",
    "cache-control":"no-store", "x-content-type-options":"nosniff",
  }});
  const run = (html, data, zh = html) => verify("https://site.example", release, async url =>
    url.pathname === "/" ? page(html) : url.pathname === "/zh" ? page(zh) : Response.json(url.pathname === "/release.json" ? release : data));
  await run("today", release);
  await assert.rejects(run("today", {release:"yesterday"}));
  await assert.rejects(run("yesterday", release));
  await assert.rejects(run("today", release, "yesterday"));
});
