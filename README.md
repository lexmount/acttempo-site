# OStone Site

**Benchmarking how AI agents see, hear, and act.**

[![CI](https://github.com/lexmount/ostone-site/actions/workflows/check.yml/badge.svg)](https://github.com/lexmount/ostone-site/actions/workflows/check.yml)
[![License](https://img.shields.io/badge/code-Apache--2.0-51735b)](LICENSE)
[![Reports](https://img.shields.io/badge/Reports-OStone-51735b)](https://lexmount-ostone.pages.dev/)

The website lists computer use results and links to standalone English and Chinese reports.
The [MiniWoB++ report](https://yours.lexmount.cn/artifact-site/s/SAbC8K40l2OR) includes the task explorer, scoring rules and paired observations.
The [diagnostic archive](https://lexmount-ostone.pages.dev/archive) preserves original trials before retries.

`home.html` renders the leaderboard from `results/miniwob.json`, a projection of the report's
`paired.json` records. Keep id, arm, sky, free and done. Set retried when retry differs from
`none`. The build verifies the original browser grades and rejects changes to unaffected trials.

[Evaluation code](https://github.com/lexmount/ostone) · [Benchmark coverage](https://lexmount-ostone.pages.dev/#pilots) · [Webstone browser evaluations](https://webstone.lexmount.io/)

## Local preview

Use Node.js 22 or newer. The report has no runtime dependencies.

```sh
node --test scripts/*.test.mjs
node scripts/build.mjs
python3 -m http.server 8080 --directory out
```

The build validates trial identities, paired instructions, sample counts, task-level scores and screenshot digests. Only the files under `out/` belong on Cloudflare Pages. The project name is `lexmount-ostone`.

## Evidence

The archive separates local trials, vendor claims and third-party reproductions. The public index contains derived measurements, source links and screenshots of isolated test pages. Original corpus recordings and transcripts remain with their publishers. The report's Methods section describes the versions, trial budgets and scoring rules.

MiniWoB++ screenshots are covered by the MIT license reproduced in [NOTICE](NOTICE).

The benchmark coverage view separates product runs, component diagnostics and
outside results. The 11 routes use the
[OStone diagnostic template](https://github.com/lexmount/ostone/blob/32e58270e91fa9160ca85b8fdd9dd9070dc1fee6/ostone/report.py).
The public speech index excludes the long-form scripts and transcripts.
The Webstone base template defines the page roles and permitted slots.

## Publishing

Deploy the validated `out/` directory to [lexmount-ostone.pages.dev](https://lexmount-ostone.pages.dev/). The custom domain `ostone.lexmount.io` uses a DNS-only CNAME from `ostone` to `lexmount-ostone.pages.dev`. Check the Pages domain status and HTTPS certificate before switching public links.
