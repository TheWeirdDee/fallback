# Manifest, release identity, approval, and the trust bootstrap

## Canonical JSON (every digest)
UTF-8, no whitespace, object keys sorted by UTF-16 code units (RFC 8785 order), values limited to `null`, booleans, well-formed strings, safe integers, arrays and plain objects. Floats, `undefined`, `NaN`, bigint, dates and lone surrogates throw. A digest is the literal string `sha256:<64 lowercase hex>`. Implementation `packages/core/src/canonical.ts`; vectors in `packages/core/test`.

## Manifest (`fallback.manifest/1`)
```json
{"appVersion":"1.0.0","chainId":196,"entryPath":"index.html","fallbackPath":"index.html",
 "files":[{"contentType":"text/css; charset=utf-8","path":"assets/styles.css","sha256":"0x…","size":379}, …],
 "schema":"fallback.manifest/1","sourceCommit":null}
```
- Paths: NFC, forward slashes, no `%`, `?`, `#`, `..`, `.`, empty segments, backslashes, bidi/invisible characters, reserved or Windows-special names, trailing dot/space; ≤ 240 characters; case-colliding paths rejected. Sorted by UTF-8 byte order.
- `sha256` is `0x…` (the registry's own format). `size` ≥ 1: empty files cannot exist on chain.
- `manifestDigest = digest(manifest)`: same build ⇒ same digest before and after publication.
- Provenance (timestamps, who) is **not** in the manifest and not in the digest; it lives in the release record as operator-supplied metadata and is labelled so in the UI.

## The manifest is published on chain
The canonical manifest bytes are written to the container at `.fallback/manifest.json`, **last**, after all files. Its presence therefore signals "all files written". The on-chain document's SHA-256 equals `manifestDigest`, so a viewer needs only the link and the chain to know what to expect, without contacting any Fallback server.

## Release identity
`releaseDigest = digest({schema:"fallback.release-identity/1", chainId, registry, container, circuits, tokenId, manifestDigest})`; `releaseId = "rel_" + first 24 hex`. It binds *what* (manifest) to *where* (chain, registry, container, circuit). It is **not** interchangeable with an on-chain file hash, a transaction hash or an approval signature, and the UI labels each as such.

## Approval (`fallback.approval-policy/1`, offchain signed)
The configured operator signs (EIP-191 `personal_sign`) this text, built by `approvalMessage()`:
```
Fallback release approval
Policy: fallback.approval-policy/1
Release: rel_…            Manifest digest: sha256:…      Chain ID: 196
Registry: 0x…             Container: 0x…                 Circuit: 0x…#<tokenId>
Version: 1.0.0            Nonce: <32 hex, single use>    Issued at: <ISO UTC>
Signing approves these exact files at this exact location as a recovery release.
It does not state that the code is safe, audited or free of vulnerabilities.
```
Guards (all re-run inside one DB transaction): release state `VERIFIED_READY`; latest independent run is `MATCH`, `independent=true`, for the same digest, container, registry, chain and environment; run completed ≤ 30 minutes ago; on mainnet the verified block must be at the chain's `safe` level; nonce unused and unexpired (10 min); signature recovers to the configured operator who is also the signed-in session. Approving supersedes any previous current release of the project atomically (unique index allows one `APPROVED_CURRENT` per project). Superseded releases keep their approval, events and files.

## Recovery link and trust bootstrap
`https://<recovery-origin>/r#<base64url(json)>` carries: environment, chain, registry, container, circuit, token, canonical name, release id, manifest digest, version, publisher label, approver address, nonce, issued-at, signature. The payload is in the URL **fragment**, which browsers never send to a server.

The visitor's browser (1) validates the payload shape, (2) recovers the signer from the signature and compares it with the approver in the link, (3) verifies the release from chain (same verifier as the operator side, with no manifest supplied: it reads `.fallback/manifest.json`, checks its digest equals the link's, then every file), (4) renders only verified bytes.

**The link is the trust anchor.** If the operator distributes it in advance through a channel that does not depend on the ordinary website, recovery works when the website and the dashboard are down. A forged link naming an attacker as approver is detectable only by comparing the displayed approver address with the one the publisher announced; the portal says so on screen.

## Verification algorithm (`packages/chain/src/verifier.ts`)
1. Check the claimed chain/registry; ask each node `eth_chainId`; exclude wrong-chain nodes; need ≥ 2 distinct operators.
2. Fresh TapeKit kernel with an empty cache. Resolve the name at a pinned block (second-highest head − 2) while reading both proxies' ERC-1967 implementation slots; refuse unless accepted.
3. Confirm status `ok` (opened and activated), and that container/circuit/token equal the release's claims.
4. List paths; read every file's bytes at the same block (quorum). Recompute SHA-256 and size locally.
5. Optional second read path: single-node `eth_call` via viem at the same block must agree on every `fileInfo`.
6. Read `.fallback/manifest.json`; digest must equal the approved digest; parse strictly; compare with the operator's manifest if supplied.
7. `compareToManifest`: MATCH only if every manifest file matches exactly, nothing extra exists, the fallback path matches and the manifest document is intact. Missing/incomplete/unreadable ⇒ PARTIAL; any mismatch or unexpected file ⇒ DIFFERENT; node problems ⇒ UNREACHABLE/INCONCLUSIVE with a reason.
8. Record safe-block finality and implementation observations (including factory drift) in the evidence.
