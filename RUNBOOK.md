# RUNBOOK

Exact setup, run, test, deploy and recovery instructions. Everything below was run on Windows 11, Node 24, npm 11 (2026-11-22). **This project is not under version control by the owner's rule; there are no git steps.**

## 1. Prerequisites
- Node ≥ 22.13 (uses built-in `node:sqlite`), npm ≥ 10.
- For integration/E2E tests only: [Foundry](https://book.getfoundry.sh/) `anvil` (default path `~/.foundry/bin/anvil`, override with `ANVIL_BIN`) and outbound HTTPS to `https://rpc.xlayer.tech` (the fork source).
- Browser for E2E: either `npx playwright install chromium`, or use an installed Chrome with `$env:PW_CHANNEL='chrome'` (this is what the recorded runs used; the Chromium download failed on the build machine). All recorded E2E ran on desktop Chrome only.
- **Windows:** run all Node tooling from PowerShell with an **uppercase** drive path (`C:\…`). See `AGENTS.md`.

## 2. Install
```powershell
cd C:\Users\DELL\Desktop\fallback
npm install
npm run check:vendor        # vendored TapeKit kernel is byte-identical to the pinned commit
```

## 2b. Look at the pages locally (quickest path)
```powershell
cd C:\Users\DELL\Desktop\fallback        # use the uppercase C:\ path
npm install
npm run dev          # operator http://localhost:3000 and recovery http://127.0.0.1:3100 (two hostnames on purpose), hot reload
npm run dev:chain    # optional, separate terminal: local anvil FORK of X Layer (test chain, no real funds) so publish/verify work
npm run build        # production builds of both apps
npm run start        # serve the production builds (after npm run build)
```
Pages: `http://localhost:3000/` is the public homepage (no sign-in needed); operator sign-in is `/login` and the workspace `/app`; visitors use the recovery portal at http://127.0.0.1:3100 (a different hostname, so the dashboard's cookie can never reach it). Set `NEXT_PUBLIC_PRODUCT_URL` when building the recovery portal so its "What is Fallback?" link points at your public site.

`npm run dev` defaults to the **fork test environment** (a banner says so) and enables a **local-preview sign-in**: on `http://localhost:3000/login` press "Open the dashboard (preview)" to see every page without a wallet extension. That button exists only when `NODE_ENV=development`, `FALLBACK_DEV_LOGIN=1` and the fork environment are all true; it is absent from production builds (verified: the endpoint returns 404). It cannot publish or approve, which still need a real wallet signature. To use a real wallet instead, set `FALLBACK_OPERATOR_ADDRESS` to your address first and sign in normally.

## 3. Configure (operator app, environment variables)
| Variable | Meaning |
|---|---|
| `FALLBACK_OPERATOR_ADDRESS` | **Required.** The wallet that may sign in, publish and approve (single approver). Public address only. |
| `FALLBACK_CHAIN_ENV` | `mainnet` (default) or `fork`. `mainnet` refuses localhost RPCs. |
| `FALLBACK_RPC_URLS` | Optional comma list. Default mainnet: `https://rpc.xlayer.tech,https://xlayer.drpc.org`. Reads need exact agreement from ≥2 different hostnames/operators. |
| `FALLBACK_OPERATOR_ORIGIN` / `FALLBACK_RECOVERY_ORIGIN` | Public origins of the dashboard and the recovery portal. **Must differ.** Defaults `http://localhost:3000` / `:3100` (use distinct hostnames in production so cookies cannot cross). |
| `FALLBACK_DB_PATH` | SQLite file. Default `.data/fallback.db` under the app's working directory. |

Recovery portal (build-time, no secrets): `NEXT_PUBLIC_FALLBACK_ENV` (`mainnet`|`fork`), `NEXT_PUBLIC_RPC_URLS` (comma list; its origins are added to the CSP `connect-src`), optional `NEXT_PUBLIC_TRUSTED_APPROVERS` (comma list; other approvers show "Publisher identity not recognized").

## 4. Run against X Layer MAINNET (needs the human wallet step)
```powershell
$env:FALLBACK_OPERATOR_ADDRESS = '0xYourOperatorAddress'
$env:FALLBACK_OPERATOR_ORIGIN  = 'https://dashboard.example.org'
$env:FALLBACK_RECOVERY_ORIGIN  = 'https://recovery.example.org'
npm run build:operator ; npm run build:recovery
npm run start:operator          # :3000
npm run start:recovery          # :3100
```
Sign in with the operator wallet, create a release, follow the steps. See `MANUAL_ACTION_REQUIRED.md` for costs and prerequisites. After publishing, re-check read-only from any machine:
```powershell
node scripts/phase0-live-read.mjs <circuit-name>      # independent read + SHA-256 of a published site
```

## 5. Run the full stack against a LOCAL FORK (test environment, no real funds)
```powershell
npm run build:e2e               # builds operator + recovery configured for the fork stack
npm run stack:e2e               # anvil fork + 2 fault proxies + both apps; prints READY with URLs
# operator: http://operator.localhost:3000   recovery: http://recovery.localhost:3100
# the throwaway wallet key is written to .data/e2e/wallet.json (fork-only, no value)
```

## 6. Tests
```powershell
npm run typecheck               # all packages and apps
npm run lint
npm run test:unit               # packages/*/test (no network)
npm run test:integration        # tests/integration: real contract bytecode on an anvil fork, incl. all negative paths
npm run test:e2e                # Playwright against the fork stack (builds first: npm run build:e2e)
npm run check                   # typecheck + lint + unit
```
Integration files run sequentially (`--no-file-parallelism`) because they share `FORK_PORT` and each file owns its fork setup/teardown. Keep this flag when running the suite directly; parallel files can stop Anvil while another file is still using it.

Evidence is written to `evidence/` (`verification/`, `accessibility/`, `frontend/`, `chain/`, `fork/`).

## 7. Data and recovery
- SQLite file at `FALLBACK_DB_PATH` (WAL mode). Back it up with the app stopped (`copy` the `.db`, `-wal`, `-shm` files). Migrations apply automatically at start (`schema_migrations`).
- Verification stuck in `VERIFYING` after a crash is closed as inconclusive on the next run (3-minute rule).
- **The recovery portal needs neither the dashboard nor its database.** It needs only static hosting plus a recovery link and chain RPC access. If the dashboard is down, existing recovery links keep working.
- If both default RPC operators are unreachable, the portal shows "Verification unavailable" (never a pass). Add your own node by rebuilding with `NEXT_PUBLIC_RPC_URLS`.
- Rotating the approver: change `FALLBACK_OPERATOR_ADDRESS` and restart; releases approved by the old key keep their recorded approver and recovery links name it. There is no silent trust transfer: publish and distribute a new link.

## 8. Deployment notes
- Deploy `apps/operator` (Node server, needs a persistent disk for SQLite) and `apps/recovery` (static output; any static host) on **different origins**. Set the security headers from each `next.config.ts` at your host if you serve the static export.
- Put TLS in front of both. The operator session cookie is `Secure; HttpOnly; SameSite=Strict` when `FALLBACK_OPERATOR_ORIGIN` is https.
- Never put a node URL with an API key in `NEXT_PUBLIC_RPC_URLS`: it is public by design.


## Deploy
See [docs/DEPLOY.md](docs/DEPLOY.md): the operator app on a Node host with a persistent volume, the recovery portal as a static export (`npm run build:static -w @fallback/recovery`) on any static host, on two different hostnames.
