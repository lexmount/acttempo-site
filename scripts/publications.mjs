// Bind a disposable release checkout to the bilingual receipts from livestage.release.
import assert from "node:assert/strict";
import { readFile, writeFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import { loadStudies } from "./prepare-data.mjs";

export function applyPublications(catalog, metadata, publications) {
  const ids = Object.keys(metadata.reports).filter(id=>metadata.reports[id].version);
  const urls = new Set();
  for (const id of ids) {
    const current = metadata.reports[id];
    const next = publications[id];
    assert(current?.evidenceSha256 && next?.evidenceSha256 === current.evidenceSha256, id);
    assert.deepEqual(next.benchmarkIds, current.benchmarkIds);
    const info = catalog.benchmarks.find(b => b.id === current.benchmarkIds[0]);
    assert.equal(info.reportUrl, current.urls.en);
    for (const lang of ["en", "zh"]) {
      const url = next.urls[lang];
      assert.match(url, /^https:\/\/yours\.lexmount\.cn\/artifact-site\/[sv]\/[A-Za-z0-9_-]+$/);
      assert(typeof next.versions?.[lang] === "string" && next.versions[lang].trim() && !urls.has(url));
      urls.add(url);
    }
  }
  for (const id of ids) {
    const next = publications[id];
    catalog.benchmarks.find(b => b.id === next.benchmarkIds[0]).reportUrl = next.urls.en;
    Object.assign(metadata.reports[id], {urls: next.urls, versions: next.versions});
  }
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const read = async file => JSON.parse(await readFile(file, "utf8"));
  const catalog = await read("benchmarks/catalog.json");
  const metadata = await read("reports/metadata.json");
  const publications = {};
  for (const file of process.argv.slice(2)) Object.assign(publications, (await read(file)).reports);
  applyPublications(catalog, metadata, publications);
  await loadStudies("results", catalog, metadata);
  await writeFile("benchmarks/catalog.json", JSON.stringify(catalog, null, 2) + "\n");
  await writeFile("reports/metadata.json", JSON.stringify(metadata, null, 2) + "\n");
}
