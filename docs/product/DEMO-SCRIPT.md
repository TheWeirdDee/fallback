# Demo script (target 2:40, hard limit 3:00: the event recommends no more than three minutes)

**A demo recording has been produced:** `demo/out/fallback-demo-final.mp4` (Remotion + Cartesia narration, 176s, 1080p). It is a **real screen recording of the app working end to end**, captured click by click on the local fork stack (`demo/capture/journey.capture.ts` driving the production build from `npm run stack:e2e`), not a slideshow. Every transaction, hash, fee and result on screen came from that run; the recorded browser is pinned to the fork test chain, and the frame and UI banner say so ("not X Layer mainnet"). Eleven steps in order: sign in with the wallet → choose a static ZIP → build checked and manifest digest → circuit check with live fees → container setup signed in the wallet → publish with per-transaction progress → independent verification at a pinned block → approval signature → recovery link → a visitor opening the link in a clean browser and the sandboxed copy → the evidence page. The real mainnet publication (`1.0.0`, D-031) is separate: recording on mainnet would spend funds, so the demo uses a throwaway fork wallet.

To rebuild: `node demo/scripts/generate-narration.mjs` (writes and normalises the narration, then measures durations; needs `CARTESIA_API_KEY` in `demo/.env`), re-record with `npm run stack:e2e` running plus `npx playwright test --config demo/capture/playwright.capture.config.ts`, and render with `npm run render` in `demo/`. Recording evidence: `evidence/verification/demo-walkthrough-2026-12-07.log` and `demo-walkthrough-timeline-2026-12-07.json`. The shot-by-shot plan below is retained as the longer narrative the recording draws on.

Two paths: **A. mainnet** (the real submission film — now filmable, use the approved release `1.0.0` and its recovery link) and **B. fork** (a rehearsal; it must be labelled "Fork test environment · not X Layer mainnet" and must not be presented as a mainnet transaction).

| Time | Beat | Show (real UI) | Say |
|---|---|---|---|
| 0:00–0:12 | Person and moment | A protocol team's **incident page** (a small static page: "what happened, which contract is real, how to withdraw safely") ready to publish. | "Your site is down or serving files you did not release. Your users need instructions they can check, from somewhere your host can't touch." |
| 0:12–0:30 | Select and validate | Operator dashboard → New release → drop the .zip → inventory, accepted files, manifest digest under technical details. | "Fallback checks every path and file type and builds a deterministic manifest of SHA-256 hashes." |
| 0:30–0:55 | Publish | Check circuit → live fees → review plan dialog → wallet confirmations → per-transaction progress "sent, waiting to be mined" → mined. | "Your wallet signs; Fallback never holds a key. Nothing counts as published until the chain confirms." |
| 0:55–1:15 | Independent verification | Run independent verification → files match, pinned block, nodes, "upload buffer was not used". Approve is locked until this passes. | "A separate read path fetches the bytes from independent nodes and recomputes every hash." |
| 1:15–1:30 | Approve and share | Approve dialog → wallet signature → recovery link. | "Approval is a separate, signed act bound to this exact release. The link goes out before any incident." |
| 1:30–1:50 | Controlled outage | Recovery drill page (labelled controlled test) → alter the test fixture → ordinary origin mismatch beside "Files match the recorded manifest". | "This is a labelled test fixture, not an attack." |
| 1:50–2:10 | Visitor in a clean browser | New profile → open the recovery link → checks run → result → Open recovery version → sandboxed copy. | "No wallet, no account. The visitor's own browser verified it." |
| 2:10–2:22 | Honesty | Partial-functionality banner; the "live balances unavailable" line inside the copy; "What this means". | "It is a static copy. A match is not a statement that the code is safe." |
| 2:22–2:40 | **Buyer and why they keep paying** | Homepage business-model section; the release receipt (transactions, measured cost of this publication in OKB, read from the chain). | "Self-hosting is free: you pay only X Layer fees — about 0.092 OKB to set up a circuit and publish this page (mint 0.011 + tape-out 0.001 + open container 0.08 + gas), read live from the chain. Teams pay us for what recurs: publishing and verifying from CI on every release, scheduled recovery drills, alerts when the live site stops matching, and a hosted recovery page. Agencies pay per client site. Every release repeats the work, so they keep paying." |

## Pre-flight checklist
- [ ] Path A: `MANUAL_ACTION_REQUIRED.md` completed; transaction hashes and the `evidence/chain/mainnet/` verification file exist.
- [ ] Browser profile for the visitor is clean (no wallet extension, no cookies).
- [ ] Screen shows the environment banner when on the fork.
- [ ] Record at least one real miss if one occurs (e.g. a node timing out) and keep it.
- [ ] No private data, balances or keys visible on screen.
