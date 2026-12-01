# Phase 0 — feasibility go / no-go

Recorded 2026-11-22. Every claim below points at a saved artefact. Nothing here is a mock.

## Verdict

| Capability | Result | Evidence |
|---|---|---|
| X Layer chain id | **196 (`0xc4`)** confirmed by live `eth_chainId` on 3 independent-hostname RPCs (`rpc.xlayer.tech`, `xlayer.drpc.org`, `196.rpc.thirdweb.com`); `xlayerrpc.okx.com` timed out from this network | `chain/phase0-live-read-*.json` |
| Deployed bytecode (factory, opener, SiteRegistry proxy, DomainBinding proxy) | present on every RPC that answered | same |
| Proxy implementation identity | SiteRegistry impl `0xa85c4143…ea45f`, DomainBinding impl `0x5ebf29b8…347df` read from the ERC-1967 slot; both equal the upstream pinned list (TapeKit `37c617e`, TAP-10 Deployments) | same |
| **Read path against REAL mainnet data** | **PASS.** `2.2.0.tape` (container `0x25b20d3e…f6b3`, activated, third-party site). Kernel read with 2-operator agreement + implementation pin; second read through a separate code path (viem raw `eth_call`, single RPC, same pinned block); SHA-256 recomputed with Node `crypto`: `0xe0f21c08…00f0`, 26,993 bytes, 2 chunks, equals the on-chain digest | `chain/phase0-live-read-*.json`, `chain/raw/2.2.0.tape-index.html` |
| **Write path with REAL contract bytecode** | **PASS on a local anvil FORK of mainnet** (chain id 196). mint → tape-out → open → activate → `putFile`/`appendChunk` ×5 files (one 60,133 B / 3 chunks, one binary PNG) → independent kernel read-back: 5/5 files byte- and hash-identical | `fork/phase0-fork-cycle-*.json` |
| **Real X Layer MAINNET publication by Fallback** | **NOT DONE — `WAITING_FOR_HUMAN`.** Needs a wallet that holds OKB and owns a TapeOut circuit. See `MANUAL_ACTION_REQUIRED.md` | — |

**Decision: GO for the build, with the sponsor claim gated.** The read/verify design is proven on real mainnet bytes and the write design is proven on real bytecode. Fallback must not claim "published on X Layer mainnet" until the human step in `MANUAL_ACTION_REQUIRED.md` produces a real transaction that the app then independently verifies.

## Findings that change the design (all verified, none assumed)

1. **TapeKit SPEC v0.2 is BNB-only** (chain 56, `0xd006…`). X Layer constants come from the kernel's `XLAYER_MAINNET` (`kernel/src/config.js` @ `37c617e`) and TAP-10 "Deployments", and were then re-read live. No BNB address is used.
2. **The live X Layer factory implementation is `0x336e9f0f…4ae2a`**, which is *not* the factory implementation in the pinned kernel (`0xb41c1e76…`) or TAP-10 (`0x74956236…`). The factory was upgraded after the pinned commit. Site reads do not depend on it being pinned upstream, but Fallback therefore (a) records the observed factory implementation in every evidence bundle, (b) binds each release to the exact `container`, `circuits` and `tokenId` and re-derives the container with `opener.accountOf`, and (c) treats a factory implementation change after approval as a visible warning.
3. **`createCPU` reverts on the live factory** (empty revert data, with fee ≥ `deployFee()`). The third-party Cerebr notes say it works; the chain disagrees, so those notes are treated as stale. A new user must obtain a circuit on an *existing* CPU instead. The rehearsal does exactly that.
4. **Fees are read live, never hard-coded**: at the fork block `open()` = 0.08 OKB, `tapeout` = 0.0013 OKB, `mint` = mintPrice (0.01 on CPU 2) + 0.00066 OKB, `DomainBinding.monthlyFee()` = 0. Publishing the 5-file fixture used 15,177,516 gas ≈ 0.0003 OKB at 20,000,001 wei gas price. Rough total ≈ 0.093 OKB. Quote only after reading the chain.
5. **Public RPCs cap `eth_getLogs` at 100 blocks**, so event scanning is not usable for discovery. Fallback stores the container identity itself and reads state with `eth_call`.
6. **Real operators are few.** Only OKX and dRPC are independent; thirdweb appears to proxy OKX, and OKX also runs the sequencer (TAP-10 security notes). With strict agreement either one being down makes reads `UNAVAILABLE`. This is shown, not hidden: the product returns `INCONCLUSIVE`.
7. `SiteRegistry` is a UUPS proxy. A release is therefore only as durable as the pinned implementation; the UI states "published onchain" is not "immutable forever".

## Not proven yet (kept honest)

- A Fallback-initiated mainnet transaction, block and receipt.
- Behaviour under reorg on the real chain (X Layer latest blocks are sequencer-only until posted to Ethereum; reads pin `latest-2`, finality tag for "confirmed" is `safe`, per TAP-10 §2.1).
