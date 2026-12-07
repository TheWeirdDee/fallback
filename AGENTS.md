# AGENTS.md — durable instructions for coding agents working on Fallback

## Absolute rules (from the project owner)
1. **Never commit, push, or initialise git.** Not in any form (no `git init`, no commits, no PRs). Leave changes in the working tree.
2. **Never fabricate** a green check, transaction, chain read, benchmark, screenshot, user test, deployment or security result.
3. **Never ask for or accept private keys, seed phrases, passwords or recovery codes.** The operator signs in their own wallet.
4. **Never spend funds or sign anything on mainnet.** Mainnet publication is a human action (`MANUAL_ACTION_REQUIRED.md`).
5. **Label every test/fork result as such.** A fork is never presented as X Layer mainnet.

## What this product is (and is not)
Fallback keeps a separately retrievable copy of the last approved **static** website release on X Layer via TapeOut DeWEB, verifies it by independent re-reading, and gives visitors a wallet-free recovery page. It is **not** a malware detector, audit, universal verifier, wallet protector, or a restorer of dynamic apps. Publication, independent verification and approval are three separate steps. See `docs/product/Fallback_PRD_v3.0_Build_From_Zero_2026-11-22.md` (source of truth) and `DECISIONS.md`.

## Layout
- `packages/core` — pure logic: path rules, ZIP/limits/validation, canonical manifest + digests, release identity, comparison, state machine, approval (EIP-191), recovery link, status copy. **No I/O.**
- `packages/chain` — X Layer config, independent verifier (uses vendored TapeKit kernel), publication planner, tx lifecycle, container prep, fault-injection RPC proxy (**tests only**).
- `packages/tapekit-kernel` — **vendored, unmodified** TapeKit kernel @ `37c617e` (MIT). `npm run check:vendor` verifies hashes. Never edit.
- `packages/ui` — design tokens (`styles.css`) + shared accessible components.
- `apps/operator` — dashboard + API + SQLite (`node:sqlite`). Wallet code lives **only here**.
  - Routes: `/` public homepage, `/how-it-works`, `/pricing`, `/disclosures`, `/privacy` (route group `(site)`, no session, no wallet); `/login`; `/app/**` operator workspace (session required). Sign-in is **not** the homepage.
- `apps/recovery` — visitor portal + sandboxed viewer. Static build, no DB, no cookies, no wallet code.
- `tests/integration` (real fork), `tests/e2e` (Playwright, real UI + fork), `evidence/` (real outputs), `scripts/`.

## Invariants to preserve (tests enforce them)
- Only a complete exact match is `MATCH`. RPC disagreement → `INCONCLUSIVE`; unreachable → `UNREACHABLE`; never "voted" or defaulted to success.
- Verification never receives the upload buffer. It builds a fresh kernel (≥2 operators agree, pinned block, ERC-1967 implementation pin) and recomputes SHA-256 itself.
- Approval requires state `VERIFIED_READY`, a fresh independent `MATCH` for the same manifest digest/container/registry/chain, a single-use nonce, and a signature by the configured operator. Server re-checks inside a DB transaction.
- History is append-only (`release_events`, `approvals` are trigger-protected). Supersession never rewrites old records.
- The recovery origin must differ from the operator origin; the recovery app must never see operator cookies, run wallet code, or depend on the dashboard.
- Untrusted site code renders only in `<iframe sandbox="allow-scripts">` (never `allow-same-origin`) with CSP `connect-src 'none'`.
- Banned unqualified product words: safe, secure, unaffected, trusted, guaranteed recovery (see `BANNED_COPY`, `packages/core/test/release.test.ts`).
- Fees are read live from chain; never hard-code them. Gas figures are labelled estimates.

## Environment gotchas (learned the hard way)
- **Windows drive-letter case**: run Node tooling (vitest, next, playwright) from **PowerShell with an uppercase `C:\…` path**. From a shell whose cwd is `c:\…` (lowercase) vitest loads two copies of itself (`Cannot read properties of undefined (reading 'config')`).
- Do not use Bash heredocs for files containing `\u…` escapes or many apostrophes; use the file-writing tool. (`\uXXXX` in regex literals can be expanded into raw invisible characters.)
- npm on this machine sometimes leaves a package without its `.d.ts` files or misses a platform binding (`@rolldown/binding-win32-x64-msvc`). Reinstall that package.
- Public X Layer RPCs cap `eth_getLogs` at 100 blocks; discovery must use `eth_call`.
- The live factory implementation drifted from the upstream pin and `createCPU` reverts; use an existing processor (see `evidence/PHASE0-GO-NO-GO.md`).

- The local-preview sign-in (`/api/auth/dev-login`) must stay impossible outside `NODE_ENV=development` + `FALLBACK_DEV_LOGIN=1` + the fork environment. Never loosen `devLoginEnabled()`.

## Commands
See `RUNBOOK.md`. Quick: `npm run check` (typecheck+lint+unit), `npm run test:integration` (needs Foundry anvil), `npm run test:e2e`.

## Definition of done for any change
Typecheck clean, unit + integration green, relevant E2E green, no console errors on the critical journey, axe clean on touched routes, `TASKS.md` and `DECISIONS.md` updated with evidence paths.
