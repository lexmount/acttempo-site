import { execFileSync } from "node:child_process";
import { parse } from "parse5";
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { cp, readdir, readFile, writeFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";

export function inlineScriptHashes(html) {
  const stack = [parse(html)];
  const hashes = [];
  while (stack.length) {
    const node = stack.pop();
    if (node.tagName === "script" && node.namespaceURI === "http://www.w3.org/1999/xhtml" && !node.attrs.some(attr => attr.name === "src")) {
      const content = (node.childNodes ?? []).map(child => child.value ?? "").join("");
      if (content.trim()) hashes.push(`'sha256-${createHash("sha256").update(content).digest("base64")}'`);
    }
    stack.push(...(node.childNodes ?? []));
  }
  return hashes;
}

export function assertScriptPolicy(policy, expectedPolicy, html) {
  function directives(value) {
    const result = new Map();
    for (const part of value.split(";").filter(part => part.trim())) {
      const [directive, ...sources] = part.trim().split(/\s+/);
      const name = directive.toLowerCase();
      assert.ok(!result.has(name), "Duplicate CSP directive: " + name);
      result.set(name, sources);
    }
    return result;
  }
  const actual = directives(policy), expected = directives(expectedPolicy);
  const sources = actual.get("script-src") ?? [];
  assert.ok(sources.length > 0, "Missing script-src policy");
  assert.ok(sources.every(source => source === "'self'" || source === "https://cloud.umami.is/script.js" || /^'sha256-[A-Za-z0-9+/]{43}='$/.test(source)), "Unexpected script source");
  assert.ok(!actual.has("script-src-elem") && !actual.has("script-src-attr"), "Unexpected script policy override");
  assert.deepEqual(new Set(sources), new Set(expected.get("script-src")), "Published script sources must match the build policy");
  for (const hash of inlineScriptHashes(html)) assert.ok(sources.includes(hash), "Published policy must authorize every inline script");
}

async function main() {
  const root = new URL("../web/out/", import.meta.url);
  // Keep existing evidence links and the diagnostic archive available.
  for (const file of ["archive.html", "pilots.json", "screens", "sine.jpg", "actions.json", "standalone.json", "navigation.json"]) {
    await cp(new URL("../out/" + file, import.meta.url), new URL(file, root), { recursive: true });
  }
  const metadata = JSON.parse(await readFile(new URL("../reports/metadata.json", import.meta.url), "utf8"));
  for (const [id, report] of Object.entries(metadata.reports)) {
    if (!report.urls?.en?.startsWith("/studies/")) continue;
    assert.match(id, /^[a-z-]+$/);
    for (const lang of ["en", "zh"]) assert.equal(report.urls[lang], `/studies/${id}/${lang}/index.html`);
    const source = fileURLToPath(new URL(`../results/${id}.json`, import.meta.url));
    assert.equal(createHash("sha256").update(await readFile(source)).digest("hex"), report.evidenceSha256);
    const python = process.env.OSTONE_PYTHON ?? fileURLToPath(new URL("../../ostone/.venv/controller/bin/python", import.meta.url));
    execFileSync(python, ["-I", "-m", "ostone.paired", source, fileURLToPath(new URL("studies/" + id, root))], {stdio:"inherit"});
  }
  const files = await readdir(root, { recursive: true });
  const hashes = new Set();
  for (const file of files.filter(file => file.endsWith(".html"))) {
    for (const hash of inlineScriptHashes(await readFile(new URL(file, root), "utf8"))) hashes.add(hash);
  }
  const headers = await readFile(new URL("_headers", root), "utf8");
  const secured = headers.replace("script-src 'self'", `script-src 'self' ${[...hashes].join(" ")}`);
  if (!hashes.size || secured === headers) throw new Error("Static export script policy could not be generated");
  if (secured.split("\n").some(line => line.length > 2000)) throw new Error("Pages header exceeds its 2000-character limit");
  await writeFile(new URL("_headers", root), secured);
  console.log(`Secured ${hashes.size} inline scripts in the static export.`);
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) await main();
