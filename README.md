# Fallback

**A second way in to your website, verified on X Layer.**

When a website goes down, its backups usually go down with it: they live with the same host, the same cloud account, the same deploy pipeline. Fallback keeps a copy of the release you approved somewhere none of those can touch: on X Layer, through TapeOut DeWEB. You share a recovery link in advance. When your site is unreachable or serving files you did not ship, your users open the link, their own browser checks every file against the chain, and only an exact match opens the copy.

No wallet or account for visitors. No dependency on your site, your host, or Fallback's servers at recovery time.

Built for the X Layer × TapeOut hackathon (Build X, December 2026). Open source under the [MIT license](LICENSE).

**Live:** [operator-production-23820637.up.railway.app](https://operator-production-23820637.up.railway.app) (homepage and dashboard) · [recovery-production-488d1484.up.railway.app](https://recovery-production-488d1484.up.railway.app) (recovery portal, on its own hostname). Both run on X Layer mainnet settings.

---

## How it works

1. **Publish.** Upload a static build (`.zip` or folder). Fallback validates every path, writes a deterministic SHA-256 manifest, and your own wallet publishes the files and manifest into a TapeOut container on X Layer. Fallback never holds a key.
2. **Verify independently.** A separate reader fetches everything back through at least two independent X Layer node operators, pinned to one block, and re-hashes each file. It never reuses the upload.
3. **Approve.** Only after a fresh, exact match can you approve. The approval is a wallet signature bound to that release, container and manifest; it cannot be replayed for another release.
4. **Share the recovery link.** The link carries the release identity and your signature. Publish it in your docs, status page or a pinned post, before anything goes wrong.

A visitor sees one of three plain outcomes: **files match** (the static copy opens in a sandbox), **files differ** (nothing opens, the differences are listed), or **cannot independently confirm** (nodes disagreed or were unreachable: never shown as a pass).

**What a match proves:** the bytes are exactly the release you approved, signed by that wallet.
**What it does not prove:** that the code is free of bugs or malicious logic, that the release is your newest, or that any backend works. Fallback restores static files only; it is not an audit or a malware scanner.

## Built on TapeOut and X Layer

| Piece                                               | How Fallback uses it                                                                                                             |
| --------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------- |
| **TapeOut DeWEB SiteRegistry** (X Layer, chain 196) | Stores each file, its chunks and the on-chain release manifest in your container                                                 |
| **TapeOut circuits and containers**                 | The publication target your wallet owns; opening fees are read live from the chain before you sign                               |
| **DomainBinding**                                   | Activates the circuit's on-chain name during setup                                                                               |
| **TapeKit kernel**                                  | Vendored unmodified, hash-pinned at `37c617e`, used for independent read-back                                                    |
| **X Layer**                                         | Block-pinned reads; contract implementations pinned (ERC-1967) so an unreviewed upgrade stops verification instead of passing it |

## Who it is for

Teams whose users depend on a browser front-end: DeFi interfaces, wallets, DAO and governance tools, documentation and status sites, and agencies running sites for clients. Web2 static sites work the same way.

**Business model:** free and open source to self-host (you pay only X Layer network fees). Planned paid tiers for teams that want it run for them: publish-and-verify from CI on every release, scheduled recovery drills, alerts when the live site stops matching, hosted recovery pages, multi-approver workflows. Pricing will be set after pilot interviews.

## Run it locally

Requires Node 22.13+ (24 recommended). Windows users: run from PowerShell with an uppercase `C:\` path.

```bash
npm install
npm run dev          # homepage + dashboard: http://localhost:3000   recovery portal: http://127.0.0.1:3100
npm run dev:chain    # optional, second terminal: local fork of X Layer (needs Foundry's anvil) to try publishing
```

`npm run dev` uses a local test fork, never mainnet, and offers a development-only preview sign-in so you can look around without a wallet extension. Publishing for real needs a wallet: see [RUNBOOK.md](RUNBOOK.md).

## Deploy

Two parts on two different hostnames: the **operator app** (homepage, dashboard, API, SQLite) on a Node host with a persistent disk, and the **recovery portal** as a static export (`npm run build:static -w @fallback/recovery`) on any static host. Step by step: [docs/DEPLOY.md](docs/DEPLOY.md).

## Tests

```bash
npm run check             # typecheck, lint, unit tests
npm run test:integration  # real TapeOut contract bytecode on a local fork of X Layer
npm run test:e2e          # Playwright: homepage, operator journey, visitor outcomes, failure cases, accessibility
```

Every check runs against a **local fork** of X Layer pinned to a recorded block. The browser suite serves the recovery portal from the same static export you deploy. Latest results and evidence: [TASKS.md](TASKS.md).

## Status

- Complete journey working end to end on a local X Layer fork: upload, validation, publication, independent verification, approval, recovery link, visitor verification, sandboxed copy, supersession, recovery drill.
- The 1 December 2026 audit ([evidence/AUDIT-2026-12-01.md](evidence/AUDIT-2026-12-01.md)) listed twelve findings; all have since been fixed ([DECISIONS.md](DECISIONS.md) D-022 to D-026).
- **Not yet done:** a publication on X Layer mainnet (needs the owner's wallet, [MANUAL_ACTION_REQUIRED.md](MANUAL_ACTION_REQUIRED.md)), a public deployment, an independent security audit, and user validation. There are no customers yet.

Anything produced on the test fork is labelled "Fork test environment · not X Layer mainnet" in the UI, in evidence and in recovery links.

## Repository

| Path                      | Contents                                                                                   |
| ------------------------- | ------------------------------------------------------------------------------------------ |
| `apps/operator`           | Public homepage, operator dashboard, API, SQLite store                                     |
| `apps/recovery`           | Visitor recovery portal and sandboxed viewer (static; no database, cookies or wallet code) |
| `packages/core`           | Validation, canonical manifest, release identity, state machine, approvals, status copy    |
| `packages/chain`          | X Layer config, independent verifier, publication planner, transaction lifecycle           |
| `packages/tapekit-kernel` | Vendored TapeKit kernel (MIT), hash-checked                                                |
| `packages/ui`             | Design tokens and accessible components                                                    |
| `docs/`                   | Deployment, product, architecture, security and design docs                                |
| `evidence/`               | Chain reads, fork runs, test reports, screenshots, accessibility scans                     |

More: [RUNBOOK.md](RUNBOOK.md) (operations) · [docs/DEPLOY.md](docs/DEPLOY.md) (deployment) · [docs/product/SUBMISSION.md](docs/product/SUBMISSION.md) (hackathon submission notes) · [DECISIONS.md](DECISIONS.md) · [AGENTS.md](AGENTS.md) (rules for coding agents)
