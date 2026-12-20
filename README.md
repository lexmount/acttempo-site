# ActTempo Site

**Real-time computer agent benchmarks**

[![CI](https://github.com/lexmount/acttempo-site/actions/workflows/check.yml/badge.svg)](https://github.com/lexmount/acttempo-site/actions/workflows/check.yml)
[![License](https://img.shields.io/badge/code-Apache--2.0-51735b)](LICENSE)
[![Reports](https://img.shields.io/badge/Reports-ActTempo-51735b)](https://lexmount-acttempo.pages.dev/)

ActTempo compares desktop agents on browser tasks and spoken interruptions. The [leaderboard](https://lexmount-acttempo.pages.dev/) links to English and Chinese reports on Yours. [Earlier diagnostics](https://lexmount-acttempo.pages.dev/archive) remain available separately.

## Local preview

Use Node.js 22.13 or newer and Chrome. For reports served under `/studies/`, set `ACTTEMPO_PYTHON` to the Python interpreter with the ActTempo controller installed. The default is `../acttempo/.venv/controller/bin/python`. The build verifies each evidence file and renders both languages locally.

```sh
npm ci
npm test
npm run build
PLAYWRIGHT_CHANNEL=chrome npm run test:browser
node scripts/serve-browser-tests.mjs
```

Open http://127.0.0.1:4173. The static export is in `web/out/`.

## For agents

[Run an evaluation](https://github.com/lexmount/acttempo) or [prepare a result submission](.agents/skills/submit-acttempo-result/SKILL.md). The build checks the SHA-256 of both evidence files against the bilingual report metadata before computing the leaderboard. Each MiniWoB++ task contributes one trial per input mode. Each Cekura clip contributes one event.

## Frontend

The dashboard, charts and static export use [Webstone Site at 9126055](https://github.com/lexmount/webstone-site/tree/912605545dc742a25a5e6014518655988bf795da). ActTempo supplies its own catalog, result adapters, report links and translations.


## Cloudflare Pages

Build from a clean release checkout. After Yours verifies both languages for
all five studies, export their metadata with
`python -m acttempo.release metadata both STATE`. Keep credentials and private
publication state outside the checkout.

```sh
node scripts/publications.mjs ../mac-desktop.json ../fdb-action.json ../fdb-acoustic.json ../actions.json ../standalone.json
npm run build
```

The release build links to Yours. Local builds render the same evidence from
the ActTempo checkout. Deploy `web/out` to the `lexmount-acttempo` Pages project.
