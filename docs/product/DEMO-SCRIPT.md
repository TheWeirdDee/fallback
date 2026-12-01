# Demo script (target 2:00–2:30)

**No demo recording has been produced.** A recording needs a human at a screen, and the honest version of the film needs the real mainnet publication in `MANUAL_ACTION_REQUIRED.md`. This is the script to follow, with the on-screen evidence each beat needs. Every scene must be real product footage. If a replay of a recorded run is used because a live service is unavailable, label it "recording".

Two paths: **A. mainnet** (the real submission film) and **B. fork** (a rehearsal that can be filmed today; it must be labelled "Fork test environment · not X Layer mainnet" and must not be presented as a mainnet transaction).

| Time | Beat | Show (real UI) | Say |
|---|---|---|---|
| 0:00–0:12 | Person and moment | A release engineer with a static build ready (`tests/fixtures/sites/harbor-demo` zipped, or the team's real `dist/`). | "Your site is down or serving files you did not release. You need somewhere independent to send people." |
| 0:12–0:30 | Select and validate | Operator dashboard → New release → drop the .zip → inventory, accepted files, manifest digest under technical details. | "Fallback checks every path and file type and builds a deterministic manifest of SHA-256 hashes." |
| 0:30–0:55 | Publish | Check circuit → live fees → review plan dialog → wallet confirmations → per-transaction progress "sent, waiting to be mined" → mined. | "Your wallet signs; Fallback never holds a key. Nothing counts as published until the chain confirms." |
| 0:55–1:15 | Independent verification | Run independent verification → files match, pinned block, nodes, "upload buffer was not used". Approve is locked until this passes. | "A separate read path fetches the bytes from independent nodes and recomputes every hash." |
| 1:15–1:30 | Approve and share | Approve dialog → wallet signature → recovery link. | "Approval is a separate, signed act bound to this exact release. The link goes out before any incident." |
| 1:30–1:50 | Controlled outage | Recovery drill page (labelled controlled test) → alter the test fixture → ordinary origin mismatch beside "Files match the recorded manifest". | "This is a labelled test fixture, not an attack." |
| 1:50–2:10 | Visitor in a clean browser | New profile → open the recovery link → checks run → result → Open recovery version → sandboxed copy. | "No wallet, no account. The visitor's own browser verified it." |
| 2:10–2:25 | Honesty | Partial-functionality banner; the "live balances unavailable" line inside the copy; "What this means". | "It is a static copy. A match is not a statement that the code is safe." |

## Pre-flight checklist
- [ ] Path A: `MANUAL_ACTION_REQUIRED.md` completed; transaction hashes and the `evidence/chain/mainnet/` verification file exist.
- [ ] Browser profile for the visitor is clean (no wallet extension, no cookies).
- [ ] Screen shows the environment banner when on the fork.
- [ ] Record at least one real miss if one occurs (e.g. a node timing out) and keep it.
- [ ] No private data, balances or keys visible on screen.
