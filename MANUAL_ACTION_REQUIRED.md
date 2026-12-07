# MANUAL ACTION REQUIRED

Actions that need a human (`docs/product/SUBMISSION.md`).

1. ~~**Real X Layer mainnet publication.**~~ **Done on 7 December 2026**: release `1.0.0` published on circuit `29.2.2.tape`, independently verified MATCH and approved by `0x97f32Ba0b4DD5c274DFD9C2A7e6Aa403a9B7dE8d`. Recovery link re-verified read-only (`evidence/chain/mainnet/verify-rel_76946110…json`). The step-by-step below is kept as the record of how it was done.
2. ~~**Public access link.**~~ Done on 1 December 2026: https://operator-production-23820637.up.railway.app (homepage and dashboard) on Railway and https://fallback-recovery.vercel.app (recovery portal) on Vercel. `FALLBACK_OPERATOR_ADDRESS` is set on Railway (service `operator`) to `0x97f32Ba0b4DD5c274DFD9C2A7e6Aa403a9B7dE8d` with `FALLBACK_CHAIN_ENV=mainnet`.

# 1. Real X Layer mainnet publication

**Status: DONE (7 December 2026).**

## What you must do
Publish the demo release to X Layer **mainnet** from a wallet you control, using the Fallback operator app's *Publish* step. That wallet must (a) hold ≈ 0.1 OKB, and (b) own a TapeOut circuit NFT on an existing X Layer CPU whose container is opened and activated.

## Why the agent cannot do it
It requires a transaction signed by your wallet and spending your OKB. The agent never receives private keys, seed phrases or passwords, and must not spend funds without you.

## Environment
- Chain: X Layer mainnet, chain id **196** (live `eth_chainId` = `0xc4`).
- Contracts (verified live 2026-11-22, `evidence/chain/`): SiteRegistry proxy `0xd6efb7adcc9c83dc4924ad56f6a8e4e969b9adb6` (impl `0xa85c4143d1d4a77f54b8e4ecc9e6d1418afea45f`), opener `0x536add8f30f03b69f6fbf29d425a816a0dc50106`, DomainBinding proxy `0x68809fd2fb343aa57d0aeb7f33defe477c9666f9` (impl `0x5ebf29b80789e548907c707530c3c7607c4347df`).

## Steps (the app now exists; every step below was exercised on a fork with a test wallet)
1. **Use the deployed site; it is already on mainnet.** Open https://operator-production-23820637.up.railway.app/login. Railway is set to `FALLBACK_CHAIN_ENV=mainnet` with the operator address above, and the Vercel recovery portal is built for mainnet. Before signing anything, check the dashboard does **not** show the "Fork test environment" label and that your wallet is on **X Layer, chain id 196**. If you run it locally instead, the default launcher is the **fork**: you must set every one of these explicitly (PowerShell, `C:\` path) and the recovery setting is read at **build** time:
   `$env:FALLBACK_CHAIN_ENV='mainnet'; $env:NEXT_PUBLIC_FALLBACK_ENV='mainnet'; $env:FALLBACK_OPERATOR_ADDRESS='0xYourAddress'; $env:FALLBACK_OPERATOR_ORIGIN='https://<dashboard-host>'; $env:FALLBACK_RECOVERY_ORIGIN='https://<recovery-host>'`
   then `npm run build:operator; npm run build:recovery; npm run start:operator; npm run start:recovery` (see `RUNBOOK.md`; the two origins must differ).
   **No circuit yet?** On the Publish step open **"Don't own a circuit yet?"**: the dashboard finds an existing processor with capacity, shows the mint and tape-out fees read live, and you sign both in your wallet. It then fills in your new circuit name and offers the open/activate setup.
2. Open the dashboard, **Connect wallet and sign in** (a signature only, no transaction). The wallet must be the address you configured.
3. **New recovery release**: drop a static build `.zip`, enter publisher and version, **Check build**. Recommended first release: zip `examples/incident-page` (Fallback's own emergency page; a real page that stays useful during an outage). Measured with the product's own planner on 3 December 2026 (`node --experimental-strip-types scripts/plan-size.mjs examples/incident-page`): 1 file, 4,128 bytes, **3 transactions**, estimated 1.74M gas ≈ 0.000034 OKB at the live gas price of 20,000,001 wei (an estimate; the real receipts are recorded). Almost all of the ~0.1 OKB budget is TapeOut's one-time circuit and container setup, read live before you sign.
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
