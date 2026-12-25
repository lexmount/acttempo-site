import { execFileSync } from "node:child_process";
import { studies } from "./studies.mjs";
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

async function main() {
  const root = new URL("../web/out/", import.meta.url);
  // Keep existing evidence links and the diagnostic archive available.
  for (const file of ["archive.html", "pilots.json", "screens", "sine.jpg", "actions.json", "standalone.json", "navigation.json"]) {
    await cp(new URL("../out/" + file, import.meta.url), new URL(file, root), { recursive: true });
  }
  const metadata = JSON.parse(await readFile(new URL("../reports/metadata.json", import.meta.url), "utf8"));
  for (const [id, report] of Object.entries(metadata.reports)) {
    if (!report.version) continue;
    assert.match(id, /^[a-z][a-z0-9-]*$/);
    for (const lang of ["en", "zh"]) {
      const url = report.urls[lang];
      if (url !== `/studies/${id}/${lang}/index.html`)
        assert.match(url, /^https:\/\/yours\.lexmount\.cn\/artifact-site\/[sv]\/[A-Za-z0-9_-]+$/);
    }
    const study = studies.find(item=>item.source===id);
    assert(study);
    const source = fileURLToPath(new URL(`../results/${study.file}`, import.meta.url));
    assert.equal(createHash("sha256").update(await readFile(source)).digest("hex"), report.evidenceSha256);
    const python = process.env.LIVESTAGE_PYTHON ?? fileURLToPath(new URL("../../livestage/.venv/controller/bin/python", import.meta.url));
    execFileSync(python, ["-I", "-m", "livestage.cli", "report", source, fileURLToPath(new URL("studies/" + id, root))], {stdio:"inherit"});
  }
  // On Yours the report's LiveStage link opens its own overview. Here it leads back to this site.
  const sections = {Overview:"概览", "Task explorer":"逐题对比", Findings:"结果分析", Dataset:"题库", Methods:"方法", Audit:"评分核查", Reproduce:"复算", Editions:"版本"};
  for (const study of studies) for (const lang of ["en", "zh"]) {
    const folder = new URL(`studies/${study.source}/${lang}/`, root);
    for (const file of (await readdir(folder)).filter(name => name.endsWith(".html"))) {
      const html = await readFile(new URL(file, folder), "utf8");
      const brand = '<a class="shell-brand" href="index.html">LiveStage</a>';
      assert(html.includes(brand), `${study.source}/${lang}/${file}`);
      let page = html.replace(brand, `<a class="shell-brand" href="${lang === "zh" ? "/zh" : "/"}">← LiveStage</a>`);
      if (lang === "zh") page = page.replace(/<title>([^<·]+?) · /, (title, name) => sections[name] ? `<title>${sections[name]} · ` : title);
      await writeFile(new URL(file, folder), page);
    }
  }
  // The root layout serves both languages. Name the right one in the Chinese copies.
  for (const file of ["zh.html", "zh/versioning.html"]) {
    const html = await readFile(new URL(file, root), "utf8");
    assert(html.includes('<html lang="en"'), file);
    await writeFile(new URL(file, root), html.replace('<html lang="en"', '<html lang="zh"'));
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
