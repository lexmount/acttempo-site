---
name: submit-livearena-result
description: Prepare a paired LiveArena leaderboard submission from published benchmark evidence.
---

Read the benchmark definition in benchmarks/catalog.json. Check the product builds, input digests, task IDs, scoring rules and per-metric denominators against the released report. Keep every graded failure. Exclude interrupted captures until the runner has a valid replacement.

Link the published language editions in reports/metadata.json and bind the evidence with SHA-256. Use the existing study loader or add a loader and a denominator test for a new protocol. Keep recordings, credentials and private screen contents outside the submission.

Run npm ci, npm test, npm run build and npm run test:browser. Check the exported JSON and both language links before preparing the pull request.
