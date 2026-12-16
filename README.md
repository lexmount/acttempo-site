# OSStone Site

Explore English-language computer-use evaluations from [OSStone](https://github.com/lexmount/osstone). Compare inputs, open a task to inspect its events, or follow a recording back to its source. Every view has a shareable URL.

## Local preview

Use Node.js 22 or newer. The report has no runtime dependencies.

```sh
node --test scripts/*.test.mjs
node scripts/build.mjs
python3 -m http.server 8080 --directory out
```

The build validates trial identities, paired instructions, sample counts, task-level scores and screenshot digests. Only the files under `out/` belong on Cloudflare Pages. The project name is `lexmount-osstone`.

## Evidence

The report separates local trials, vendor claims and third-party reproductions. The public index contains derived measurements, source links and screenshots of isolated test pages. Original corpus recordings and transcripts remain with their publishers. The report's Methods section describes the versions, trial budgets and scoring rules.

MiniWoB++ screenshots are covered by the MIT license reproduced in [NOTICE](NOTICE).
