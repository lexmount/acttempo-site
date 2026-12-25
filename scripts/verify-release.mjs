import assert from "node:assert/strict";
import {readFile} from "node:fs/promises";
import {setTimeout as delay} from "node:timers/promises";
import {fileURLToPath} from "node:url";

export function checkTag(tag) {
  assert.match(tag, /^v(?:0|[1-9]\d*)(?:\.(?:0|[1-9]\d*)){2}$/, "Expected vMAJOR.MINOR.PATCH");
}

export async function verify(origin, expected, request = fetch) {
  async function get(path) {
    const response = await request(new URL(path, origin), {cache:"no-store", signal:AbortSignal.timeout(20000)});
    assert.equal(response.status, 200, path);
    return response;
  }
  const [manifest, page, chinese, dashboard] = await Promise.all([
    get("/release.json"), get("/"), get("/zh"), get("/results/dashboard.json"),
  ]);
  const live = await manifest.json();
  assert.equal(live.release, expected.release);
  assert.equal(live.builtAt, expected.builtAt);
  assert.equal((await dashboard.json()).release, expected.release);
  assert((await page.text()).includes(expected.builtAt), "Stale homepage");
  assert((await chinese.text()).includes(expected.builtAt), "Stale Chinese homepage");
  assert.match(page.headers.get("cache-control") ?? "", /no-store/);
  assert.equal(page.headers.get("x-content-type-options"), "nosniff");
  assert.match(page.headers.get("content-security-policy") ?? "", /script-src 'self' 'sha256-/);
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  if (process.argv[2] === "--tag") {
    checkTag(process.env.RELEASE_TAG);
  } else {
    const expected = JSON.parse(await readFile("web/out/release.json"));
    // Pages can keep serving the old site from some servers for a while after the first new response.
    // Wait for a steady run of new responses, so the browser tests never meet the previous version.
    for (let attempt = 1, steady = 0; steady < 6; attempt++) {
      try {
        await verify(process.env.SITE_ORIGIN, expected);
        steady++;
      } catch (error) {
        if (attempt >= 36) throw error;
        steady = 0;
      }
      if (steady < 6) await delay(5000);
    }
  }
}
