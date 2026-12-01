# Deploying Fallback

Two independent deployments, on two different hostnames:

| Part | What it is | Runtime | Needs |
|---|---|---|---|
| **Operator app** (`apps/operator`) | Public homepage (your hackathon access link), operator dashboard, API | Long-running Node 24 server | HTTPS, a **persistent disk** for SQLite, environment variables |
| **Recovery portal** (`apps/recovery`) | The page visitors open from a recovery link | **Static files** (`apps/recovery/out`) | Any static host; must send the security headers in `out/_headers` |

Why two hostnames: the recovery portal must keep working when your main site or the dashboard is down, and it must never receive the dashboard's session cookie. Browsers share cookies across ports, so **different ports on one hostname are refused at startup**. A subdomain is fine (the session cookie is host-only). For maximum independence, put the recovery portal on a **different registrable domain**, so an expired or hijacked main domain cannot take it down.

Example used below: operator `https://fallback.example`, recovery `https://recover.fallback.example`. Replace with your own.

---

## 1. Recovery portal (static)

### Build
From the repository root (Node 22.13+ or 24):
```bash
npm ci
NEXT_PUBLIC_FALLBACK_ENV=mainnet \
NEXT_PUBLIC_PRODUCT_URL=https://fallback.example \
npm run build:static -w @fallback/recovery
```
PowerShell:
```powershell
$env:NEXT_PUBLIC_FALLBACK_ENV='mainnet'; $env:NEXT_PUBLIC_PRODUCT_URL='https://fallback.example'
npm run build:static -w @fallback/recovery
```
Output: `apps/recovery/out/` with `index.html`, `r.html` (and `r/index.html`), `404.html`, `_next/…`, and `_headers`.

Optional build settings (all public by design, never secrets):
- `NEXT_PUBLIC_RPC_URLS`: comma list of X Layer RPC URLs (default `https://rpc.xlayer.tech,https://xlayer.drpc.org`; at least two different operators).
- `NEXT_PUBLIC_TRUSTED_APPROVERS`: comma list of approver addresses this portal should recognise by name.

### Host it (pick one)
- **Cloudflare Pages** (recommended): create a project, upload `apps/recovery/out` (Direct Upload) or connect the repo with build command `npm ci && npm run build:static -w @fallback/recovery`, output directory `apps/recovery/out`, environment variables as above. Pages reads `_headers` automatically. Add the custom domain `recover.fallback.example`.
- **Netlify**: same: publish directory `apps/recovery/out`; Netlify reads `_headers`.
- **Your own server / Docker**: `docker build -f Dockerfile.recovery --build-arg NEXT_PUBLIC_FALLBACK_ENV=mainnet --build-arg NEXT_PUBLIC_PRODUCT_URL=https://fallback.example -t fallback-recovery .` then run it behind HTTPS on port 3100. The image serves the export with `scripts/serve-static.mjs`, which applies `_headers`. Or run `npm run serve:static -w @fallback/recovery` directly.
- **Vercel or any host that ignores `_headers`**: copy every line of `out/_headers` into that host's header configuration for all paths. The pages also carry the CSP in a `<meta>` tag, but `X-Frame-Options`/`frame-ancestors` only work as real headers.

### Check it
- `https://recover.fallback.example/` shows "Open a recovery link".
- `curl -sI https://recover.fallback.example/r` shows `Content-Security-Policy`, `X-Frame-Options: DENY`, `X-Content-Type-Options: nosniff`, `Referrer-Policy: no-referrer`.

---

## 2. Operator app (homepage + dashboard)

### Environment (set for BOTH build and runtime)
The public pages are pre-rendered at build time and include the recovery portal's address, so the build must see the same values as the running server.
```bash
FALLBACK_CHAIN_ENV=mainnet
FALLBACK_OPERATOR_ADDRESS=0xYourOperatorWallet        # public address only; never a private key
FALLBACK_OPERATOR_ORIGIN=https://fallback.example
FALLBACK_RECOVERY_ORIGIN=https://recover.fallback.example
FALLBACK_DB_PATH=/data/fallback.db                    # on a persistent volume
FALLBACK_PUBLISHER_NAME=Your project name             # shown on recovery links
# optional: FALLBACK_RPC_URLS=https://rpc.xlayer.tech,https://xlayer.drpc.org
```
Never set `FALLBACK_DEV_LOGIN` in production (the preview sign-in only exists in development builds on a fork anyway).

### Build and start
```bash
npm ci
npm run build -w @fallback/operator
npm run start -w @fallback/operator      # listens on $PORT (default 3000)
```

### Host it (pick one)
It needs a server process **and a disk that survives restarts** (SQLite). Serverless platforms without a persistent filesystem (Vercel functions, Netlify functions) will lose the database.
- **Railway / Render / Fly.io**: create a service from the repo (or from `Dockerfile.operator`), attach a volume mounted at `/data`, set the environment above (Railway and Render expose variables to the build too; with Docker pass them as `--build-arg` as shown in the Dockerfile header), set the start command to `npm run start -w @fallback/operator`, add the custom domain `fallback.example`.
- **A VPS**: `docker build -f Dockerfile.operator --build-arg … -t fallback-operator .` then `docker run -d -p 3000:3000 -v fallback-data:/data --env-file .env fallback-operator`, behind Caddy or nginx for HTTPS.

### Check it
- `https://fallback.example/` shows the homepage; its "I have a recovery link" button points at `https://recover.fallback.example`.
- `https://fallback.example/login` shows "Connect wallet and sign in". The footer note about a test chain must **not** appear (it only shows on a fork).
- Back up `/data/fallback.db` (release records, evidence, approvals).

---

## 3. First mainnet release (your wallet, real OKB)

Follow `MANUAL_ACTION_REQUIRED.md`, action 1. In short: sign in at `/login` with the operator wallet, **New recovery release**, upload a static build, publish into a TapeOut circuit your wallet owns (fees are read live and shown before you sign), run independent verification, approve, copy the recovery link, open it in a private window, and check it says "Files match the recorded manifest". Then put both URLs and the recovery link into `docs/product/SUBMISSION.md` section 3 and the hackathon form.

Note: a new release cannot be published into the container that holds the current approved release (the app refuses with "Choose a different circuit"). Use a new circuit for each release you want to keep recoverable.

---

## 4. Optional: host the recovery portal on TapeOut DeWEB

The recovery portal is a plain static site, so it can be published to X Layer through Fallback itself (zip `apps/recovery/out` and publish it as a release). This is **not verified**: how a DeWEB gateway serves `_headers`, the CSP, and the `/r` route has not been tested. If you try it, test a recovery link end to end before announcing it.

---

## What was verified before writing this (1 December 2026)

- On Linux (WSL Ubuntu 24.04, Node 22): clean `npm ci`, vendor check, typecheck, lint, unit tests, a mainnet-configured static export of the recovery portal served by `scripts/serve-static.mjs` (status codes, `/r`, 404, headers), and a production build of the operator app. Log: `.data/ci-linux2.log` (local, not published: `.data` is ignored).
- The full Playwright suite runs against the **static export** of the recovery portal, served by the same `serve-static.mjs`, on a local fork of X Layer.
- **Not verified:** the Docker images (no Docker on the build machine), any specific hosting provider, and anything on X Layer mainnet.
