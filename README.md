# Fallback

A second way in to your website, verified on X Layer.

**When your site, domain or host goes down, Fallback gives your users a link that still opens the exact release you approved, checked against X Layer in their own browser.**

**Live:** [Homepage & dashboard](https://operator-production-23820637.up.railway.app) (Railway) · [Recovery portal](https://fallback-recovery.vercel.app) (Vercel) · **Built on:** TapeOut DeWEB, X Layer (chain 196) · **License:** MIT

## For judges

| | |
|---|---|
| **Open a live, verified release** | [Release 1.0.0 — approved on X Layer mainnet](https://fallback-recovery.vercel.app/r#eyJ2IjoxLCJlbnYiOiJtYWlubmV0IiwiY2hhaW5JZCI6MTk2LCJyZWdpc3RyeSI6IjB4ZDZlZmI3YWRjYzljODNkYzQ5MjRhZDU2ZjZhOGU0ZTk2OWI5YWRiNiIsImNvbnRhaW5lciI6IjB4NmExMzI3YjM2ZjY5YzdkNTg0MTBiMzE4YWU1OTg1YjFmOGEyNDk3YyIsImNpcmN1aXRzIjoiMHhlMGVmNGZmZmQ4NjljYmQyNGIyZjgzZTZkMmQ4MzEwOTkzN2UwNWZmIiwidG9rZW5JZCI6IjI5IiwibmFtZSI6IjI5LjIuMi50YXBlIiwicmVsZWFzZUlkIjoicmVsXzc2OTQ2MTEwZjg5NzFkNTc3ZDRhODMxMyIsIm1hbmlmZXN0RGlnZXN0Ijoic2hhMjU2OjU1NmYyNGYxNjlkNTNlNGFhZDRhMWJhY2VhOGEzNzkzM2Y5NTQ3YTRmZTQ3NTEyM2U2ZjMwOGVlZGU0ZmI2OWQiLCJ2ZXJzaW9uIjoiMS4wLjAiLCJwdWJsaXNoZXIiOiJEaXZpbmUncyBleGFtcGxlIiwiYXBwcm92ZXIiOiIweDk3ZjMyQmEwYjRERDVjMjc0REZEOUMyQTdlNkFhNDAzYTlCN2RFOGQiLCJub25jZSI6IjkyZmVjYmIxYmE0YzA5NDBhMzZiOWFjN2Y1MmFlNzY2IiwiaXNzdWVkQXQiOiIyMDI2LTEyLTA3VDE3OjE2OjE3LjQwMFoiLCJzaWduYXR1cmUiOiIweDE2Y2E2Njc1MjcwMDdjMzFiYzE1NDM2ZWIxMTA1ZTIyMGI2NjBkZjBhN2E3ZTU3MzhmZWQ5NGQ5YTVmM2QwOWU2MGIyZTU1OTJiMjY5NjRjOWIxMjkxOWUyNjFlZDVhZTE1MGU2MmI2MDdjYjlhOTBjODNmNWM0ZWZjMWUyNmI2MWMifQ) |
| **Release receipt** | Circuit `29.2.2.tape` · container `0x6a13…497c` · 3 publication transactions (blocks 77,883,294–77,883,305) · manifest digest `sha256:556f…b69d` · approved by `0x97f3…dE8d` on 7 Dec 2026 |
| **Demo video (2:56)** | [`demo/out/fallback-demo-final.mp4`](demo/out/fallback-demo-final.mp4) — real click-through recorded on the local fork test stack: sign-in → build check → circuit → setup → publish → verify → approve → recovery link → visitor check → evidence |
| **Built during the event** | Everything, from zero (first files 22 November 2026) |

## The problem

Most teams can restore a site from backup on a calm day. The hard day is when the host, the domain or the pipeline is the thing that broke:

- **Same account, same failure.** A suspended hosting account, an expired domain or a compromised pipeline takes the site and its backups at once.
- **No second route.** Users reach you through one address. When it is down, or serving files you did not ship, there is nowhere else to send them and no way for them to tell what you actually released.
- **Incident time is slow time.** Teams hunt for the right build and argue about whether it is fine to point people at it, while users wait.

Fallback is the second route, prepared in advance, that does not share the first route's weak points.

## How it works

```mermaid
flowchart LR
  A[Static build] -->|validate, SHA-256 manifest| B[Your wallet publishes]
  B -->|TapeOut circuit container| C[(DeWEB SiteRegistry<br/>X Layer, chain 196)]
  C -->|2+ node operators, pinned block| D[Independent verifier]
  D -->|exact match only| E[Wallet-signed approval]
  E --> F[Recovery link shared in advance]
  F -->|visitor's browser re-checks every file| C
```

1. **Publish.** Upload a static build (`.zip` or folder). Fallback rejects unsafe paths, symlinks, server code and anything that looks like a secret, writes a deterministic SHA-256 manifest, and your own wallet publishes the files and the manifest into a TapeOut container on X Layer. Fallback never holds a key.
2. **Verify independently.** A separate reader fetches everything back through at least two independent X Layer node operators, pinned to one block, and re-hashes each file. It never reuses the upload.
3. **Approve.** Only a fresh, exact match can be approved. The approval is an EIP-191 wallet signature bound to that release, container and manifest, with a single-use nonce.
4. **Share the recovery link.** The link carries the release identity and the signature in the URL fragment, which browsers never send to any server. Publish it in your docs, on your status page or in a pinned post.

What a visitor sees is one of three plain results, or an input error for a broken link:

| Result | When | What happens |
|---|---|---|
| **Files match** | Every approved file is on chain, byte-for-byte | The static copy opens in a sandbox (`allow-scripts` only, network closed by CSP) |
| **Files differ** | A file's bytes or size changed, or a file outside the approved release was added | Nothing opens; the differences are listed |
| **Can't confirm** | Approved files are missing or incomplete on chain, or the nodes disagreed, were unreachable or answered for the wrong chain | Nothing opens; never shown as a pass; the visitor can retry |
| _Not a valid link_ | The link is truncated, edited, forged or for another environment | Refused before any check runs |

**What a match proves:** the bytes are exactly the release you approved, signed by that wallet. **What it does not prove:** that the code is free of bugs or malicious logic, that this is your newest release, or that any backend works.

## Built on TapeOut and X Layer

Fallback deploys no contracts of its own. It uses TapeOut's, on X Layer mainnet:

| Contract | Address | How Fallback uses it |
|---|---|---|
| DeWEB SiteRegistry (proxy) | [`0xd6efb7adcc9c83dc4924ad56f6a8e4e969b9adb6`](https://www.oklink.com/x-layer/address/0xd6efb7adcc9c83dc4924ad56f6a8e4e969b9adb6) | Files, chunks and the on-chain release manifest are written to your container and read back from it |
| SiteRegistry implementation (pinned) | [`0xa85c4143d1d4a77f54b8e4ecc9e6d1418afea45f`](https://www.oklink.com/x-layer/address/0xa85c4143d1d4a77f54b8e4ecc9e6d1418afea45f) | Checked through the ERC-1967 slot on every read; any other implementation stops verification |
| DomainBinding (proxy) | [`0x68809fd2fb343aa57d0aeb7f33defe477c9666f9`](https://www.oklink.com/x-layer/address/0x68809fd2fb343aa57d0aeb7f33defe477c9666f9) | Activates the circuit's on-chain name during setup; its implementation is pinned the same way |
| Container opener | [`0x536add8f30f03b69f6fbf29d425a816a0dc50106`](https://www.oklink.com/x-layer/address/0x536add8f30f03b69f6fbf29d425a816a0dc50106) | Opens the container for a TapeOut circuit your wallet owns; its fee is read live before you sign |
| TapeOut CPU factory and processors | read live | The dashboard can get a newcomer a circuit on an existing processor (mint one transistor, tape out a one-gate circuit), with fees read live and every transaction signed in the operator's own wallet |

The **TapeKit kernel** is vendored unmodified at commit `37c617e` and hash-checked in CI (`npm run check:vendor`). Not used: FabX, TapeCode, TapeSend.

## Who it's for, and the business model

| Who | What they keep reachable |
|---|---|
| Web3 teams (protocols, DAOs, wallets) | **Incident pages, docs and emergency instructions**: how to withdraw, which contracts are real, what to ignore |
| Developers and release engineers | Every approved build pinned by hash somewhere the hosting provider does not control |
| Agencies | A recovery link per client site and an evidence report of what was approved, and when |
| Docs, status and marketing sites (Web2 included) | Any static site that has to stay reachable. Visitors never need a wallet |

Fallback restores **static content** — visitors can read and check the copy, not transact from it. It is open source (MIT) and free to self-host; the paid tiers (Team, Agency) automate the recurring work — CI publishing, scheduled drills, drift alerts, a hosted recovery page. Full pricing, target markets and the transparent on-chain cost breakdown: [`/pricing`](https://operator-production-23820637.up.railway.app/pricing).

## Proof it's real

| Evidence | Where |
|---|---|
| **Mainnet publication**: release 1.0.0 published, verified and approved; recovery link re-verified read-only (signature valid, MATCH, 1/1 files) | [`evidence/chain/mainnet/verify-rel_76946110…json`](evidence/chain/mainnet/verify-rel_76946110f8971d577d4a8313-2026-12-07T17-23-00-768Z.json) |
| Live mainnet read from a browser on the deployed portal (both operators responded, block pinned) | [`evidence/verification/prod-live-mainnet-read.json`](evidence/verification/prod-live-mainnet-read.json) |
| Production smoke tests (homepage, operator security, mainnet read) | [`evidence/verification/prod-smoke-2026-12-01.txt`](evidence/verification/prod-smoke-2026-12-01.txt) |
| Phase 0: X Layer contracts, implementation pins and a real DeWEB site read on mainnet; a full write cycle with the real contract bytecode on a fork | [`evidence/PHASE0-GO-NO-GO.md`](evidence/PHASE0-GO-NO-GO.md) |
| Browser test suite on a local X Layer fork, recovery portal served from its deployable static export | [`evidence/verification/e2e-results.json`](evidence/verification/e2e-results.json) |
| Integration tests against real TapeOut bytecode on a fork | [`evidence/verification/integration-2026-12-03.log`](evidence/verification/integration-2026-12-03.log) |
| Accessibility scans (axe, WCAG 2.2 AA tags) | [`evidence/accessibility/`](evidence/accessibility/) |
| Build review (1 December 2026) and what was fixed | [`evidence/AUDIT-2026-12-01.md`](evidence/AUDIT-2026-12-01.md), [`DECISIONS.md`](DECISIONS.md) |

Screenshots of the product (homepage, recovery outcomes, dashboard) live in [`docs/media/`](docs/media/). Everything produced on the local fork is labelled "Fork test environment · not X Layer mainnet".

## Try it

No wallet, no install: open the [homepage](https://operator-production-23820637.up.railway.app) or the [recovery portal](https://fallback-recovery.vercel.app). To verify a real mainnet release yourself, open the [release 1.0.0 link](#for-judges) — the visitor's own browser reads it from X Layer and shows "Files match the recorded manifest".

To run the same verifier the product uses, read-only, against a real third-party DeWEB site:

```bash
git clone https://github.com/TheWeirdDee/fallback && cd fallback
npm ci
node --experimental-strip-types tests/prod/verify-mainnet-readonly.mjs
```

## Run it locally

Requires Node 22.13+ (24 recommended). On Windows, use PowerShell with an uppercase `C:\` path.

```bash
npm install
npm run dev          # homepage + dashboard: http://localhost:3000   recovery portal: http://127.0.0.1:3100
npm run dev:chain    # optional, second terminal: local fork of X Layer (needs Foundry's anvil)
npm run check        # typecheck, lint, unit tests
```

Deployment (two hostnames — a Node service and a static portal): [`docs/DEPLOY.md`](docs/DEPLOY.md).

## What this is not

- **Not an audit or a malware scanner.** It proves files are the ones you approved, not that they are harmless.
- **Not a restorer of dynamic apps.** Static files only: no databases, APIs, logins or payments.
- **Not a guarantee of the newest release.** A link points at the release that was current when you shared it.
- **Not immune to the chain's node operators being down.** Two operators are required; if they cannot be reached, visitors see "cannot independently confirm".
- **Not a defence against a forged link from a channel the visitor trusts.** Publish the real link somewhere permanent.

## What is not done yet

- **User validation.** Two interviews held; one more to reach the ≥3 target, then verbatim quotes to capture ([`docs/product/VALIDATION-PROTOCOLS.md`](docs/product/VALIDATION-PROTOCOLS.md)).
- **An external security audit.**

## Documentation

| Document | What it covers |
|---|---|
| [`docs/DEPLOY.md`](docs/DEPLOY.md) | Deploying both apps; what was verified |
| [`RUNBOOK.md`](RUNBOOK.md) | Configuration, fork and mainnet runs, operations |
| [`docs/architecture/MANIFEST-AND-TRUST.md`](docs/architecture/MANIFEST-AND-TRUST.md) | Manifest format and trust model |
| [`docs/security/THREAT-MODEL.md`](docs/security/THREAT-MODEL.md) | Threats and mitigations |
| [`docs/ERROR-CODES.md`](docs/ERROR-CODES.md) | Operator error codes and what they mean |
| [`docs/product/SUBMISSION.md`](docs/product/SUBMISSION.md) | Hackathon submission notes |
| [`DECISIONS.md`](DECISIONS.md) | Every design decision, with evidence |
| [`TASKS.md`](TASKS.md) | What is built and its quality gates |

## Repository

| Path | Contents |
|---|---|
| `apps/operator` | Public homepage, operator dashboard, API, SQLite store |
| `apps/recovery` | Visitor recovery portal and sandboxed viewer (static; no database, cookies or wallet code) |
| `packages/core` | Validation, canonical manifest, release identity, state machine, approvals |
| `packages/chain` | X Layer config, independent verifier, publication planner, transaction lifecycle |
| `packages/tapekit-kernel` | Vendored TapeKit kernel (MIT), hash-checked |
| `packages/ui` | Design tokens and accessible components |
| `tests/` | Unit, integration (fork), end-to-end (Playwright) and production smoke tests |

## License

MIT. See [`LICENSE`](LICENSE). Third-party components keep their own licences: the TapeKit kernel (MIT), GSAP (standard no-charge licence) and the fonts (SIL Open Font License 1.1).
