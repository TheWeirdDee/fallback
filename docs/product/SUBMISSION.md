# Fallback: X Layer TapeOut Accelerate submission notes

Event page (checked 3 December 2026): https://web3.okx.com/xlayer/build-x-series · submit via the event's Google Form (https://forms.gle/EoDNbxQ65dev1wFd9) by **7 December 2026, 23:59 UTC** (provisional; 00:59 WAT on 8 December). The video is not a form requirement but is a judging criterion (recommended ≤ 3 minutes).

Prepared 1 December 2026 for the project owner; updated 7 December 2026 after the first mainnet publication. **Status:** release `1.0.0` is published, independently verified and approved on X Layer mainnet (circuit `29.2.2.tape`, 7 Dec 2026); the recovery link re-verifies read-only (`evidence/chain/mainnet/`). Read against the official event text ("How to participate" and "Judging criteria"), line by line. Every "met" below points at evidence in this repository. Nothing here is a claim of adoption or revenue.

**Deadline:** 7 December 2026, 23:59 UTC, through the event's Google Form. Reconfirm on the official page before submitting.

## 1. Eligibility, line by line

| Event requirement | How Fallback meets it | Evidence | Status |
|---|---|---|---|
| Build within the TapeOut ecosystem and use TapeOut circuits, contracts or on-chain data on X Layer, or run on X Layer DeWEB | Releases are written into a TapeOut circuit's container through the DeWEB **SiteRegistry** on X Layer (chain 196), then read back with the vendored **TapeKit** kernel. The recovery page reads TapeOut on-chain data in the visitor's browser. | `evidence/PHASE0-GO-NO-GO.md` (live mainnet read of a real DeWEB site); `tests/integration` (against real contract bytecode on a fork); `evidence/chain/mainnet/` (release 1.0.0 published, verified MATCH, approved, re-verified read-only) | **Met on mainnet**: release `1.0.0` on circuit `29.2.2.tape`, approved by `0x97f3…dE8d`, recovery link verifies in a browser. |
| Eligible directions: apps, games, online services, developer tools… addressing real needs of Web2 and Web3 users | A developer tool and service for release continuity. Visitors need no wallet, so it serves Web2 sites as well as Web3 front-ends. | Homepage sections 06 and 07 | Met |
| Description must explain the product or service | See section 3 (paste-ready text). | — | Draft ready |
| …target users and how to reach them | Section 3, "Who it is for" and "How we reach them". | — | Draft ready (a plan, not traction) |
| …the proposed revenue model | Section 3, "Revenue model"; homepage section 07. | `apps/operator/src/app/(site)/page.tsx` | Draft ready (planned tiers, no prices invented) |
| …why users would pay and keep using it | Section 3, "Why teams keep paying". | — | Draft ready |
| Websites, apps and tools must provide an **access link** | https://operator-production-23820637.up.railway.app (homepage + dashboard, on Railway) and https://fallback-recovery.vercel.app (recovery portal, on Vercel), deployed 1 December 2026 | `tests/prod/smoke.spec.ts`, `evidence/verification/prod-live-mainnet-read.json` | Met |
| …and explain which TapeOut ecosystem projects or features they use | DeWEB SiteRegistry (write and read), TapeOut circuits and containers (publish target, live fees), DomainBinding (activating the circuit's on-chain name during setup), TapeKit kernel @ `37c617e` (independent read-back), X Layer chain 196. Not used: FabX, TapeCode, TapeSend. | Homepage section 05 "Built on TapeOut" | Met (text ready) |
| Existing projects must describe substantial new development | Not applicable: the project was started from zero during the event (handoff package and PRD dated 22 November 2026). | `TASKS.md`, `DECISIONS.md`, file dates | — |
| Circuit projects must submit processor address and circuit ID | Not a circuit project. For a mainnet demo the owner will publish into a circuit they own; record its name (e.g. `27.2.2.tape`) and the recovery link here when it exists. | — | n/a |
| Submit before the deadline; shortlisted teams attend Demo Day offline | Human action. | — | Open |

## 2. Judging criteria, honestly

| Criterion | What the build offers | What is weak or missing |
|---|---|---|
| User value and commercial potential | A clear failure mode (the host, domain or pipeline is what broke, and backups sit next to it) and a second route that does not share it. Free self-hosted use plus planned paid automation. A dedicated [`/pricing`](https://operator-production-23820637.up.railway.app/pricing) page spells out the target markets, why each pays, the recurring-revenue logic (every release re-runs the loop, drills, drift alerts) and the cost structure (self-host is free because it costs us nothing; hosted tiers are where the margin is). | No interviews, pilots or customers yet (`docs/product/VALIDATION-PROTOCOLS.md`). |
| Innovation | Uses DeWEB as a **continuity layer**, not as primary hosting: a signed, self-verifying recovery link, verified in the visitor's browser against a pinned block by two independent operators, with fail-closed results. | Static sites only. |
| Ecosystem integration | DeWEB SiteRegistry + TapeOut circuits/containers + TapeKit kernel, with implementation pinning and live fee reads. | FabX, TapeCode and TapeSend are not used. A strong addition would be hosting the recovery portal itself on DeWEB (needs a real static export: audit finding 7). |
| Product readiness and UX | Complete journey (upload, validate, publish, verify, approve, share, visitor check, sandboxed copy, drill), browser tests on a local fork, accessible public site with motion that respects reduced-motion settings; deployed on Railway with live mainnet reads, and a real mainnet release approved end-to-end. | Publishing still needs a wallet that owns a TapeOut circuit (with an in-app "get a circuit" flow), which is a real barrier for new users. Open audit findings listed in section 4. |
| Demo video | Recorded: `demo/out/fallback-demo-final.mp4` (2:56, 1080p, Cartesia narration). A real screen recording of the app on the local fork stack: sign-in, build check and manifest digest, circuit and live fees, wallet-signed setup, publish with per-transaction progress, independent verification, approval, recovery link, a visitor checking the link and opening the sandboxed copy, and the evidence page. | Shows the process and its evidence rather than describing them; labelled fork test (not X Layer mainnet) in-frame. No funds spent. |

## 3. Paste-ready project description (edit before submitting)

**Elevator pitch (30 seconds).** When a site, domain or host goes down, teams have no second route and users cannot tell what was actually released. Fallback keeps an approved static build on X Layer through TapeOut DeWEB, and gives the team a recovery link to share in advance. A visitor opens it: their own browser re-reads the release from chain, re-hashes every file against the signed manifest, and only on an exact match opens a sandboxed copy. Anything uncertain is shown as "cannot independently confirm", never as a pass. No wallet, no account, no shared point of failure with the site that broke.

**Fallback: a second way in to your website, verified on X Layer.**

*What it is.* Fallback keeps an independently retrievable copy of the static website release a team approved. The team uploads a build; Fallback validates it and writes a deterministic SHA-256 manifest; the team's own wallet publishes the files into a TapeOut container through DeWEB on X Layer; a separate reader fetches them back through at least two independent node operators at one pinned block and re-hashes every file; only after an exact match can the team approve, with a wallet signature bound to that release. Fallback then produces a recovery link to share in advance. When the normal site is down, or serving files the team did not release, a visitor opens the link: their browser re-reads the release from X Layer, checks it against the signed manifest, and only on a complete match opens a sandboxed static copy. Visitors need no wallet or account. Anything uncertain is reported as "cannot independently confirm", never as a pass.

*Who it is for.* Web3 teams (protocols, DAOs, wallets) that must keep incident pages, documentation and emergency instructions reachable and checkable during an outage; release engineers who want every approved build pinned outside their host; agencies that run sites for clients; and any static docs or status site, Web2 included. Fallback restores static content only: visitors can read and check the copy, not transact from it.

*How we reach them.* Start inside the X Layer and TapeOut builder community (DeWEB builders, this hackathon's teams, ecosystem channels), then teams that publish incident post-mortems about front-end or hosting failures, and agencies that maintain many client sites. The self-hosted version is the entry point; design-partner pilots come next. There is no traction to report yet.

*Revenue model.* Fallback is open source (MIT) and free to self-host; users pay only X Layer network fees, which the app reads live from the chain. Planned paid tiers: **Team** (per protected site, monthly): publish and verify from CI on every release, scheduled recovery drills, alerts when the live site stops matching, a hosted recovery page. **Agency and enterprise** (annual): several approvers, client hand-over reports, compliance-friendly evidence export, support. Prices will be set after pilot interviews.

*Why teams keep paying.* The work recurs: every release has to be published, verified and approved again, and a failover plan is only worth something if it is rehearsed and monitored.

*TapeOut and X Layer features used.* DeWEB SiteRegistry (`0xd6efb7adcc9c83dc4924ad56f6a8e4e969b9adb6`, https://www.oklink.com/x-layer/address/0xd6efb7adcc9c83dc4924ad56f6a8e4e969b9adb6, chain 196) for files and the on-chain release manifest; DomainBinding (`0x68809fd2fb343aa57d0aeb7f33defe477c9666f9`) to activate the circuit's name; the container opener (`0x536add8f30f03b69f6fbf29d425a816a0dc50106`); TapeOut circuits and containers as the publication target, with opening fees read live, and an in-app flow that gets a newcomer a circuit on an existing processor; the TapeKit kernel, vendored unmodified and hash-pinned at commit `37c617e`, for independent read-back; ERC-1967 implementation pinning so an unreviewed contract upgrade stops verification instead of passing it.

*Built during the event.* Everything: the operator dashboard and API, the recovery portal and sandboxed viewer, the verifier, the publication planner, the public site, and the test suites.

*Access link.* Homepage and dashboard: https://operator-production-23820637.up.railway.app · Recovery portal: https://fallback-recovery.vercel.app (X Layer mainnet settings).

## 4. What still stands between this build and a strong submission

1. ~~Access link~~: done (operator on Railway, recovery portal on Vercel, see section 3).
2. ~~Mainnet proof~~: done on 7 December 2026 — release `1.0.0` published, verified and approved on X Layer mainnet; recovery link re-verified read-only (`evidence/chain/mainnet/verify-rel_76946110…json`).
3. ~~License~~: done. MIT (`LICENSE`), so the site says "open source".
4. ~~Open audit findings~~: done. All twelve findings from `evidence/AUDIT-2026-12-01.md` were addressed on 1 December (`DECISIONS.md` D-022, D-024, D-026).
5. ~~Demo video~~: done — `demo/out/fallback-demo-final.mp4` (2:56, real click-through on the fork stack; re-recorded 7 Dec 2026 after the first cut was only a slideshow).
