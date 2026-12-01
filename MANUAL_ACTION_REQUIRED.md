# MANUAL ACTION REQUIRED

Two actions need a human. Both block a strong hackathon submission (`docs/product/SUBMISSION.md`).

1. **Real X Layer mainnet publication** (below).
2. **Public access link.** The event requires an access link for websites and tools. Follow [docs/DEPLOY.md](docs/DEPLOY.md): the operator app (public homepage + dashboard) on a Node host with a persistent volume, the recovery portal as a static export on any static host, on two **different hostnames** (the app refuses one hostname with two ports). Needs a hosting account and DNS that the agent does not have. Put both URLs in `docs/product/SUBMISSION.md` section 3.

# 1. Real X Layer mainnet publication

**Status: WAITING_FOR_HUMAN (all other work continues).**

## What you must do
Publish the demo release to X Layer **mainnet** from a wallet you control, using the Fallback operator app's *Publish* step. That wallet must (a) hold ≈ 0.1 OKB, and (b) own a TapeOut circuit NFT on an existing X Layer CPU whose container is opened and activated.

## Why the agent cannot do it
It requires a transaction signed by your wallet and spending your OKB. The agent never receives private keys, seed phrases or passwords, and must not spend funds without you.

## Environment
- Chain: X Layer mainnet, chain id **196** (live `eth_chainId` = `0xc4`).
- Contracts (verified live 2026-11-22, `evidence/chain/`): SiteRegistry proxy `0xd6efb7adcc9c83dc4924ad56f6a8e4e969b9adb6` (impl `0xa85c4143d1d4a77f54b8e4ecc9e6d1418afea45f`), opener `0x536add8f30f03b69f6fbf29d425a816a0dc50106`, DomainBinding proxy `0x68809fd2fb343aa57d0aeb7f33defe477c9666f9` (impl `0x5ebf29b80789e548907c707530c3c7607c4347df`).

## Steps (the app now exists; every step below was exercised on a fork with a test wallet)
1. Build and start with mainnet settings (PowerShell, `C:\` path):
   `$env:FALLBACK_OPERATOR_ADDRESS='0xYourAddress'; $env:FALLBACK_OPERATOR_ORIGIN='https://<dashboard-host>'; $env:FALLBACK_RECOVERY_ORIGIN='https://<recovery-host>'`
   then `npm run build:operator; npm run build:recovery; npm run start:operator; npm run start:recovery` (see `RUNBOOK.md`; the two origins must differ). For a quick local look you may keep the default `localhost` ports, but use distinct hostnames before sharing links.
2. Open the dashboard, **Connect wallet and sign in** (a signature only, no transaction). The wallet must be the address you configured.
3. **New recovery release**: drop a static build `.zip` (for example zip `tests/fixtures/sites/harbor-demo`), enter publisher and version, **Check build**.
4. **Publish**: enter your circuit name (like `27.2.2.tape`), **Check circuit**. If the container is not opened/activated the page lists the required transactions with **live fees** (read from chain; on 2026-11-22 opening cost 0.08 OKB and `monthlyFee` was 0). If you do not own a circuit yet, mint one on an existing X Layer processor first (the TapeOut app or the in-repo `scripts/phase0-fork-cycle.mjs` shows the exact calls: `transistors.mint(0,1)` then `circuits.tapeout(0x00000002000003,2,1)`; `createCPU` reverts on the live factory).
5. **Review publication plan**, read the dialog (estimated gas is labelled an estimate), **Start publishing**, and approve each wallet prompt after checking chain id **196** and the displayed contract/container.
6. Wait for the page to show *Published, but not yet verified*, then **Run independent verification**. On mainnet, approval additionally requires the verified block to reach the chain's `safe` level (a few minutes on X Layer): re-verify if the page says so.
7. **Approve release** (wallet signature), copy the recovery link, open it in a clean browser profile.
8. Tell the agent the circuit name and paste the recovery link (no secrets). The agent runs `node scripts/verify-release.mjs "<link>"` (read-only) and records `evidence/chain/mainnet/`.

## Exact values requested
No private value. You approve transactions in your wallet; the app displays each `to`, `value`, and calldata summary before you sign.

## Expected result and how the agent verifies
- A transaction hash + block for each step, a `FileSet` per file, and the app reporting `Files match the recorded manifest` from an independent quorum read at a pinned block.
- Evidence is saved under `evidence/chain/mainnet/`. The agent re-runs `npm run verify:release -- "<recovery link>"` itself (read-only) before any claim is made.

## Already complete / can continue meanwhile
Phase 0 read proof on real mainnet bytes; full write rehearsal on a fork; all application work uses the fork environment until you complete this step.

## One question
Do you want to run the mainnet publish yourself in the app (recommended), or supply a funded burner key via an environment variable you control?
