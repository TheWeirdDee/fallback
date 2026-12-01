# Fallback

A second way in to your website, verified on X Layer.

**Live:** [Homepage and dashboard](https://operator-production-23820637.up.railway.app) · [Recovery portal](https://recovery-production-488d1484.up.railway.app) · **Built on:** TapeOut DeWEB, X Layer (chain 196) · **Event:** X Layer × TapeOut Build X, December 2026 · **License:** MIT

<table>
  <tr>
    <td width="50%"><img src="docs/media/homepage.png" alt="Fallback homepage" /></td>
    <td width="50%"><img src="docs/media/recovery-live-mainnet-read.png" alt="Recovery portal reading X Layer mainnet live" /></td>
  </tr>
  <tr>
    <td>The homepage, live on Railway.</td>
    <td>The recovery portal reading X Layer mainnet from a visitor's browser, through two node operators, and refusing a site that is not a Fallback release.</td>
  </tr>
</table>

- **The problem.** When a website goes down, its backups usually go down with it. They live on the same host, the same cloud account and the same deploy pipeline as the site.
- **What Fallback does.** It keeps the release you approved on X Layer through TapeOut DeWEB, re-reads it independently, and gives you a recovery link to share before anything breaks. Visitors open the link; their own browser checks every file against the chain; only an exact match opens the copy.
- **Why X Layer and TapeOut.** Storage that your host, your registrar and Fallback itself cannot take down or quietly change, readable by anyone's browser with no account or wallet.
- **Try it.** Open the [recovery portal](https://recovery-production-488d1484.up.railway.app). No wallet needed. Or run the [read-only mainnet check](#verify-it-yourself) in one command.
- **What works today.** The whole journey runs end to end on a local fork of X Layer and is covered by 51 browser tests. The deployed portal reads X Layer mainnet live. The first release published to mainnet by Fallback is still to come ([what that needs](#what-is-not-done-yet)).

* * *

## Who it's for

Teams whose users depend on a browser front-end and cannot be left at a dead link:

| Who | Why they care |
|---|---|
| Web3 front-ends: DeFi interfaces, wallets, DAO and governance tools | When the hosted interface is down or disputed, users need a known-good copy they can check for themselves |
| Developers and release engineers | Every approved build is pinned by hash somewhere the hosting provider does not control |
| Agencies | Each client gets a recovery link and an evidence report of what was approved, and when |
| Docs, status and marketing sites (Web2 included) | Any static site that has to stay reachable. Visitors never need a wallet |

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

What a visitor sees is one of three plain outcomes:

| Outcome | What happens |
|---|---|
| **Files match** | Every file is byte-for-byte the approved release. The static copy opens in a sandbox (`allow-scripts` only, network closed by CSP). |
| **Files differ** | Something is missing, extra or changed. Nothing opens, and the differences are listed. |
| **Cannot independently confirm** | Nodes disagreed, were unreachable, or answered for the wrong chain. Never shown as a pass. |

<table>
  <tr>
    <td width="33%"><img src="docs/media/recovery-match.png" alt="Recovery page: files match" /></td>
    <td width="33%"><img src="docs/media/recovery-unavailable.png" alt="Recovery page: verification unavailable" /></td>
    <td width="34%"><img src="docs/media/dashboard-release.png" alt="Operator dashboard: a verified, approved release" /></td>
  </tr>
  <tr>
    <td>A visitor's match (local fork).</td>
    <td>A node answered for the wrong chain: never a pass.</td>
    <td>The operator dashboard after verification and approval.</td>
  </tr>
</table>

**What a match proves:** the bytes are exactly the release you approved, signed by that wallet. **What it does not prove:** that the code is free of bugs or malicious logic, that this is your newest release, or that any backend works.

## Built on TapeOut and X Layer

Fallback deploys no contracts of its own. It uses TapeOut's, on X Layer mainnet:

| Contract | Address | How Fallback uses it |
|---|---|---|
| DeWEB SiteRegistry (proxy) | [`0xd6ef…adb6`](https://www.oklink.com/x-layer/address/0xd6efb7adcc9c83dc4924ad56f6a8e4e969b9adb6) | Files, chunks and the on-chain release manifest are written to your container and read back from it |
| SiteRegistry implementation (pinned) | [`0xa85c…a45f`](https://www.oklink.com/x-layer/address/0xa85c4143d1d4a77f54b8e4ecc9e6d1418afea45f) | Checked through the ERC-1967 slot on every read; any other implementation stops verification |
| DomainBinding (proxy) | [`0x6880…66f9`](https://www.oklink.com/x-layer/address/0x68809fd2fb343aa57d0aeb7f33defe477c9666f9) | Activates the circuit's on-chain name during setup; implementation `0x5ebf…47df` pinned the same way |
| Container opener | [`0x536a…0106`](https://www.oklink.com/x-layer/address/0x536add8f30f03b69f6fbf29d425a816a0dc50106) | Opens the container for a TapeOut circuit your wallet owns; its fee is read live before you sign |

The **TapeKit kernel** is vendored unmodified at commit `37c617e` and hash-checked in CI (`npm run check:vendor`); Fallback uses it for the independent read-back. Not used: FabX, TapeCode, TapeSend.

## Try it in a few minutes

No wallet, no install:

1. Open the [homepage](https://operator-production-23820637.up.railway.app) for the product tour.
2. Open the [recovery portal](https://recovery-production-488d1484.up.railway.app). This is what a visitor sees before pasting a link.
3. Run the read-only mainnet check below.

### Verify it yourself

This reads a real, third-party DeWEB site on X Layer mainnet through the same verifier the product uses. No keys, no transactions:

```bash
git clone https://github.com/TheWeirdDee/fallback && cd fallback
npm ci
node --experimental-strip-types tests/prod/verify-mainnet-readonly.mjs
```

Expected: both node operators respond, the read is pinned to a recent block, both implementation pins match, the site's identity resolves, and the verdict is `INCONCLUSIVE` with `MANIFEST_UNREADABLE`, because that site is not a Fallback release. It must never say `MATCH`.

To run the same checks against the deployed apps from a real browser:

```bash
PROD_OPERATOR_URL=https://operator-production-23820637.up.railway.app \
PROD_RECOVERY_URL=https://recovery-production-488d1484.up.railway.app \
npx playwright test -c tests/prod/playwright.config.ts
```

## Proof it's real

| Evidence | Where |
|---|---|
| Live mainnet read from a browser on the deployed portal (both operators responded, block pinned) | [`evidence/verification/prod-live-mainnet-read.json`](evidence/verification/prod-live-mainnet-read.json) |
| Production smoke tests (homepage, operator security, mainnet read) | [`evidence/verification/prod-smoke-2026-12-01.txt`](evidence/verification/prod-smoke-2026-12-01.txt) |
| Phase 0: X Layer contracts, implementation pins and a real DeWEB site read on mainnet; a full write cycle with the real contract bytecode on a fork | [`evidence/PHASE0-GO-NO-GO.md`](evidence/PHASE0-GO-NO-GO.md) |
| Browser test suite on a local X Layer fork, recovery portal served from its deployable static export | [`evidence/verification/e2e-results.json`](evidence/verification/e2e-results.json) |
| Integration tests: 22/22 against real TapeOut bytecode on a fork pinned at block 77,353,000 | [`evidence/verification/integration-2026-12-01.txt`](evidence/verification/integration-2026-12-01.txt) |
| Accessibility scans (axe, WCAG 2.2 AA tags) | [`evidence/accessibility/`](evidence/accessibility/) |
| Independent audit of the build (1 December 2026) and what was fixed | [`evidence/AUDIT-2026-12-01.md`](evidence/AUDIT-2026-12-01.md), [`DECISIONS.md`](DECISIONS.md) D-022 to D-027 |

Everything produced on the local fork is labelled "Fork test environment · not X Layer mainnet" in the UI, in evidence and in recovery links.

## Run it locally

Requires Node 22.13+ (24 recommended). On Windows, use PowerShell with an uppercase `C:\` path.

```bash
npm install
npm run dev          # homepage + dashboard: http://localhost:3000   recovery portal: http://127.0.0.1:3100
npm run dev:chain    # optional, second terminal: local fork of X Layer (needs Foundry's anvil) to try publishing
```

`npm run dev` runs against a local test fork, never mainnet, and offers a development-only preview sign-in so you can look around without a wallet extension.

```bash
npm run check             # typecheck, lint, unit tests
npm run test:integration  # real TapeOut bytecode on a local X Layer fork
npm run test:e2e          # Playwright: homepage, operator journey, visitor outcomes, failure cases, accessibility
```

Deployment (two hostnames: a Node service with a persistent volume, and a static recovery portal): [`docs/DEPLOY.md`](docs/DEPLOY.md).

## How Fallback meets the hackathon requirements

| Requirement | Fallback |
|---|---|
| Built in the TapeOut ecosystem, using TapeOut contracts or on-chain data on X Layer | Publishes through and reads from the DeWEB SiteRegistry and TapeOut circuits on X Layer; the deployed portal reads mainnet data live |
| Explain the product, target users and how to reach them | This README, the homepage, and [`docs/product/SUBMISSION.md`](docs/product/SUBMISSION.md) |
| Revenue model, and why users would pay and keep using it | Open source and free to self-host. Planned paid tiers: CI publishing on every release, scheduled recovery drills, alerts when the live site stops matching, hosted recovery pages, multi-approver workflows. The work recurs with every release, which is why teams keep paying. Prices will be set after pilot interviews |
| Access link | [Homepage and dashboard](https://operator-production-23820637.up.railway.app) · [Recovery portal](https://recovery-production-488d1484.up.railway.app) |
| Which TapeOut projects or features are used | DeWEB SiteRegistry, TapeOut circuits and containers, DomainBinding, TapeKit kernel ([above](#built-on-tapeout-and-x-layer)) |
| New work during the event | Built from zero during the event (first files 22 November 2026) |

## What this is not

- **Not an audit or a malware scanner.** It proves files are the ones you approved, not that they are harmless.
- **Not a restorer of dynamic apps.** Static files only: no databases, APIs, logins or payments.
- **Not a guarantee of the newest release.** A link points at the release that was current when you shared it, and visitors are told so.
- **Not immune to the chain's node operators being down.** Two operators are required; if they cannot be reached, visitors see "cannot independently confirm".
- **Not a defence against a forged link from a channel the visitor trusts.** Publish the real link somewhere permanent.

## What is not done yet

- **A release published to X Layer mainnet by Fallback.** It needs a wallet with about 0.1 OKB and a TapeOut circuit ([`MANUAL_ACTION_REQUIRED.md`](MANUAL_ACTION_REQUIRED.md)). Every step has been run on a fork with the real contract bytecode.
- **User validation.** No interviews, pilots or customers yet ([`docs/product/VALIDATION-PROTOCOLS.md`](docs/product/VALIDATION-PROTOCOLS.md)).
- **An external security audit.**
- **A demo video.**

## Documentation

| Document | What it covers |
|---|---|
| [`docs/DEPLOY.md`](docs/DEPLOY.md) | Deploying both apps; what was verified |
| [`RUNBOOK.md`](RUNBOOK.md) | Configuration, fork and mainnet runs, operations |
| [`docs/architecture/MANIFEST-AND-TRUST.md`](docs/architecture/MANIFEST-AND-TRUST.md) | Manifest format and trust model |
| [`docs/security/THREAT-MODEL.md`](docs/security/THREAT-MODEL.md) | Threats and mitigations |
| [`docs/frontend/DESIGN-SYSTEM.md`](docs/frontend/DESIGN-SYSTEM.md) | Tokens, type, motion |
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
