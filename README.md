# LiveStage · Website

**Can an agent work and listen at the same time?**

[![CI](https://github.com/lexmount/livestage-site/actions/workflows/check.yml/badge.svg)](https://github.com/lexmount/livestage-site/actions/workflows/check.yml)
[![License](https://img.shields.io/badge/code-Apache--2.0-51735b)](LICENSE)
[![Reports](https://img.shields.io/badge/Reports-LiveStage-51735b)](https://livestage.lexmount.io/)

LiveStage benchmarks real-time computer-use agents. We test whether they finish tasks, stop when you say “wait” and keep going when you say “mm-hm”.

The [leaderboard](https://livestage.lexmount.io/) compares Skydive and Freefall on browser tasks, macOS apps and voice interactions. Each study links to reports in English and Chinese. [Earlier diagnostics](https://livestage.lexmount.io/archive) remain available separately.

[Contribute](CONTRIBUTING.md) · [Security](SECURITY.md) · [Third-party notices](NOTICE) · [Cite LiveStage](https://github.com/lexmount/livestage#cite-livestage)

## Local preview

Use Node.js 22.13 or newer and Chrome. For local rendering, [install LiveStage](https://github.com/lexmount/livestage#reproduce-the-published-comparison) in the adjacent checkout. For reports served under `/studies/`, set `LIVESTAGE_PYTHON` to the Python interpreter with the LiveStage controller installed. The default is `../livestage/.venv/controller/bin/python`. The build verifies each evidence file and renders both languages locally.

```sh
npm ci
npm test
npm run build
PLAYWRIGHT_CHANNEL=chrome npm run test:browser
node scripts/serve-browser-tests.mjs
```

Open http://127.0.0.1:4173. The static export is in `web/out/`.

## For agents

[Run an evaluation](https://github.com/lexmount/livestage) or [prepare a result submission](.agents/skills/submit-livestage-result/SKILL.md). The build checks the SHA-256 of both evidence files against the bilingual report metadata before computing the leaderboard. Each MiniWoB++ task contributes one trial per input mode. Each Cekura clip contributes one event.

## Frontend

The dashboard, charts and static export use [Webstone Site at 9126055](https://github.com/lexmount/webstone-site/tree/912605545dc742a25a5e6014518655988bf795da). LiveStage supplies its own catalog, result adapters, report links and translations.


## Cloudflare Pages

Build from a clean release checkout. After Yours verifies both languages for
all five studies, export their metadata with
`python -m livestage.release metadata both STATE`. Keep credentials and private
publication state outside the checkout.

```sh
node scripts/publications.mjs ../mac-desktop.json ../fdb-action.json ../fdb-acoustic.json ../actions.json ../standalone.json
npm run build
```

The release build links to Yours. Local builds render the same evidence from
the LiveStage checkout. Deploy `web/out` to the `lexmount-livestage` Pages project.
