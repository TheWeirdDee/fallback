# Evidence index

Everything here is real output from a command or test run on this machine (Windows 11, Node 24). Environment is stated for each item. Nothing is hand-written except this index and the `*.md` reviews.

| Path | What | Environment |
|---|---|---|
| `PHASE0-GO-NO-GO.md` | Protocol feasibility decision and findings | mainnet reads + fork |
| `chain/phase0-live-read-*.json`, `chain/raw/` | Live read + independent SHA-256 of a third-party site | **X Layer mainnet (read-only)** |
| `chain/tapekit-kernel-vendored.sha256` | Integrity list of the vendored kernel | — |
| `fork/phase0-fork-cycle-*.json`, `fork/anvil-*.log` | Full write path with real bytecode | **local fork (not mainnet)** |
| `verification/final-run.log` | Final recorded run of vendor check, typecheck, lint, unit, integration, build, E2E | fork for integration/E2E |
| `verification/unit-results.json`, `integration-results.json`, `e2e-results.json` | Machine-readable test reports | same |
| `verification/*attempt*` | Earlier failed attempts, kept (one caused by a network outage; one found an ESLint peer conflict) | — |
| `verification/cleanroom.log` | Install and gates in a scratch copy | — |
| `accessibility/axe-*.json` | One axe scan per file (45) | desktop Chrome |
| `accessibility/MANUAL-REVIEW.md` | What was and was not checked | — |
| `frontend/*.png` | Screenshots per screen and viewport (320–1440) | fork stack |
| `claims.json` | Claim → artifact mapping; `notClaimed` list | — |
| `user/` | **Empty on purpose**: no user testing has been done | — |
| `performance/` | **Empty on purpose**: no benchmark has been run | — |
