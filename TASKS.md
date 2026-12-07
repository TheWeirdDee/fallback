# TASKS

## 2026-12-07 CI fork lifecycle repair
- DONE (implementation and local validation): serialize integration files sharing FORK_PORT and await owned Anvil exit during teardown. Typecheck, lint, 219 unit tests and 23 local fork integration tests passed.
- DONE (GitHub integration): run 47920419312 passed the check job and integration step. E2E remains in progress; no new E2E pass claimed. Evidence: `evidence/verification/ci-fork-lifecycle-fix-2026-12-07.md`, `evidence/verification/ci-47920419312-status.json`.

Status legend: `NOT IMPLEMENTED` · `IN PROGRESS` · `DONE (evidence)` · `WAITING_FOR_HUMAN` · `BLOCKED`.
A task is DONE only with a linked artefact. Updated 2026-11-22. **Version control: none, by explicit owner rule (never commit/push; no `git init`).**
"fork" = local anvil fork of X Layer mainnet (chain id 196). Fork results are real contract bytecode but NOT mainnet and are always labelled so.

## Phase 0 — protocol feasibility
| Task | Status | Evidence |
|---|---|---|
| Inspect workspace; identify the "90 KB file" | DONE | It is `C:\Users\DELL\Downloads\QA Testing.zip` (unrelated marketplace QA suite), outside the workspace; untouched |
| Read full brief + PRD v3.0 + v2.0 | DONE | — |
| Pin TapeKit; read SPEC + TAP-10; vendor kernel | DONE | `packages/tapekit-kernel/PINNED.md`, `evidence/chain/tapekit-kernel-vendored.sha256`, `npm run check:vendor` |
| Chain id, bytecode, ERC-1967 implementation slots (live mainnet) | DONE | `evidence/chain/phase0-live-read-*.json` |
| Real MAINNET independent read + SHA-256 recompute (third-party site `2.2.0.tape`) | DONE | same + `evidence/chain/raw/` |
| Write path (mint → tape-out → open → activate → putFile/appendChunk) with real bytecode | DONE (fork) | `evidence/fork/phase0-fork-cycle-*.json` |
| **Real X Layer MAINNET publication by Fallback** | DONE | Release `1.0.0` on circuit `29.2.2.tape` (7 Dec 2026): published, independently verified MATCH, approved. Recovery link re-verified read-only (`evidence/chain/mainnet/verify-rel_76946110…json`) |
| Negative cases: wrong chain, RPC disagreement/timeout/outage, stale head, swapped implementation, tampered bytes/hash, missing/extra files, identity mismatch, not-opened, manifest tamper, reverted/pending/reorg classification | DONE (fork + unit) | `tests/integration/verify.test.ts` (22), `packages/chain/test/lifecycle.test.ts` |

## P0 product capabilities
| Requirement | Status | Evidence |
|---|---|---|
| Accept one static build (zip or folder) | DONE | `apps/operator/src/app/api/uploads`, E2E 2 |
| Validate paths, counts, sizes, types, prohibited content, secrets (reasons shown) | DONE | `packages/core/test/validate.test.ts`, E2E 3 |
| Deterministic manifest + canonical digest + release identity | DONE | `packages/core/test/release.test.ts`, `manifest-parse.test.ts`, `docs/architecture/MANIFEST-AND-TRUST.md` |
| Publish through TapeOut on X Layer with wallet signing, resumable, lifecycle-correct | DONE (fork + mainnet) | E2E 4; mainnet release 1.0.0 published and approved (7 Dec 2026) |
| Independent retrieval + recompute + compare, evidence captured | DONE (fork + mainnet read path) | integration, E2E 6/7 |
| Approval only after verification, bound to identity, replay-safe | DONE | unit + E2E 5/6/12 |
| Separate recovery URL; isolated sandboxed viewer; wallet-free visitor; partial/mismatch/unavailable/untrusted states | DONE (fork) | E2E 9/10/11a–h + forged-link specs |
| Recovery works with the operator origin unreachable; no cookies reach recovery origin | DONE | E2E 9 and cookie test |

## P1
| Item | Status | Evidence |
|---|---|---|
| Release history and supersession | DONE | E2E 12 |
| Controlled Recovery Drill (labelled test fixture) | DONE | E2E P1 drill |
| Exportable evidence report (JSON) | DONE | E2E evidence view |
| Copy-ready status note | DONE | E2E share |
| Basic origin comparison (controlled fixture) | DONE | drill |
| External uncoached testers (≥2) | WAITING_FOR_HUMAN | `docs/product/VALIDATION-PROTOCOLS.md` |
| Customer interviews (≥3) | WAITING_FOR_HUMAN | same |
| Signed-mirror comparison | WAITING_FOR_HUMAN | same |

## Quality gates (last fully-green run 2026-12-01; later runs kept alongside, including the cross-browser 2026-12-03 runs below)
| Gate | Status | Result |
|---|---|---|
| Vendored kernel integrity | DONE | 15/15 files match the recorded hashes |
| Typecheck (core, chain, ui, operator, recovery) | DONE | clean (re-run after the UX correction) |
| Lint (ESLint + jsx-a11y + react-hooks) and Prettier | DONE | clean |
| Unit tests | DONE | 184/184 (2026-12-01; includes `tests/unit/operator-hardening.test.ts` for audit findings 3, 4, 5) |
| Integration tests (real contract bytecode on an anvil fork) | DONE | 23/23 on 3 Dec 2026, including the new in-app circuit acquisition (find processor, quote, sign mint + tape-out, resolve the owned circuit, then open/activate offered) (`integration-2026-12-03.log`, D-029). Earlier: 22/22 (`integration-2026-12-01.log`, D-025) |
| Playwright E2E (public homepage + operator + visitor, fork stack) | DONE (chromium) · cross-browser NOT GREEN | Last known-green full run: chromium 51/51, 0 flaky, 0 skipped on 2026-12-01 (`e2e-results.json`, `e2e-hardening-2026-12-01.txt`). Cross-browser runs on 2026-12-03 (`e2e-results-{chromium,firefox,webkit}-2026-12-03.json`) did **not** pass: chromium 20 passed / 12 failed / 19 skipped, firefox 18 / 12 / 21, webkit 39 / 6 failed + 1 timed out / 5 skipped. Root causes (see D-030): (a) two stale copy assertions in `00-homepage.spec.ts` left over from the D-023 redesign (`#who` "web3 front-ends" and the recovery "could not be checked" wording) — fixed; (b) a Firefox crash under axe analysis and a WebKit skip-link focus quirk — harness/browser issues; (c) the visitor tests depend on the journey publish completing, which timed out on chromium ("review publication plan") and crashed on firefox, so most visitor failures are cascade, not independent regressions; (d) WebKit-only cookie/sandbox/supersession failures — not yet root-caused. A fresh green cross-browser run after these fixes has **not** been recorded |
| axe (WCAG 2.2 A/AA tags) on all main routes | DONE | 65 scan files, 0 violations of any impact, including the homepage with animations on after a full scroll (`evidence/accessibility/`) |
| Viewports 320/360/390/768/1024/1280/1440, no horizontal overflow, screenshots | DONE | 142 screenshots (`evidence/frontend/`) |
| Production builds of both apps | DONE | both build |
| Clean install in a scratch copy (plain `npm install`, no flags) | DONE | install, vendor check, typecheck, lint, 145 unit, both builds pass (`cleanroom.log`). The first attempt found a real ESLint peer-dependency conflict, fixed by pinning ESLint 9 (`cleanroom-attempt1-eslint-peer-conflict.log`) |
| Public homepage / recovery landing / sign-in reviewed by eye at 390 and 1440 px (full-page captures in `evidence/frontend/home-full-*`, `recovery-landing-*`, `operator-login-*`) | DONE | by the build agent, not by an uncoached user; the "stranger can follow it" test is still a human task |
| Screen-reader proxy audit (accessibility tree, names, landmarks, headings, Tab order) | DONE for public pages | 7 public pages, 0 flags (`evidence/verification/screen-reader-proxy-public.md`, tool `scripts/sr-audit.mjs`). Not a human session |
| Manual QA with a real screen reader (NVDA/Narrator/VoiceOver), real Safari, devices | NOT PERFORMED | needs a person (`evidence/accessibility/MANUAL-REVIEW.md`) |
| Linux install + CI `check` job | DONE locally | `npm ci`, vendor 15/15, typecheck, lint, 184 unit, mainnet static export served and probed, operator build, on WSL Ubuntu 24.04 (`evidence/verification/linux-ci-and-static-export-2026-12-01.txt`); not yet re-run on GitHub |
| Audit findings (evidence/AUDIT-2026-12-01.md) | DONE | all 12 addressed (D-022, D-024, D-026); viewer fix confirmed by the audit's own probe (`evidence/viewer-probe-after-fix-2026-12-01.json`) |
| License | DONE | MIT (`LICENSE`) |
| Deployment / public access link | DONE | Railway: https://operator-production-23820637.up.railway.app and https://fallback-recovery.vercel.app (mainnet settings, two hostnames). Production smoke tests 3/3 incl. a live X Layer mainnet read from a real browser (`evidence/verification/prod-smoke-2026-12-01.txt`, `prod-live-mainnet-read.json`) |
| GitHub CI | FIX IN WORKING TREE, NOT PUSHED | Latest `main` run 46722601860 (1 Dec) **failed**: axe `document-title` on the release page after verification (streamed metadata left the page briefly untitled), cascading to 10 failures. Fixed with `htmlLimitedBots: /.*/` in `apps/operator/next.config.ts` (D-029); green on GitHub only after it is pushed. Earlier green run: 46657659618 |
| Demo recording | DONE (re-recorded) | `demo/out/fallback-demo-final.mp4` (2:56, 1080p): a real click-through of the operator→visitor journey on the fork stack, 11 recorded steps (sign-in, ZIP check, manifest digest, circuit + live fees, wallet-signed setup, publish with per-transaction progress, independent verification, approval, recovery link, clean-browser visitor check + sandboxed copy, evidence page). Capture `demo/capture/journey.capture.ts`; evidence `evidence/verification/demo-walkthrough-2026-12-07.log` + `demo-walkthrough-timeline-2026-12-07.json`; script `docs/product/DEMO-SCRIPT.md`. Replaces the 104s screenshot slideshow (D-032) |
| Competition rules / deadline reconfirmation | DONE (3 Dec 2026) | Official page https://web3.okx.com/xlayer/build-x-series: event "X Layer TapeOut Accelerate", Google Form submission, deadline 7 Dec 2026 23:59 UTC (still marked provisional), video recommended ≤ 3 min as a judging criterion (`docs/product/SUBMISSION.md`) |

## Remaining, all needing a human
1. External uncoached testers, customer interviews, signed-mirror baseline (`docs/product/VALIDATION-PROTOCOLS.md`).
2. Demo recording; reconfirm rules/deadline; submit (needs the owner's authorisation).
3. Person-run screen-reader, Firefox, Safari and device testing.
4. Re-run the cross-browser E2E suite (chromium/firefox/webkit) after the 12-03 failures were reconciled (stale copy assertions fixed; see D-030). The last recorded cross-browser run was not green, so no green cross-browser result exists yet.

## 2026-12-01 build audit
- Audited Git history, critical implementation paths, copy, deployment configuration and byte-identical duplicate documents. Findings remain open; see `evidence/AUDIT-2026-12-01.md`.
- Fresh Windows typecheck/lint, 157 unit tests, vendor integrity and production builds passed. Fork integration setup timed out (22 tests skipped); no current integration pass is claimed. The independent sequential Chrome E2E rerun passed all 48 tests in 23.2 minutes on the local fork, including relevant axe/keyboard/responsive checks and the controlled drill.
- Evidence: `evidence/audit-inventory-2026-12-01.json`, `evidence/audit-probes-2026-12-01.json`, and `evidence/audit-*-2026-12-01.txt`. Inventory coverage is distinct from exhaustive manual semantic review.
