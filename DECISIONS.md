# DECISIONS

Dated, reversible engineering decisions. Newest last.

## D-001 · 2026-11-22 · No version control
User rule (absolute): never commit, push, or initialise git. Workspace root `c:\Users\DELL\Desktop\fallback` is the project root. The brief's "commit coherent changes" and "create the repository" steps are intentionally skipped. Consequence: no history; evidence folders and TASKS.md are the audit trail.

## D-002 · 2026-11-22 · Monorepo, two deployables
`apps/operator` (dashboard, API, DB, auth) and `apps/recovery` (public portal + sandboxed viewer) are separate Next.js apps so that the recovery origin has no database, no cookies, no secrets and no dependency on the dashboard at incident time. Shared code: `packages/core` (pure logic), `packages/chain` (X Layer/TapeOut), `packages/ui` (tokens + components), `packages/tapekit-kernel` (vendored). Alternative rejected: one Next app with host-based routing (shared build artefact, shared server process, weaker isolation).

## D-003 · 2026-11-22 · Vendor the TapeKit kernel at a pinned commit
`packages/tapekit-kernel` = `TapeOutProtocol/TapeKit` `kernel/src` @ `37c617e7e332787c8a32a81e4d7d05a28a06c156` (MIT, zero-dependency, runs in Node and browsers). SHA-256 of each file is in `evidence/chain/tapekit-kernel-vendored.sha256`. Reason: it already implements the spec rules (2-operator exact agreement, pinned block, ERC-1967 implementation pin, length + SHA-256 per file). Independent second read path: viem `eth_call` (see `scripts/phase0-live-read.mjs`). Alternative rejected: re-implementing the protocol (more risk, same trust assumptions).

## D-004 · 2026-11-22 · X Layer constants
chain 196; factory `0x1f09…0761`; opener `0x536a…0106`; SiteRegistry proxy `0xd6ef…ADB6` (accepted impl `0xa85c…a45f`); DomainBinding proxy `0x6880…c9666f9`→ accepted impl `0x5ebf…47df`. Source: kernel `XLAYER_MAINNET` + TAP-10 Deployments, re-verified live 2026-11-22 (evidence/chain). TapeKit SPEC v0.2 (BNB) constants are never used.

## D-005 · 2026-11-22 · Factory implementation drift
Live factory impl `0x336e9f0f4c3fee7c8c803377e4dea00293f4ae2a` ≠ upstream pinned `0xb41c…`/`0x7495…`. Site reads do not route through factory trust beyond name→container; Fallback binds releases to `container + circuits + tokenId`, re-derives the container via `opener.accountOf`, and records the observed factory implementation as an evidence field with a warning when it differs from the value recorded at publication.

## D-006 · 2026-11-22 · Real mainnet publication is a human step
Writing a site needs a circuit NFT (or operator right), an opened container and OKB. Private keys never reach the agent or the server: the operator signs transactions in their own wallet in the browser (`window.ethereum` in the **operator** app only, never in the recovery origin). The write path is rehearsed on an anvil fork (evidence/fork), labelled "fork", never presented as mainnet.

## D-007 · 2026-11-22 · Persistence: `node:sqlite`
PRD suggests PostgreSQL. For a clean-room setup with zero services, use Node's built-in `node:sqlite` behind a small repository layer with constraint-backed state transitions and compare-and-swap updates. Swapping to Postgres only touches `apps/operator/src/lib/db`. Revisit if deployment target requires it.

## D-008 · 2026-11-22 · Approval model = offchain signed approval (EIP-191), labelled as such
The approver wallet signs a canonical text binding `{releaseId, manifestDigest, chainId, registry, container, circuits, tokenId, version, nonce}`. The recovery link carries release identity + signature; the viewer verifies the signature against the approver address in the link and the chain bytes against the manifest digest. The guarantee is "signed by this key under the configured policy", not an onchain anchor. A ReleaseAnchor contract is explicitly deferred (PRD 5.5).

## D-009 · 2026-11-22 · Trust bootstrap
The recovery URL *is* the trust anchor: it embeds the expected manifest digest, container identity and approver address. It must be distributed out of band before an incident. A forged link with a forged approver is indistinguishable from a real one except by channel; the portal says so.

## D-010 · 2026-11-22 · Test environments are labelled
E2E and demos run against a local anvil fork (chain id 196) with two "operators" (127.0.0.1 vs localhost, counted separately by hostname) behind a fault-injection proxy. Every screen and evidence bundle created that way shows `Fork test environment · not X Layer mainnet`. Mainnet reads/writes only happen with `FALLBACK_CHAIN_ENV=mainnet`.

## D-011 · 2026-11-22 · Light theme only
The brief allows a dark theme only if both are fully tested. Only the light palette was tested to WCAG 2.2 AA on every screen (30 contrast checks + axe), so no theme toggle ships. Revisit only with a full dark-theme pass.

## D-012 · 2026-11-22 · The release manifest is published on chain
`.fallback/manifest.json` (canonical bytes, digest = `manifestDigest`) is written last. A recovery link plus the chain is therefore sufficient to verify a release; no Fallback server is needed at incident time. Cost: one extra small file per release. Alternative rejected: serving the manifest from the recovery host (an extra dependency and an extra thing to forge).

## D-013 · 2026-11-22 · Viewer embeds resources as data: URLs and inlines scripts/styles
`blob:` subresources created by the portal were not reliably loadable from an opaque-origin sandbox (the framed script did not run in E2E). Scripts and stylesheets are inlined, other resources become `data:` URLs, and the frame CSP allows `data:`/`blob:` for script/style only. Navigation to non-HTML files uses a parent-created blob URL. ES-module graphs with cycles remain unsupported (stated in the threat model).

## D-014 · 2026-11-22 · Confirmation depth must exceed the verifier's pin lag
Verification pins reads at head − 2. Fork confirmation depth is 3 and mainnet 5, so "confirmed" always implies the independent read can see the last write. Found when E2E verified release 2 one block too early and got an honest PARTIAL.

## D-015 · 2026-11-22 · Offchain approval; publisher label is unsigned
The approval signature covers release identity, not the display label "publisher". A forged link can show any label; the portal therefore shows the approver address prominently with a warning, and supports an optional approver allow-list (`NEXT_PUBLIC_TRUSTED_APPROVERS`).

## D-016 · 2026-11-22 · Test stack uses `*.localhost` origins
Cookies are shared across ports on one hostname, which would hide a cookie-leak bug. E2E uses `operator.localhost:3000` and `recovery.localhost:3100`, plus a test asserting no cookie ever reaches the recovery origin. Node cannot resolve `*.localhost`, so API checks from tests go to `localhost` with the Origin header and the session cookie copied from the browser context.

## D-017 · 2026-11-23 · E2E failures caused by a network outage are recorded, not hidden
The first final run lost its upstream RPC (`dns error: No such host is known`) mid-suite after the machine slept (11.2 h wall time). Its logs are kept as `evidence/verification/*attempt1-network-outage*`; the suite was rerun in full once connectivity was confirmed.

## D-018 · 2026-11-23 · The product has a public front door; sign-in is not the homepage
The first version opened on a wallet sign-in, which told a stranger nothing. Routes are now: `/` public homepage (what it is, the problem, how it works, what a visitor sees, what a match does and does not prove, limits, how to start), `/how-it-works`, `/disclosures`, `/privacy` (public, no wallet, no cookies), `/login` (operator sign-in), `/app` and `/app/releases/…`, `/app/drill`, `/app/settings` (operator workspace, requires a session). The recovery portal stays on its own origin; the homepage links to it as a plain link and shares no cookie, storage or wallet state with it. The homepage contains no customer counts, uptime figures, certifications, partners or testimonials (none exist; a test greps for them) and states that the software is pre-release and has not run on X Layer mainnet. The test-environment notice is a footer note on the marketing pages and a banner inside the operator area and recovery portal, where transactions can happen.
Evidence: `tests/e2e/00-homepage.spec.ts`, `evidence/frontend/home-full-*.png`.

## D-019 · 2026-11-23 · Preview sessions are look-only, enforced on the server
The development-only preview sign-in creates a session flagged `preview`. The server answers 403 `PREVIEW_SESSION` to every state-changing endpoint except read/look-only ones (upload validation, circuit check, drill, evidence and link views), the dashboard shows a banner saying publishing, verifying and approving are disabled, and the sign-in page labels the button "Development only … not a sign-in". `devLoginEnabled()` is unchanged: `NODE_ENV=development` + `FALLBACK_DEV_LOGIN=1` + fork environment. A production-build test asserts the endpoint is refused and the box is absent.

## D-020 · 2026-11-23 · Test fork tolerates brief upstream outages; failures are still reported
Two E2E runs during the UX correction failed from the first publication onward with `dns error` from the anvil fork to its upstream (`rpc.xlayer.tech`), and the visitor page then (correctly) reported `rpc_unavailable` / `UNREACHABLE`. These were environmental, not product regressions, and were not hidden: logs are kept in `.data/` and the failing specs were re-run in full on a fresh stack. `tests/e2e/run-stack.mjs` now starts anvil with `--retries 20 --fork-retry-backoff 1500 --timeout 60000`; this changes only how the test fork talks to its upstream, never product code or assertions. Two further test-only fixes: the visitor landing test used an ambiguous label locator (now `getByRole('textbox')`), and full-page screenshots taller than 16,384px (a Chromium texture limit that corrupts the capture) are saved as clipped parts.

## D-021 · 2026-12-01 · Explicit authorization to publish this audited snapshot
The owner explicitly requested a commit and push to `TheWeirdDee/fallback` after supplying the older no-Git instructions, and supplied the commit author identity. That authorization applies to this task; the durable Git restriction is otherwise retained. The remote contained one README-only initial commit; preserve it rather than create redundant history or force-push. Publish the current implementation with its candid audit findings, excluding runtime state, wallet files, secret environment files, dependencies, generated output and the handoff ZIP. No product behavior was changed by the audit. Fresh checks and limitations are in `evidence/AUDIT-2026-12-01.md`; local/fork tests are not mainnet results.
