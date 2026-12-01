# Fallback

**Keep a separately retrievable copy of the static website release you approved.**

Fallback lets a team publish a static build to X Layer through TapeOut DeWEB, read the files back independently, compare every SHA-256 with a deterministic manifest, explicitly approve the verified release, and hand out a recovery link. A visitor opens that link with no wallet or account: their own browser re-verifies the files against the chain and, only on an exact match, opens a sandboxed static copy.

> **What it is not.** Not a malware detector, an audit, a universal website verifier, a wallet-transaction protector, or a restorer of dynamic applications. A hash match proves the bytes equal the approved release. It does not prove the code is free of bugs or malicious logic.

## Status
The [1 December 2026 audit](evidence/AUDIT-2026-12-01.md) found unresolved implementation and deployment gaps. The older quality-gate records below are historical; consult the audit for the latest reproduced checks and failures. This snapshot is not a clean release sign-off.

See [TASKS.md](TASKS.md) for what is implemented and the evidence for each item, [evidence/PHASE0-GO-NO-GO.md](evidence/PHASE0-GO-NO-GO.md) for the protocol feasibility result, and [MANUAL_ACTION_REQUIRED.md](MANUAL_ACTION_REQUIRED.md) for the one step that needs a human wallet (real X Layer mainnet publication).

## Layout
| Path | What |
|---|---|
| `apps/operator` | Dashboard, API, SQLite store, wallet sign-in, publish/verify/approve/share, evidence, drill |
| `apps/recovery` | Visitor portal and sandboxed viewer (static, no database, no cookies, no wallet code) |
| `packages/core` | Pure logic: path/ZIP validation, canonical manifest, identity, state machine, approval, status copy |
| `packages/chain` | X Layer config, independent verifier, publication planner, tx lifecycle, fault-injection RPC proxy (tests) |
| `packages/tapekit-kernel` | Vendored, hash-checked TapeKit kernel (MIT) pinned at `37c617e` |
| `packages/ui` | Design tokens and accessible components |
| `docs/` | PRD, architecture, security, frontend docs |
| `evidence/` | Real outputs: chain reads, fork runs, test reports, screenshots, accessibility |

## Quick start
```powershell
npm install
npm run dev                   # look at the pages: operator :3000, recovery :3100 (RUNBOOK section 2b)
npm run build                 # production build of both apps
npm run check                 # typecheck + lint + unit tests
npm run test:integration      # real contract bytecode on an anvil fork of X Layer
npm run test:e2e              # Playwright: operator + visitor journeys on the fork stack
```
Full setup, configuration, mainnet and fork runs, deployment and recovery: [RUNBOOK.md](RUNBOOK.md). Agent rules and pitfalls: [AGENTS.md](AGENTS.md). Decisions: [DECISIONS.md](DECISIONS.md).

## Honest labelling
Everything produced against a local fork is labelled "Fork test environment · not X Layer mainnet" in the UI, in evidence files and in recovery links. Mainnet publication has not been performed by the agent: it needs a human-held wallet and funds.
