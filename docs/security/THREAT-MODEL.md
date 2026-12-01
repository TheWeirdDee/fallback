# Threat model and trust boundaries

What Fallback defends, how, where the test is, and what it cannot do.

## Assets and actors
- **Approved release** (static files + manifest digest) and its on-chain location (container).
- **Operator wallet** (publishes, approves). **Visitor** (no account). **Malicious site content** (anything in an uploaded build). **Compromised ordinary website**. **Lying or failing RPC nodes**. **Contract upgrader** (TapeOut owner).

## Boundaries
1. Browser wallet ⇄ operator app: the wallet signs; the app never holds a key. Wallet code exists only in `apps/operator`.
2. Operator origin ⇄ recovery origin: different origins and hostnames; the recovery app has no cookies, database or secrets. Test: `03-visitor` (no cookie header ever reaches the recovery origin; works with the operator origin blocked).
3. Recovery portal ⇄ untrusted site code: sandboxed iframe (`allow-scripts` only, opaque origin) + CSP `connect-src 'none'`. Test: `03-visitor` probes parent DOM, storage, network, `window.ethereum` from inside the frame.
4. Client ⇄ chain: ≥2 independent operators must return identical answers at one pinned block; ERC-1967 implementations pinned. Tests: `tests/integration/verify.test.ts`.

## Threats and controls
| # | Threat | Control | Evidence |
|---|---|---|---|
| T1 | Upload with traversal/absolute/duplicate/ambiguous paths | strict path rules; reject, never repair | `packages/core/test` (path, validate) |
| T2 | Zip bomb, symlink, encrypted or legacy-encoded entries, oversized archive | own central-directory reader, limits before and during inflate, CRC check | `validate.test.ts` |
| T3 | Secrets in a build | pattern scan (keys, tokens, key files); matched text never echoed; UI says the scan is not a guarantee | `validate.test.ts`, E2E 3 |
| T4 | Untrusted site code attacks the viewer, operator or user | sandbox without `allow-same-origin`, CSP, no wallet injected by Fallback, blob: resources from verified bytes only | E2E 10 |
| T5 | Operator session theft / CSRF | httpOnly SameSite=Strict cookie, Origin check on every mutation, wallet-signature login with single-use nonce, rate limits | E2E 01 |
| T6 | Approve something unverified, stale, or different | server-side guard re-run inside a DB transaction; digest/container/registry/chain/environment binding; 30-minute freshness; mainnet requires `safe` finality | `release.test.ts`, E2E 5 and 7 |
| T7 | Replay of an approval | single-use nonce (unique constraint), signature binds release id + every identity field | `release.test.ts` |
| T8 | One lying RPC | exact agreement of ≥2 operators; any disagreement → `INCONCLUSIVE`, never a vote | integration, E2E 11c |
| T9 | Wrong chain / stale node | per-node `eth_chainId`; pin-lag limit | integration, E2E 11d |
| T10 | Contract implementation swapped | pinned implementation list; unknown → refuse (fail closed) | integration, E2E 11f |
| T11 | Bytes on chain differ from approved | SHA-256 + size recomputed independently, extra/missing files detected, manifest document itself digest-checked | integration, E2E 7, 11a, 11b |
| T12 | Verification uses the upload buffer (self-confirmation) | verifier takes only identity + digest; fresh kernel; test asserts independence | integration |
| T13 | Fake success from pending/unconfirmed publication | lifecycle classifier; state advances only on confirmed receipts + chain state | `lifecycle.test.ts`, E2E 4 |
| T14 | History rewriting | append-only event table and immutable approvals enforced by triggers | `apps/operator/src/lib/db.ts` |
| T15 | Forged recovery link | link is the trust anchor and must be distributed out of band; the portal shows the approver address and says it cannot know who controls it; optional approver allow-list | E2E visitor forged-link tests; Known limitations |

| T16 | Local preview sign-in used to bypass authentication | opt-in env flag, `NODE_ENV=development` only, fork environment only, 404 otherwise; it cannot sign anything | manually verified: absent in a production build (endpoint 404, button hidden) |

## Known limitations (stated in product)
- A forged link that points at the real, unmodified files verifies as a match and shows the forger's approver address. Fallback cannot know who owns an address. Mitigation: publish the real link permanently in a channel users trust; configure `NEXT_PUBLIC_TRUSTED_APPROVERS`.
- Two node operators (OKX and dRPC) are the only independent defaults; either being down yields "verification unavailable". Reads can be defeated if both lie.
- Contracts are upgradeable; a verified release is only as durable as the pinned implementations. The container owner can change or remove files; Fallback reports that as a mismatch.
- A match is not safety. Browser extensions can inject code into frames independent of Fallback.
- Offchain signed approval, not an onchain anchor (DECISIONS D-008).
- ES-module graphs with import cycles may not load in the viewer (best-effort specifier rewriting).

## Not reviewed
No external penetration test or audit has been performed. No claim of security grade is made.
