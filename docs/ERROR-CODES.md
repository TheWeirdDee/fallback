# Fallback operator error codes

Every state-changing API returns a machine-readable `code` plus a human `message`. The `code` is stable; the message may be reworded. These are the operator-side codes (the recovery portal has its own status wording in `packages/core/src/status.ts`).

## Request and session

| Code | HTTP | Meaning | What to do |
|---|---|---|---|
| `BAD_ORIGIN` | 403 | The request did not come from the operator dashboard origin. | Nothing; this is a rejected cross-site request. |
| `UNAUTHENTICATED` | 401 | No valid operator session. | Sign in with the operator wallet. |
| `PREVIEW_SESSION` | 403 | A development preview session tried to mutate state. | Sign in with the real operator wallet (publishing/verify/approve are disabled for previews). |
| `RATE_LIMITED` | 429 | Too many requests to one endpoint. | Wait a moment and retry. |
| `TOO_LARGE` | 413 | Request body exceeded the limit. | Reduce the upload / payload. |
| `BAD_JSON` | 400 | The body is not valid JSON. | Fix the request. |

## Release lifecycle

| Code | HTTP | Meaning | What to do |
|---|---|---|---|
| `NOT_FOUND` | 404 | Release does not exist. | Check the release id / URL. |
| `STALE_VERSION` | 409 | The release changed while your action was running. | Reload and retry. |
| `ILLEGAL_TRANSITION` | 409 | The action is not allowed in the release's current state. | Follow the step order in the dashboard. |
| `DUPLICATE_RELEASE` | 409 | This exact build is already prepared for this container. | Open the existing release instead. |
| `NO_PLAN` | 409 | There is no publication plan yet. | Choose the circuit first. |
| `INVALID_HASH` / `UNKNOWN_TX` | 400 | A transaction hash is malformed or not part of this plan. | Retry from the publish step. |
| `INVALID_PUBLISHER` / `INVALID_VERSION` / `INVALID_COMMIT` | 400 | A supplied field failed validation. | Correct the field (publisher 1–80 chars, valid version, 7–64 hex commit). |

## Circuit and publishing

| Code | HTTP | Meaning | What to do |
|---|---|---|---|
| `CIRCUIT_NOT_FOUND` | 400 | The circuit name could not be read on chain. | Check the name (e.g. `29.2.2.tape`) and that it exists. |
| `CHAIN_UNAVAILABLE` | 502 | Could not read the TapeOut processors right now. | Retry shortly. |
| `NO_CAPACITY` | 409 | No existing processor can mint a new transistor. | Retry later or use a circuit you already own. |
| `TX_NOT_FOUND` | 404 | The transaction is not mined yet. | Wait for confirmation, then retry. |
| `TX_REVERTED` | 409 | The tape-out transaction reverted. | Retry; no circuit was created. |
| `NO_CIRCUIT` | 409 | The transaction did not tape out a circuit for your wallet. | Verify the wallet and processor. |
| `CONTAINER_IN_USE` | 409 | The container holds an approved release (current or superseded). | Publish into a different circuit; existing recovery links must keep working. |
| `CHAIN_READ_FAILED` | 503 | The container's existing files could not be read. | Retry; nothing was changed. |

## Verification and approval

| Code | HTTP | Meaning | What to do |
|---|---|---|---|
| `VERIFICATION_IN_PROGRESS` | 409 | A verification run is already running. | Wait for it to finish. |
| `APPROVAL_BLOCKED` | 409 | Approval guards failed (state, verdict, identity, or finality). | The message lists the exact blocker; re-verify once the chain is final. |
| `NOT_CONFIGURED` | 500 | `FALLBACK_OPERATOR_ADDRESS` is not set. | Set it and restart. |
| `UNKNOWN_CHALLENGE` | 400 | The approval request is unknown or for another release. | Start the approval again. |
| `REPLAYED` | 409 | The approval nonce was already used. | Start the approval again. |
| `EXPIRED` | 410 | The approval request expired (10 min). | Start the approval again. |
| `BAD_APPROVAL` | 403 | The signature or signer is invalid. | Sign with the configured operator wallet. |
| `IDENTITY_CHANGED` | 409 | The release identity changed after the approval request. | Re-verify and approve again. |
| `NOT_APPROVED` | 409 | A recovery link exists only for an approved release. | Approve first. |
| `LINK_INVALID` | 500 | The recovery link could not be decoded. | Regenerate the link. |

## Recovery drill

| Code | HTTP | Meaning | What to do |
|---|---|---|---|
| `BAD_MODE` | 400 | Unknown drill fixture mode. | Use `normal`, `altered` or `down`. |
| `NOT_ELIGIBLE` | 409 | A drill needs a verified or approved release. | Verify a release first. |
| `VERIFY_FAILED` | 502 | The drill's verification failed. | Retry; the underlying reason is in the message. |

All codes are emitted by `apps/operator/src/lib/service.ts` and `apps/operator/src/lib/http.ts`; the drill codes by `apps/operator/src/lib/drill.ts`. State transitions are enforced centrally in `packages/core/src/state.ts`.
