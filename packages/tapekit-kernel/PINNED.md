# Vendored TapeKit kernel

- Upstream: https://github.com/TapeOutProtocol/TapeKit (`kernel/src`, `kernel/index.d.ts`, `LICENSE`)
- Commit: `37c617e7e332787c8a32a81e4d7d05a28a06c156` (2026-10-22, "Processors frozen …")
- License: MIT (see `LICENSE`)
- Integrity: SHA-256 of every vendored file in `evidence/chain/tapekit-kernel-vendored.sha256`.
  Re-check with `npm run check:vendor`.
- Files are unmodified. Fallback adds behaviour in `packages/chain`, never by editing these files.
- Known drift (2026-11-22): the live X Layer factory implementation differs from `factorySeal.implementation` here.
  Site reads pin only the SiteRegistry and DomainBinding implementations, which still match. See DECISIONS D-005.
- Upstream constants for X Layer are `XLAYER_MAINNET` in `src/config.js`. The BNB constants in the SPEC are never used.
