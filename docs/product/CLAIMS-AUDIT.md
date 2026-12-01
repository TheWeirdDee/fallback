# Claims audit (2026-11-23)

Every claim this project may make, the evidence behind it, and the claims that must **not** be made. Machine-readable twin: `evidence/claims.json`.

## Claims supported by evidence
| Claim | Evidence | Condition / wording that must accompany it |
|---|---|---|
| X Layer is chain 196 and the pinned SiteRegistry/DomainBinding implementations are `0xa85c…a45f` / `0x5ebf…47df` | `evidence/chain/phase0-live-read-*.json` (live mainnet reads, 2026-11-22, 3 RPC hostnames) | "as read on 2026-11-22"; one of four RPCs timed out |
| Files of a real published X Layer mainnet site (`2.2.0.tape`, 26,993 B) were read through two code paths and their SHA-256 equals the on-chain digest | same + `evidence/chain/raw/` | "read-only verification of a third party's site; Fallback did not publish it" |
| The full publish → independent retrieve → hash-verify cycle works with the real X Layer contract bytecode | `evidence/fork/phase0-fork-cycle-*.json`, `tests/integration/verify.test.ts` (22), E2E (40) | **"on a local fork of X Layer mainnet", never "on mainnet"** |
| Verification fails closed on: RPC disagreement, wrong chain, node outage/timeout, stale node, swapped implementation, tampered bytes/hash, missing/extra files, manifest tamper, identity mismatch, un-opened container | integration + E2E 11a–h | tested against a fork with a fault-injection proxy; not against real adversaries |
| Approval cannot happen before independent verification, is bound to the exact release identity, and cannot be replayed | `packages/core/test/release.test.ts`, E2E 5/6/7/12 | offchain signed approval (not onchain) |
| A visitor can open the recovery link without a wallet or account, even when the operator origin is unreachable; the operator session cookie never reaches the recovery origin | E2E 9 and cookie test | tested on `*.localhost` origins on desktop Chrome |
| Site code runs in an opaque-origin sandbox that cannot reach the parent DOM, storage, cookies, wallet or network | E2E 10 (probes executed inside the frame) | Chrome only; browser extensions can still inject into frames |
| The UI never shows a green/verified state without an exact match; pending ≠ published | unit (`status`, `lifecycle`), E2E 4/7/11 | — |
| Release history is append-only and a new approved release supersedes the old one without rewriting it | DB triggers, E2E 12 | — |
| The static UI meets automated WCAG 2.2 AA checks: 45 axe scans, 0 violations; 30 contrast checks pass; no horizontal overflow 320–1440 px | `evidence/accessibility/`, `evidence/frontend/` | automated only; see `MANUAL-REVIEW.md` for what was not done |
| Typecheck, lint/format, 145 unit, 22 integration and 40 E2E tests pass | `evidence/verification/final-run.log`, `unit-results.json`, `integration-results.json`, `e2e-results.json` | run on 2026-11-23, Windows 11, Node 24, desktop Chrome |
| Fees are read live; at 2026-11-22 opening a container cost 0.08 OKB and a 5-file site ≈ 15.2 M gas (≈ 0.0003 OKB at 0.02 gwei) on the fork of that day | `evidence/fork/…json`, `evidence/PHASE0-GO-NO-GO.md` | fork values; fees are owner-adjustable; never quote without reading the chain |

## Claims that must NOT be made
- "Published on X Layer mainnet" / "live on X Layer" / "mainnet transaction hash …" — **no mainnet publication by Fallback exists** (`MANUAL_ACTION_REQUIRED.md`).
- "Safe", "secure", "unaffected", "trusted", "guaranteed recovery", "immutable forever" (banned copy; a test enforces it in product strings).
- "Prevents hacks like the Bybit/Safe incident" — the PRD itself says this is not shown.
- "Customer-validated", "users understood …", "faster/cheaper than a signed mirror" — **no interviews, no uncoached tests and no mirror baseline were done** (`docs/product/VALIDATION-PROTOCOLS.md`).
- "Accessible to screen-reader users" / "WCAG conformant" — only automated checks were run.
- "Audited" / any security grade — no external review.
- "Works in all browsers" — only desktop Chrome was tested.
- "Deployed" / any production URL — nothing was deployed.
- "Demo video" — none recorded.

## Public homepage (`/`) — what it may and may not say (added 2026-11-23)
Allowed: what the product does in plain words; the four steps; what a match shows and does not show; static-only limits; "pre-release, tested only on a local copy of X Layer, not yet run on mainnet, not audited, no customers". Product screenshots are real captures from the local test environment, captioned as such.
Forbidden and checked by `tests/e2e/00-homepage.spec.ts`: customer/user counts, uptime or percentage figures, "trusted by", SOC 2 / ISO 27001 / "certified", testimonials, partnerships, "unaffected", "guaranteed recovery", "100% safe/secure".

## Known limitations shown to users in the product
Static files only; backend features unavailable; a match is not safety; the copy may be old; forged links are detectable only by comparing the approver address; two default node operators; upgradeable contracts; the container owner can change files (shown as a mismatch).

## Open items before submission
1. Mainnet publication and read-back by the human (`MANUAL_ACTION_REQUIRED.md`).
2. Uncoached tester sessions, ≥ 3 interviews, signed-mirror baseline.
3. Demo recording (`docs/product/DEMO-SCRIPT.md`).
4. Reconfirm the competition rules and deadline on the official page (PRD: 7 Dec 2026 23:59 UTC, provisional).
5. A person-run screen-reader and Firefox/Safari pass.
