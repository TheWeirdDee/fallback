# Fallback

A second way in to your website, verified on X Layer.

**When your site, domain or host goes down, Fallback gives your users a link that still opens the exact release you approved, checked against X Layer in their own browser.**

**Live:** [Homepage and dashboard](https://operator-production-23820637.up.railway.app) (Railway) · [Recovery portal](https://fallback-recovery.vercel.app) (Vercel, a different provider) · **Built on:** TapeOut DeWEB, X Layer (chain 196) · **Event:** X Layer TapeOut Accelerate, December 2026 · **License:** MIT

| For judges | |
|---|---|
| **Open a verified release** | _Pending: the first mainnet publication by Fallback has not happened yet. The real recovery link goes here the moment it exists; nothing is shown until then._ |
| **Release receipt** | _Pending, same reason: circuit, container, publication transactions, verification block, manifest digest and approval will be listed here with explorer links._ |
| **Demo video (≤ 3 min)** | _Not recorded yet._ |
| **Built during the event** | Everything: dashboard and API, recovery portal and sandboxed viewer, independent verifier, publication planner, in-app circuit acquisition, public site and all test suites (first files 22 November 2026). |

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
- **Try it.** Open the [recovery portal](https://fallback-recovery.vercel.app). No wallet needed. Or run the [read-only mainnet check](#verify-it-yourself) in one command.
- **What works today.** The whole journey runs end to end on a local fork of X Layer. The last fully-green browser run is 51 Chromium tests (1 December 2026); Chromium/Firefox/WebKit runs on 3 December surfaced failures that are now being reconciled ([see TASKS.md](TASKS.md)). The deployed portal reads X Layer mainnet live. The first release published to mainnet by Fallback is still to come ([what that needs](#what-is-not-done-yet)).

* * *

## Who it's for

Teams who need their users to reach a page they can trust **during an outage**. Fallback restores static content, so it fits pages that stay useful without a backend:

| Who | What they keep reachable |
|---|---|
| Web3 teams (protocols, DAOs, wallets) | **Incident pages, docs and emergency instructions**: how to withdraw, which contracts are real, what to ignore. Visitors can check them without trusting the host |
| Developers and release engineers | Every approved build pinned by hash somewhere the hosting provider does not control |
| Agencies | A recovery link per client site and an evidence report of what was approved, and when |
| Docs, status and marketing sites (Web2 included) | Any static site that has to stay reachable. Visitors never need a wallet |

It does **not** let users keep transacting: the recovery copy has no network access, wallet connection, API or backend.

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

**How long a link works.** A link identifies one approved release. It opens for as long as that release's exact files stay on X Layer; if they change it says so and refuses to open. Fallback never writes into a container that holds an approved release (current or superseded), so a newer release always goes into its own circuit and older links keep opening. The circuit owner could still change those files with other tools; the link would then show "Files differ", never the changed copy.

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
| DeWEB SiteRegistry (proxy) | [`0xd6efb7adcc9c83dc4924ad56f6a8e4e969b9adb6`](https://www.oklink.com/x-layer/address/0xd6efb7adcc9c83dc4924ad56f6a8e4e969b9adb6) | Files, chunks and the on-chain release manifest are written to your container and read back from it |
| SiteRegistry implementation (pinned) | [`0xa85c4143d1d4a77f54b8e4ecc9e6d1418afea45f`](https://www.oklink.com/x-layer/address/0xa85c4143d1d4a77f54b8e4ecc9e6d1418afea45f) | Checked through the ERC-1967 slot on every read; any other implementation stops verification |
| DomainBinding (proxy) | [`0x68809fd2fb343aa57d0aeb7f33defe477c9666f9`](https://www.oklink.com/x-layer/address/0x68809fd2fb343aa57d0aeb7f33defe477c9666f9) | Activates the circuit's on-chain name during setup; its implementation is pinned the same way |
| Container opener | [`0x536add8f30f03b69f6fbf29d425a816a0dc50106`](https://www.oklink.com/x-layer/address/0x536add8f30f03b69f6fbf29d425a816a0dc50106) | Opens the container for a TapeOut circuit your wallet owns; its fee is read live before you sign |
| TapeOut CPU factory and existing processors | read live | Fallback's dashboard can get a newcomer a circuit on an existing processor (mint one transistor, tape out a one-gate circuit), with fees read live and every transaction signed in the operator's own wallet |

The **TapeKit kernel** is vendored unmodified at commit `37c617e` and hash-checked in CI (`npm run check:vendor`); Fallback uses it for the independent read-back. Not used: FabX, TapeCode, TapeSend.

## Try it in a few minutes

No wallet, no install:

1. Open the [homepage](https://operator-production-23820637.up.railway.app) for the product tour.
2. Open the [recovery portal](https://fallback-recovery.vercel.app). This is what a visitor sees before pasting a link.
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
PROD_RECOVERY_URL=https://fallback-recovery.vercel.app \
npx playwright test -c tests/prod/playwright.config.ts
```

## Proof it's real

| Evidence | Where |
|---|---|
| Live mainnet read from a browser on the deployed portal (both operators responded, block pinned) | [`evidence/verification/prod-live-mainnet-read.json`](evidence/verification/prod-live-mainnet-read.json) |
| Production smoke tests (homepage, operator security, mainnet read) | [`evidence/verification/prod-smoke-2026-12-01.txt`](evidence/verification/prod-smoke-2026-12-01.txt) |
| Phase 0: X Layer contracts, implementation pins and a real DeWEB site read on mainnet; a full write cycle with the real contract bytecode on a fork | [`evidence/PHASE0-GO-NO-GO.md`](evidence/PHASE0-GO-NO-GO.md) |
| Browser test suite on a local X Layer fork, recovery portal served from its deployable static export (last green run: Chromium 51/51 on 1 Dec) | [`evidence/verification/e2e-results.json`](evidence/verification/e2e-results.json) |
| Cross-browser runs (Chromium/Firefox/WebKit, 3 Dec) with failures still being reconciled | [`evidence/verification/e2e-results-chromium-2026-12-03.json`](evidence/verification/e2e-results-chromium-2026-12-03.json), [`…-firefox-…`](evidence/verification/e2e-results-firefox-2026-12-03.json), [`…-webkit-…`](evidence/verification/e2e-results-webkit-2026-12-03.json) |
| Integration tests: 22/22 against real TapeOut bytecode on a fork pinned at block 77,353,000 | [`evidence/verification/integration-2026-12-01.txt`](evidence/verification/integration-2026-12-01.txt) |
| Accessibility scans (axe, WCAG 2.2 AA tags) | [`evidence/accessibility/`](evidence/accessibility/) |
| Build review (1 December 2026) and what was fixed. Not an external security audit, which is still pending | [`evidence/AUDIT-2026-12-01.md`](evidence/AUDIT-2026-12-01.md), [`DECISIONS.md`](DECISIONS.md) D-022 to D-027 |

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
| Revenue model, and why users would pay and keep using it | Open source (MIT) and free to self-host today. Planned paid tiers: CI publishing on every release, scheduled recovery drills, alerts when the live site stops matching, hosted recovery pages, multi-approver workflows. The work recurs with every release, which is why teams keep paying. Prices will be set after pilot interviews |
| Access link | [Homepage and dashboard](https://operator-production-23820637.up.railway.app) · [Recovery portal](https://fallback-recovery.vercel.app) |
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
