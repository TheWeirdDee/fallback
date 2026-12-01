> **Historical baseline (labelled 1 December 2026).** This is the requirements document the build started from. Statements such as "no implementation exists" describe the project on 22 November 2026, not today. For the current state see `README.md`, `TASKS.md` and `docs/product/SUBMISSION.md`. The canonical copy of each PRD version lives in `docs/product/`; copies elsewhere are byte-identical except for this note.

# FALLBACK
## Full Product Requirements Document — v2.0 (18 October 2026)

**Product category:** release continuity / developer operations / independent recovery delivery.  
**Competition:** X Layer × TapeOut Accelerate, one overall prize competition; deadline **7 December 2026, 23:59 UTC (provisional on event page)**.  
**Status:** **REVISE — CONDITIONAL BUILD**, not an approved first-place concept. This document specifies a complete possible product, but no software, customer conversion, live DeWEB recovery result, benchmark, or judged submission is represented as already existing.  
**One-line product:** **Publish a recovery copy with every release so users have somewhere independent to go when your site fails.**

> **Critical decision:** There is no proof that this outperforms a signed static mirror. Existing DeWEB browsers already surface modified files. Do not spend the competition window building a generic verifier, a new browser, or a security dashboard. Build the narrowest real operator workflow, test it head-to-head, and stop if the user cannot explain why the independent onchain recovery route is worth maintaining.

---

# 0. Decision, real-world anchor and competition fit

## 0.1 The real event that originates the product (Tier C)

On **21 February 2025**, attackers compromised resources involved in the Safe wallet interface used for a Bybit transaction. Bybit's published chronology and subsequent investigation report describe malicious JavaScript served through the wallet frontend and a materially misleading signing experience. This is a **real incident class**, not proof that Fallback would have prevented the theft. The specific exploit and recovery circumstances differ materially from simply serving a wrong static release. Sources:

- Bybit's incident chronology: https://www.bybit.com/en/learn/this-week-in-bybit/bybit-security-incident-timeline
- Bybit's forensic-follow-up statement: https://www.bybit.com/en/press/post/bybit-confirms-security-integrity-amid-safe-wallet-incident-no-compromise-in-infrastructure-blt9986889e919da8d2

**Transferable job, not sensational claim:** when web-delivered code is disputed, an operator needs an approved build artifact and an independent way to give users access to it. The named incident justifies studying independent delivery. It **does not** establish that a recovery microsite would have identified the attack in time, or that users would have switched to it.

## 0.2 Person, moment and existing artifact

- **Person:** a release engineer/incident responder responsible for a browser-based service.
- **Moment:** an unexpected production asset mismatch or an unreachable host during release/incident response.
- **What they do today:** locate the previous CI build or repository tag, decide whether it is acceptable, reroute a host or publish a static status/recovery site, then send a direct recovery link and incident note to customers. This is a plausible workflow to validate with three named operators; it is **not** asserted to be a verified universal practice.
- **Artifact users already recognize:** a release build (`dist/` or zipped static bundle), a version/commit identifier, and a status-page incident update. Fallback outputs exactly these: an independently retrievable release bundle, a human-readable approved release note, and a shareable recovery link. It does **not** require users to read invented cryptographic receipts.
- **First ten seconds:** a visitor sees normal release `v1.4` unavailable, taps **Open recovery version**, and the independently retrieved static release appears with an unambiguous `Approved release v1.4 · exact files match the recorded digest` label.
- **Why live:** the target build, its actual asset hashes, current chain responses and original-origin availability are not known until the visitor checks them.
- **Surprising moment:** after a deliberately altered ordinary build fails the match, the recovery version opens independently and continues to function in its explicitly supported static scope.

## 0.3 Competitive field and sharp differentiation

**Not a unique idea:** TapeKit already offers chain-based file resolution and verification. TapeBrowser announced, by October 2026, a warning about scripts/APIs not onchain and a file-change list before signing. A normal static mirror plus signed manifest may serve many of the same needs. Relevant sources:

- https://github.com/TapeOutProtocol/TapeKit/blob/main/SPEC.md
- https://trytotapeout.github.io/TapeBrowser/
- https://github.com/trytotapeout/awesome-tapeout

**Rejected crowded pitches:** “verify any website,” “a secure onchain browser,” “Web3 audit log,” “every website is immutable,” and “protect wallet transactions.” These conflict with incumbents or imply guarantees this design cannot provide.

**The narrower thesis:** release-operations integration. A commit finishes CI; Fallback automatically stages a static recovery artifact on X Layer DeWEB, requests explicit release approval, and generates the existing incident-response outputs: link, approved version text, and downloadable static archive. A separately trusted recovery entry point serves that artifact even if the ordinary origin is inaccessible. This is an **operator product**, not a security detector.

## 0.4 Pressure-test verdict

| Test | Current verdict | What would change it |
|---|---|---|
| 10-second want | Conditional | 3+ uncoached operators say they would use the recovery artifact in a real release or drill |
| Monday use | Conditional | Pilot team uses it for its next actual release, not just a staged demo |
| Existing artifact | Pass in design | Export a real `dist/` archive, manifest and copy-ready incident status note |
| Sponsor removal | **Unproven; provisional 1/3** | Prove an important recovery moment disappears without the X Layer DeWEB path and cannot be reproduced as well with a signed mirror |
| Crowd collision | High | Win as an operations workflow rather than a generic TapeKit viewer |
| Live necessity | Pass in design | Real X Layer file retrieval, not precomputed local fixtures |
| Real input | Available as candidate | An actual OSS static web release and captured build output with documented rights |
| Miracle check | 2 risks | X Layer file publishing + independent viewer isolation must pass before full build |
| Honest claim | Required | Never call a matching release *safe* or a recovery URL *infallible* |

**Design status:** A narrowly testable product candidate. Under a strict sponsor-removal score of 1, it is **not competition-approved**. The build plan authorizes a bounded proof-of-feasibility and customer test, not months of work. If the comparator shows parity, archive this concept and choose another entry.

**Provisional idea score:** anchor 15/25; want 13/20; sponsor load 5/15; crowd distance 6/15; real input 8/10; existing artifact 9/10; surprising moment 3/5 = **59/100**. These are judgment estimates, **not measured observations** and not an official competition score. The score is below the internal 60-point threshold for pursuing an entry without further anchoring.

## 0.5 Project-specific death conditions

- **F-K1:** an X Layer SiteRegistry upload→independent retrieval→byte verification cannot be shown with actual data inside a short integration spike.
- **F-K2:** a signed static mirror performs equally well or better in operator trials and no differentiated recurring use emerges.
- **F-K3:** the recovery viewer relies on the suspect original host for its script, registry configuration, recovery address, or approval key at the moment of crisis.
- **F-K4:** X Layer chain dependencies and paid activation make publishing/retrieval disproportionately expensive or unreliable for the intended user.
- **F-K5:** a reviewer confuses byte verification with safety after seeing the interface, even after a UX revision.

# 1. Product thesis and release-owner job

**Desired outcome:** A release engineer can confidently hand customers a known static build through a previously distributed separate recovery channel, while preserving exactly which build was approved and what remains unavailable.

**Primary value metric:** fraction of invited visitors who successfully open the correctly identified static recovery artifact from an independent origin following an interrupted ordinary-site journey. Record denominator, time, conditions, and failures.

**Second value metric:** real release engineer time from selecting a produced static build to a usable independently retrievable recovery link, compared against creating a signed static mirror of identical content and similar UX.

**Third value metric:** percentage of tested authorized releases handled without false threat language. Compare actual release identity rather than simply page similarity.

## 1.1 Scope boundaries

| P0 — prove before expanding | P1 — only after actual operator pull | Out of scope |
|---|---|---|
| One static website, one full release bundle, pinned public X Layer identity | CI providers beyond the first, team review, status-note templates | Arbitrary production SPA restore with private APIs |
| Real DeWEB upload/read/verify | Scheduled recovery drills, release history, dual-source read checks | Malware prevention or universal compromise detection |
| Independent recovery origin | Source artifact downloads and incident exports | New onchain token and incentives |
| Approve/supersede with explicit identity | Organization roles, notification channels | Asset crawler that steals/replays credentials |
| Benign disruption demonstration and signed-mirror comparator | Routine production drift report | Any claim of financial transaction protection |

## 1.2 Success and kill criteria (targets, not results)

- Three release engineers independently demonstrate a genuine release or recovery-drill need, name the output they send today and test the current prototype; record refusals as prominently as adoption.
- At least two outsiders open the independent recovery version uncoached during a simulated hosting outage **and** correctly identify its scope.
- Sponsor proof: one completed X Layer DeWEB site publication, independently retrieved file, hash match, and captured chain block/contract/identity, with no hard-coded fake success state.
- Direct baseline: identical release assets on a signed mirror; record completed tasks, errors, trust comprehension, elapsed time, and cost. If no meaningful difference, do not publish a comparative advantage claim.
- No wallet needed for recovery visitors, no secret transferred to the browser, no transaction requested from a visitor.

# 2. Build-and-demo contract

## 2.1 Day-one sponsor calibration, at least three genuine runs

Measure **acknowledgment, human-visible change, completion**, and a failed call for (a) site upload/staging, (b) independent fetch+verification, (c) release supersession. Track raw timestamps, network/provider, X Layer block, chain client version and failed responses. UI waits reflect observed perception time, not transaction acknowledgment.

If contract behavior is unknown, inspect pinned ABI and test on a fork first. Do not invent addresses from BNB Chain examples: the published TapeKit v0.2 draft is BNB-specific and X Layer uses separate deployments. Validate current registry, implementation allowlist, chain ID and activation requirements live.

## 2.2 Definition of a real first-quarter slice

1. Real developer-created static build (`dist/index.html` plus assets).
2. Site identity and file hashes genuinely recorded on X Layer through the chosen TapeOut DeWEB integration.
3. Separate viewer reads independently from the intended chain, enforces path/size/hash checks, and renders or offers the actual bytes.
4. A user can change the ordinary host fixture and still independently retrieve the supported approved build.
5. One screen records the successful result **and** at least one real failure; do not convert an RPC error into a green indicator.

**No live slice means stop adding specs and UI polish.**

## 2.3 Public messages and terminology

Use exactly differentiated states: `Release approved by configured publisher`, `Files match the onchain record`, `File mismatch`, `Cannot independently confirm`, `Old release`, `Partial functionality`, `Verification unavailable`. Avoid unqualified `Trusted`, `Secure`, `Unaffected`, `Safe to sign`, and `Guaranteed recovery`.

The client must show what chain/contract/block/identity it checked when the user opens **Details**. No safe-state animation can run before an independently validated result.

## 2.4 Film arc, 2:25 target (script before UI polish)

| Approx. time | Beat | Screen evidence |
|---|---|---|
| 00:00–00:15 | Person | Release engineer has a live incident and a prepared release bundle |
| 00:15–00:28 | Problem | Normal frontend changes or goes offline; incident category sourced |
| 00:28–00:40 | Gap | Ordinary origin cannot be its own trust authority |
| 00:40–00:48 | Turn | Fallback; one-line pitch, no architecture vocabulary |
| 00:48–01:03 | Mechanism | Approved build → X Layer DeWEB → independent viewer |
| 01:03–01:41 | Live proof | Host disrupted; user opens independent link; real chain bytes match |
| 01:41–02:02 | Range | Dev publishes a successor; old and new releases identified correctly |
| 02:02–02:14 | Why sponsor | Show actual site identity and file retrieval/verification from X Layer |
| 02:14–02:25 | Payoff | Visitor finds the correct static release; articulate limitations, URL |

All forced failures are **labelled controlled test**. No implied reproduction of the 2025 incident. Recorded real product footage, visible input/output in one frame, narrated film, burned captions, and actual waits. Report at least one genuine runtime miss from testing if one occurs.

## 2.5 Screen-by-screen product design contract

**Navigation:** Projects · Releases · Recovery · Drills · Settings. For the hackathon judge, skip navigation and land on a single `Try the recovery` page with three live-verified scenarios only.

**Design system:** ink `#0D1725`, canvas `#F7F8F5`, primary `#166B68`, caution `#B45B30`, danger `#B42338`; dark canvas `#0D1319` and panel `#171F27`. Typography: Inter/Geist for UI, IBM Plex Mono for exact hashes; 8px spacing unit, 12px panel radii, restrained 120–180ms transitions. Contrast AA or better. Use status words and icons, not color alone.

**Release create:** left rail with steps: select build → validate static content → stage onchain → independently verify → approve → share. Right rail live asset inventory. Unsupported network-dependent functions enumerated, not hidden. Stage buttons disabled until validation. Approval never happens silently from a successful upload.

**Recovery page:** product name, pinned configured publisher identity, release version and recorded time, one dominant `Open recovery version` action, clear full/partial operation label. Secondary `Download release archive` only if the downloadable archive is also verifiably tied to the manifest. Explicit source origin and receipt behind `Details`. No account modal or wallet prompt.

**Controlled incident screen:** two side-by-side cards: normal site and recovery route. One strip reads actual events: `Ordinary origin responded with different bytes → recovery viewer fetched recorded release → file hashes matched`. Timings and source visible. Switch between normal/replaced/unreachable **only within a labelled demo sandbox**.

**Release history:** cards with version, source commit, independently verified status, approval identity, supersession marker; never rewrite old approval history to make old code look newly current.

**Empty/error/slow states:** `No recovery release published`, `Site not opened/activated`, `Chain disagreement`, `Implementation not recognized`, `Hash mismatch`, `RPC unavailable`, `Source permission denied`, `Missing file`, and `Partial functions unavailable`. Provide recovery alternatives without green assertions.

**Responsive and accessibility:** 360px and larger; keyboard-only recovery route; focus ring; descriptive status text; reduced-motion mode; no forced horizontal scroll; errors remain readable with scripts slowed or flaky.

## 2.6 Implementation decision tree

- **Prefer a TapeKit-compatible X Layer kernel** and independently pinned read endpoints; do not fork a browser implementation just to reproduce its verification logic.
- **Approval model:** pinned signing key(s) issued through explicit release workflow and verified by independently obtained client configuration. If a supporting onchain release anchor is needed, publish only after real DeWEB reads work; otherwise disclose that approval evidence is a signed offchain manifest.
- **Independent address:** distribute a recovery URL or downloadable viewer before an incident; no original-origin redirect may be the sole way to discover it.
- **Dynamic site degradation:** publish a static emergency experience with the actual service limitations. Never render a fake account balance or simulated authenticated workflow as if functional.
- **Deploy:** Vercel/Cloudflare for operator dashboard if desired; independent recovery code and its trust anchors must not depend on the dashboard runtime at crisis time.


---

# 3. Product scope and release policy

## 3.1 Supported initial asset type
A **static recovery-capable web build**: HTML, CSS, JS, fonts, images and public, deterministic assets. Sensitive configuration, secret keys and API credentials are prohibited. Builds relying on protected API calls may display the UI but must clearly disclose unavailable/degraded functionality. Unsupported builds fail validation before publication.

A developer may use a dedicated static **recovery microsite** if their full SPA is impossible to restore independently. In this case, the product must say “recovery page,” not “full application restored.”

## 3.2 Immutable release semantics at the application layer
TapeKit SiteRegistry storage and ownership/upgrade semantics need live validation; do not assume the underlying site itself is immutable forever. Fallback creates an **append-only approved release record** binding:
- chain ID (196 as documented, live-confirm before write);
- registry address, processor contract, circuit ID, container/site identity;
- content manifest digest + manifest schema version;
- optional source commit / build provenance;
- published block and transaction;
- approver signature(s) under explicit organization policy;
- status and supersession reference.

For the hackathon, a minimal `ReleaseAnchor` contract on X Layer is an **implementation proposal**, not an existing TapeOut primitive. It should store hash commitments and emit `ReleaseApproved`/`ReleaseSuperseded`, without storing entire assets or inventing new hash validation. If contract write complexity jeopardizes the end-to-end sponsor slice, use a signed exported release manifest with independent public retention for V0, label the different guarantee, and only add the contract after a real DeWEB read succeeds.

## 3.3 Release identity
`releaseId = sha256(canonical-json({ schemaVersion, chainId, siteContainer, publishedBlockOrSnapshot, orderedFiles:[{path,size,sha256}], appVersion, provenanceCommit }))`.

Canonical JSON, ordered paths, path normalization, and digest formatting must have deterministic test vectors. This application-level digest is **not** interchangeable with an onchain file SHA or a signed approval. Maintain an explicit chain of proof.

## 3.4 Approval and trust policy
- Organization owner records an **out-of-band trusted Fallback recovery URL** and approved publisher/approver public keys.
- Release preparation and release approval are distinct operations; separation of duties optional for small teams, configurable for larger teams.
- CI runner uploads/builds but cannot silently promote a release without approval under team policy.
- User's browser relies on trusted recovery URL/bookmark, approved key(s), pinned site identity and transparent key changes; it must not infer legitimacy from a banner on the suspect original domain alone.
- Key rotation requires a previous-key-signed transition or a clear, independently communicated trust reset. Unknown rotation yields **Identity changed — cannot verify continuity**.

# 4. Primary user journeys

## 4.1 Developer first setup (end to end)
1. Land on `fallback.app` marketing/quickstart, choose **Protect a release**.
2. Sign in with a supported source-control provider (or email + secure session); create organization and project, specify ordinary production origin and permitted paths.
3. Read scope warning: only public/static assets are uploaded; no secrets or wallet approvals from the recovery viewer.
4. Connect repository/CI or upload a test build. Validate paths, MIME types, size budget, CSP constraints, external dependencies, and absence of obvious secrets.
5. Choose/review project identity: X Layer, circuit/container and DeWEB site. Show actual fees only after querying current chain; no hardcoded amounts or assumptions.
6. Build manifest, run deterministic local hash checks, preview the recovery content in an opaque-origin sandbox.
7. Approver confirms release metadata and signs or authorizes relevant X Layer write. Publish through the validated sponsor adapter.
8. Fallback **independently re-reads** recorded onchain site/files, hashes bytes locally and compares to submitted manifest; until then status = `PUBLISHED_UNVERIFIED`.
9. Upon independent proof, mark `VERIFIED_RELEASE`, generate public recovery URL, downloadable publisher verification instructions and site-status badge with precise language.
10. Install recovery link in a trusted external channel (support docs, status page, bookmarks, signed announcement), run the first recovery drill, and obtain audit/repro bundle.

If a sponsor-side operation fails, preserve draft, exact failure, retry guidance and no green verification status. A new UI release cannot replace the previous approved recovery target until verification succeeds.

## 4.2 Visitor's incident journey
1. User independently opens a known recovery URL; default path requires no sign-in, wallet, plugin or gas.
2. Screen shows application name, canonical domain as **reported by operator**, current approved release, signature/identity trust state, last verification time, and disclaimers.
3. Viewer checks the DeWEB content using pinned chain parameters and multiple independent RPC responses where supported; shows the stages: resolve → retrieve → hash → isolate → ready.
4. If comparison to ordinary origin is available and safe, show observed ordinary-site state (match / mismatch / unreachable / not inspected). A backend probe is labeled as **service observation**, not browser-local cryptographic proof.
5. On successful independent verification, offer **Open recovery copy** in safe isolated origin or a stricter static/read-only preview, according to capability.
6. If verification fails, show **Cannot verify this release**, record why and provide a trusted contact/support path without opening untrusted code as verified.
7. User can inspect source addresses, file digest summaries and exact limitations, but these are secondary to the core recovery action.

## 4.3 Operator detects ordinary hosted drift
1. Configured canary watches specific public immutable files (e.g., `/index.html`, `/assets/app.abcd.js`), accounting for sanctioned deployment transitions.
2. Status becomes `SUSPECTED_DRIFT` only for a checked file with byte comparison and reliable baseline; for CORS/proxy/dynamic ambiguity status is `UNKNOWN`.
3. Incident responder sees affected files, expected SHA, observed SHA, fetch location/time, known edge cache variants and whether the canonical release is still retrievable.
4. The operator can create a controlled incident note, but cannot mark new content “approved” without its normal release policy.
5. Following investigation, incident is closed with outcome `AUTHORIZED_CHANGE`, `DELIVERY_DIVERGENCE`, `INSUFFICIENT_EVIDENCE` or `RESOLVED`; none implies malicious activity without independent investigation.

## 4.4 Authorized release update
Prepare version N+1 → validate → publish → independently verify → approve/supersede N → public visitor sees new version. During propagation the UI shows `UPDATING` instead of a false red incident. Previous N remains navigable for approved history/rollback policy, never silently swapped under its former fingerprint.

## 4.5 Guided demo / judge journey (≤5 min)
- `/demo` preloads the identity of an **actual** X Layer-published static test release.
- “See normal delivery” opens harmless intentionally modified **test fixture**. It must be labeled controlled modification everywhere.
- “Open verified release” fetches the real onchain files through independent read and checks the manifest. Not a hardcoded success screen.
- Healthy path shows unchanged build. Update path shows authorized new release if truly published; otherwise omit that scenario.
- Read-only evidence drawer exposes actual chain ID, verified site identity, transaction/explorer link, file SHA and measured timing.
- Error path deliberately disables one configured RPC and demonstrates honest failure/failover if live-verified.

# 5. Product information architecture and screen requirements

## 5.1 Primary navigation
**Public:** Landing; live guided demo; project recovery URL `/r/:projectSlug`; technical trust explainer; status; docs.  
**Authenticated:** Projects; project overview; Releases; Integrity & drills; Installation; Team & approvals; Settings/billing; Audit trail.

| Screen | Core layout and exact actions | Required states |
|---|---|---|
| Landing `/` | Hero: “Your verified release, even when your normal site isn't dependable.” Real recorded two-origin product moment. CTAs **Watch recovery demo** / **Protect a project**. Workflow, scope, security boundary, integration, conversion. | Real content, no fake stats/testimonials |
| Project setup `/new` | Progress side rail: project → source → validate → identity → publish → verify → recovery URL. Builder checks and unsupported-asset report. | Empty, uploading, validated, blocked, retry |
| Project dashboard `/app/projects/:id` | Current approved release above the fold; readiness, normal-origin observation, last independent verification, next recommended operator task. | Never conflate “origin offline” with “verified copy wrong” |
| Release detail `/app/projects/:id/releases/:id` | Provenance, file tree, digest, chain identities, approvals, delivery differences, release timeline. Promote, supersede, export manifest. | Draft, waiting signature, publishing, verifying, approved, superseded, failed |
| Recovery portal `/r/:slug` | App title + trust identity, clear **Open verified version** CTA, source/proof caption, scoped limitations; details collapsible. | Resolving, retrieving, verified, partial, failed, not trusted |
| Recovery viewer | Alternate independent host or opaque-origin preview, persistent identity strip **Content matches onchain release** plus offchain-resource limitations. | No privileged APIs, errors, CSP-blocked requests surfaced |
| Drift & drills | Side-by-side test/real comparison with file-level source and explicit demo label; run benign test; export report. | Matched, difference, unreachable, uncertain, updating |
| Integrations | Copy-paste CI config/CLI, branch/release mapping, preview of permissions, last runs. | Connected, misconfigured, permission denied |
| Team/settings | Trusted origins, signing policy, key rotation, members, webhooks, retention, deletion. | Permission-aware, audited |
| Docs/verification | Architecture-free quickstart first, deep chain verification recipes and threat model after. | Commands are executable and never include private keys |

## 5.2 Recovery portal copy discipline
Allowed: “The retrieved files match the listed onchain hashes at block X.” / “This is the operator-approved release under the key currently trusted for this project.”  
Disallowed: “Safe to trade,” “Site not hacked,” “No malicious code,” “Guaranteed official,” “Immutable forever,” “Everything verified.”

## 5.3 Visual direction and design tokens — locked system
**Personality:** dependable release engineering, editorial clarity and precise identity — no hacker neon or crypto trading aesthetics. Borrow UX conventions from good incident-response consoles, not their protected branding.

- **Fonts:** Geist or Inter (licensed/system fallback); IBM Plex Mono for hashes, addresses and timings. H1 44–56 desktop/34 mobile; application heading 24–30; text 15–16; metadata 12–13, tabular numerals for evidence.
- **Light:** canvas `#F7F8F5`, white surface `#FFFFFF`, raised `#EBF1EF`, ink `#0D1725`, secondary `#617078`, divider `#DDE5E2`, primary `#166B68`.
- **Dark:** canvas `#0D1319`, surface `#171F27`, raised `#21303A`, text `#EAF1F3`, secondary `#9AB0BC`, divider `#30434E`, primary `#72CCC4`.
- **Semantic:** positive `#166B68`, warning `#B45B30`, failure `#B42338`, uncertain neutral. Status label + icon required; never rely on color.
- **Geometry:** 8px spacing scale, 12px primary panels, 8px small controls, 1px borders, minimal shadow and animation under 180ms unless waiting on measured chain behavior.
- **Motif:** two separately delivered versions of the same build, with the recorded digest and trust boundary visible; no decorative diagram required above fold.
- **Responsive/accessibility:** 360px minimum, two comparison cards stack at narrow widths, sticky primary recovery action, high contrast, keyboard traversal, screen-reader status, reduced motion, logical reading order.

## 5.4 Cause-and-effect strip (persistent on demo/monitor)
`Approved release v2.4 → hosted copy differs at checked asset / verified DeWEB copy matches → open verified recovery`. If waiting: `2 of 6 public assets verified`, `RPC read in progress`, `retry available`, with no fabricated countdown.

# 6. Functional requirements and acceptance criteria

**Priority legend:** P0 = essential to credible end-to-end launch; P1 = product-completing for submission; P2 = post-event unless ahead of schedule.

| ID | Priority | Requirement | Acceptance criterion |
|---|---|---|---|
| FB-001 | P0 | Release manifest creation | Deterministic canonical manifest + independent round-trip validation |
| FB-002 | P0 | Static asset validator | Reject unsafe/unsupported paths, oversized payloads, secrets by policy and traversal |
| FB-003 | P0 | X Layer DeWEB publish adapter | Can place a real test site/file on confirmed X Layer registry and record tx/identities |
| FB-004 | P0 | Independent onchain retrieval | Different code path/session loads site/files and checks SHA; rejects mismatch |
| FB-005 | P0 | Strict verification states | UI can never become green solely from upload success or local cache |
| FB-006 | P0 | Isolated recovery viewer | No shared origin with dashboard, no wallet injection into preview, restrictive CSP |
| FB-007 | P0 | No-wallet guest demo | Cold visitor completes a real sponsor-path recovery without secret credentials |
| FB-008 | P0 | Trusted identity provisioning | Recovery URL and publisher key are provisioned through independently described channel |
| FB-009 | P0 | Controlled drift demo | Clearly labeled deliberate test divergence; file comparison and real canonical output |
| FB-010 | P0 | Release lifecycle | Draft→staged→published→independently verified→approved→superseded/failed enforced server-side |
| FB-011 | P1 | Signed approval policy | Approval signature bound to release digest, expiration/nonce checked |
| FB-012 | P1 | Approved update flow | Authorized vN+1 does not falsely trigger incident warnings |
| FB-013 | P1 | CI integration | Public reusable GitHub Action/CLI quickstart from static bundle to verified status |
| FB-014 | P1 | Diagnostic comparison | Probe selected immutable hosted assets and distinguish mismatch, fetch failed, unknown |
| FB-015 | P1 | Recovery drill | One-click opt-in dry run with isolated harmless fixture, downloadable report |
| FB-016 | P1 | Public evidence explorer | Chain links, hashes, block/read timestamps, verification boundary shown |
| FB-017 | P1 | Role-based access | Owner/maintainer/approver/reader enforced at API and UI |
| FB-018 | P1 | Audit and idempotency | Double publish/retry cannot create contradictory promoted state; every significant transition recorded |
| FB-019 | P1 | Degraded mode | Known APIs unavailable → explicitly read-only/degraded UI, never quietly pretend functionality works |
| FB-020 | P2 | Multiple websites and approvals | Workspace scale, multi-approver releases, automated policy |
| FB-021 | P2 | Webhooks and longer retention | Release and incident events with signed delivery and retries |
| FB-022 | P2 | Organization billing | Meter active managed projects, receipts and limits; no chain-token product requirement |

### P0 definition of done
A fresh reviewer accesses a deployed public demo, sees a controlled altered normal copy and a separate genuine onchain recovery copy, independently verifies chain-retrieved bytes and can inspect evidence. The absence of live sponsor retrieval **fails P0** even when the animations and local hashes look correct.

# 7. Domain data model and state machines

## 7.1 Entities (conceptual schema; choose PostgreSQL migrations after spike)
| Entity | Important fields |
|---|---|
| `Organization` | `id`, `name`, `billingPlan`, `createdAt` |
| `Membership` | `organizationId`, `userId`, `role`, `invitedAt`, `acceptedAt` |
| `Project` | `id`, `organizationId`, `slug`, `productionOrigin`, `scope`, `recoveryOrigin`, `status`, `trustedPublisherKeySetId` |
| `SourceIntegration` | `id`, `projectId`, `provider`, `repository`, `installationId`, `refRules`, `secretRef` (external secret store only) |
| `Release` | `id`, `projectId`, `version`, `status`, `siteIdentityId`, `manifestDigest`, `sourceCommit`, `buildDigest`, `approvedAt`, `supersedesId`, `createdBy` |
| `ReleaseFile` | `releaseId`, `canonicalPath`, `mimeType`, `size`, `sha256`, `isEntrypoint` |
| `SiteIdentity` | `chainId`, `registryAddress`, `processorAddress`, `circuitId`, `containerAddress`, `onchainName`, `implementationPin` |
| `PublicationAttempt` | `idempotencyKey`, `releaseId`, `txHash`, `blockNumber`, `status`, `gasSpent` (if observed), `errorCode` |
| `VerificationRun` | `releaseId`, `status`, `blockNumber`, `rpcOperators`, `fileDigests`, `startedAt`, `completedAt`, `latencies`, `rawEvidencePath` |
| `Approval` | `releaseId`, `approverId`, `signingKeyFingerprint`, `signature`, `nonce`, `policyVersion`, `verifiedAt` |
| `OriginObservation` | `projectId`, `releaseId`, `assetPath`, `expectedSha`, `observedSha`, `vantage`, `result`, `observedAt` |
| `Drill` | `projectId`, `fixtureVersion`, `steps`, `startedAt`, `completedAt`, `outcome`, `reportRef` |
| `AuditEvent` | `actor`, `organizationId`, `action`, `objectId`, `previousState`, `newState`, `recordedAt`, `correlationId` |
| `TrustedKeySet` | `projectId`, `version`, `keys`, `rotationProof`, `effectiveFrom`, `revokedAt` |

No unnecessary plaintext private keys or end-user browsing history. Respect minimal privacy; release downloads may use coarse, opt-in product analytics.

## 7.2 Release lifecycle
```text
DRAFT → VALIDATED → AWAITING_PUBLICATION → ONCHAIN_PENDING
   → PUBLISHED_UNVERIFIED → VERIFIED_READY → APPROVED_CURRENT
   → SUPERSEDED / ARCHIVED
                    ↘ FAILED_VERIFY (never promoted)
```
- `ONCHAIN_PENDING` can resolve to published only with a confirmed relevant chain state.
- `VERIFIED_READY` demands independent content check at the specified block/site identity.
- Approval cannot promote if trust/key policy is invalid.
- Supersession doesn't erase old release records or hide invalidation evidence.
- Each transition is idempotent and requires server-side state guard.

## 7.3 Observation lifecycle
`UNKNOWN → CHECKING → MATCH | DIFFERENT | UNREACHABLE | INCONCLUSIVE`. Observations expire. Product incident notices are **not** immutable security verdicts. An expected deployment transition marks observation `UPDATING` with finite expiration, followed by recheck.

# 8. Sponsor integration — confirmed vs to-verify

## 8.1 Source-backed capabilities
- Competition allows apps using TapeOut circuits/contracts/onchain data on X Layer **or** running on X Layer DeWEB; it does not require all features inside circuits.
- TapeKit specification describes per-file SHA-256 checks, browser-local chain reading, independent origins, preview sandboxing, wallet isolation, RPC disagreement handling and pinned contract implementation.
- A TapeKit maintainer reported X Layer SiteRegistry proxy `0xd6efb7adcc9c83dc4924ad56f6a8e4e969b9adb6` and DomainBinding proxy `0x68809fd2fb343aa57d0aeb7f33defe477c9666f9` on 28 Sep 2026; verify latest config, deployment bytecode and implementation before integrating.
- The BNB-only contract addresses in TapeKit's normative draft SPEC **must not** be substituted for X Layer addresses.

## 8.2 Technical integration sequence
1. Retrieve TapeKit source/ABI **at a pinned commit** and inspect X Layer `kernel/src/config.js`, `SiteRegistry` ABI and container opener semantics.
2. Query `eth_chainId`, deployed proxy bytecode and EIP-1967 implementation using at least two configured independent RPC endpoints. Assert expected chain 196.
3. Create/read a non-sensitive public fixture in SiteRegistry. Trace tx, block, site container, exact file bytes and recorded SHA.
4. Fetch through a TapeKit-compatible browser kernel at fixed source block, verify implementation pin, multi-node agreement and SHA-256.
5. Publish a second version and demonstrate permitted upgrade vs unexpected hosted change.
6. Instrument client phase timings before tuning progress UX.

**No production transaction or latency measurement is asserted in this PRD.**

## 8.3 Failure matrix
| Failure | User-visible behavior | Safety invariant |
|---|---|---|
| RPC timeout/disagreement | “Cannot confirm onchain state”; allow retry/switch trusted RPC | Never green |
| SiteRegistry implementation changed unexpectedly | Pin mismatch; block verification and show operator notice | Fail closed |
| Registry file hash mismatch | Specific file fail and proof details | Do not execute as verified |
| Origin fetch blocked, dynamic, or inconsistent | Ordinary-site status `INCONCLUSIVE` | Never infer attack |
| Recovery content includes offchain APIs | Show explicit external dependency/degraded status; block by default where applicable | No implicit full offline claim |
| Approver key changes | Identity transition screen; require out-of-band reacceptance | No silent trust transfer |
| Backend app/API down | Public static/verifier recovery route available separately if deployed; otherwise honest outage | Single backend failure not masked |
| Publication chain tx pending/reorg | Await finalized policy threshold; revalidate if reorg | No premature approval |
| Malicious or compromised publisher | Bytes may verify, but publisher risk stated and escalation provided | Never claim code safe |
| Abuse or oversized uploads | Reject before costly chain write; rate-limit | No unaudited public code execution |

## 8.4 Sponsor-removal ablation
Build a comparable **signed Git release + independent static mirror**, with equal UX effort. Use same fixture, same project/team and similar outage scenarios. Compare correct-release recovery and seconds to first usable load, independently verified trust comprehension, setup burden and recurring operator cost. If Fallback does not create material user-valued improvement, revise position or kill rather than keeping blockchain for optics.

# 9. System architecture

```text
                          OPERATOR WORKFLOW
Git/CI or Upload → Build Validator → Canonical Manifest → Approval Service
                              │                   │
                              │                   └→ Signer / Approver
                              ▼
                   X Layer Publication Adapter ──→ TapeOut SiteRegistry
                              │                       │
                              ├→ Transaction evidence   │ chain read
                              ▼                       ▼
                    Verification Worker ← Independently pinned TapeKit kernel
                              │
                     Release State Store (PostgreSQL)
                              │
      ┌───────────────────────┴────────────────────────────────┐
      ▼                                                        ▼
Operator Dashboard / CI API                          Public Recovery Portal
      │                                                isolated site viewer
      ▼                                                        │
Origin Canary / Test Fixtures                      Browser-local onchain verify
```

## 9.1 Recommended implementation stack
- **Web:** Next.js (TypeScript), React, Tailwind or CSS variables, accessible component primitives; separate deployment/origin for recovery verifier.
- **API:** Typed route handlers for V0; move publication/recheck into queue workers as needed (do not default to microservices).
- **DB:** PostgreSQL with Prisma or Drizzle, UUIDs and constraint-backed state transitions.
- **Queue:** managed job queue or Postgres-backed durable queue for publication, checks, alerts; deduplicate by idempotency key.
- **Chain:** viem + audited/pinned TapeKit kernel/API. Do not implement cryptography from scratch.
- **Verification:** SHA-256 via Web Crypto or well-reviewed runtime module with published vectors. At least two operator-independent RPC sources for claims of multi-node agreement.
- **Deploy:** dashboard and backend can use conventional managed hosting; recovery origin and proof path deliberately separate. Label what is onchain vs offchain.
- **Auth:** OAuth or passkeys with secure sessions; wallet required **only for actions that actually sign/pay for publication**.
- **Monitoring:** Sentry-like error tracker, structured server logs, metrics for publish/verify queues, uptime. Never log credentials or private artifacts.

## 9.2 Example API contract (proposed, not current sponsor endpoints)
| Method | Route | Request / response semantics |
|---|---|---|
| POST | `/api/projects` | Authenticated create with origin and scope validation |
| POST | `/api/projects/:id/releases` | Create draft from manifest/source ref with idempotency key |
| POST | `/api/releases/:id/validate` | Return rejected files, cost/size estimation, normalized manifest |
| POST | `/api/releases/:id/publish-intent` | Prepare onchain payload/tx for authorized wallet; no hidden server signing |
| POST | `/api/releases/:id/confirm` | Observe chain receipt and kick off independent verification |
| POST | `/api/releases/:id/approve` | Approver signature and promotion guard |
| GET | `/api/public/projects/:slug/current` | Canonical public release metadata, safe/signed proof fields |
| GET | `/api/public/releases/:id/proof` | Digest, chain identity, file list, verifications, limitations |
| POST | `/api/projects/:id/drills` | Create strictly controlled harmless mismatch fixture |
| GET | `/api/projects/:id/observations` | Authorized origin-check results with uncertainty fields |
| GET | `/api/public/health` | Independent provenance/status of verifier, not site safety grade |

For endpoints, specify OpenAPI schemas with predictable error `{code,message,retryable,requestId}`; enforce permissions and rate limits in handlers, not by hiding buttons.

## 9.3 Consistency and concurrency
- Unique `(projectId, manifestDigest)` release identity where applicable; duplicates are idempotent.
- Approval binds to digest+site+chain+nonce, never mutable release title alone.
- Promotion uses transactional compare-and-swap: only approved current can be superseded; concurrent promotions conflict cleanly.
- Polling/indexer may lag; chain receipt and block confirmation remain source of truth for chain statements.
- Durable worker retries exponential/backoff bounded by max attempts, records partial attempts, never duplicates financial chain writes without nonce/reconciliation check.
- Cache can accelerate UI but can never create a green verification status in a new proof run without validated source state.

# 10. Security, privacy, economics and operations

## 10.1 Trust assumptions
Trust includes X Layer chain consensus/state, pinned verified contracts, correct TapeKit parsing, trusted bootstrap/viewer origin, approver key control, and user possession of the independently distributed recovery entry point. Hostage/compromised publisher or browser defeats stronger trust promises. Explain this in public docs and proof drawer.

## 10.2 Threat model and mandatory controls
- **Compromised normal origin:** known separate recovery entry route; no redirects from only compromised site as proof.
- **Compromised CI token:** least-privilege installation; cannot independently approve release.
- **Malicious uploaded JS:** preview in opaque iframe without `allow-same-origin`, CSP restrictive, no privileged wallet APIs or parent-DOM access.
- **RPC compromise:** multiple independent providers and pinning; disagreement = unknown.
- **Proxy upgrades:** implementation allowlist/pin and alert; retain historical read context.
- **Cross-site storage / phishing:** per-container independent origins or opaque previews; visible canonical identity and clear external navigation warning.
- **Supply chain:** lockfiles, dependency audit, reproducible builder hash, signed build provenance where practical.
- **Access misuse:** RBAC, session expiration, audit, rate limits, anti-CSRF protections, protected webhook signatures.
- **Privacy:** minimize logs (no user addresses by default), do not include secrets in manifests, user-visible data deletion policy.

## 10.3 Business model (hypothesis)
- Free: one limited public recovery project and public verification tools.
- Team subscription: hosted release automation, history, alerts and managed recovery drills per protected site.
- Higher tier: approvals, independent trust-key lifecycle, compliance-friendly export, support.
- Charge for convenience and managed operations—not for the chain's security properties. Price only after interviews; don't invent willingness-to-pay data.
- Cost model: storage/write fees (observed from live chain, not assumed), RPC reads, controlled CI compute, managed runtime and support. Report marginal cost per published release and per recovery verification.

## 10.4 Observability
Record request timestamp, correlation ID, chain ID/block, RPC-provider count, byte counts, SHA result, publication success, verification time, recovery first-content timing, error class and consented anonymous funnel events. For every metric, record denominator and collection method. No “time saved” without matched baseline.

# 11. Validation, experiments and quality

## 11.1 Build-breaking hypotheses
- H1: X Layer SiteRegistry publish→retrieve→verify is functional and can be reproduced by an independent reviewer.
- H2: Out-of-band release identity can be provisioned without becoming a confusing/security-weak step.
- H3: Users complete genuine recovery more successfully or meaningfully prefer it over a competent signed-static mirror.
- H4: Protected static/degraded experience retains useful user value even when original backend isn't restored.

**Kill/revise criteria:** fail H1; impersonation risk due to untrusted entry point; difference vs mirror insignificant in external tests; application can only show static screenshot while promising full restored app; unverifiable claims leak into UI.

## 11.2 Test matrix
| Class | Cases | Independent oracle |
|---|---|---|
| Unit | canonical path, hash vectors, manifest stable order, signature replay, role guards | Open test vectors and reference crypto |
| Contract/ABI | deployed address, chain ID, proxy pin, site identity, file reads, invalid selectors | Fresh RPC/code checks against pinned commit |
| Functional | fresh publish, update, previous release, interrupted upload, retry | Real chain receipt + separate client read |
| Positive | benign hosted modification, unreachable CDN, genuine onchain version | Independent curl/fetch and direct hash |
| Negative | healthy hosted copy, authorized update, unchanged edge asset | No false compromise language |
| Boundary | malicious public HTML, XSS attempt, large path, duplicate URL, bad RPC, wrong chain, key rotation | Sandbox tests and explicit failures |
| Baseline | signed mirror comparison with matched UI/input | Observer timing and qualitative comprehension |
| Accessibility | keyboard-only, zoom, reduced motion, screen reader | Manual+automated audit |
| Judge path | fresh guest browser, mobile 360px, script-muted test | External tester reports what happened |

## 11.3 Evidence package
`evidence/chain/` receipts, block and ABI pin; `evidence/recovery/` raw file hashes and independent read; `evidence/controls/` healthy/changed/authorized; `evidence/latency/` ≥3 acknowledge / visible / completed samples and methodology; `evidence/baseline/` matched mirror comparison; `evidence/user/` consented summarized usability pilot; `evidence/claims.json` claim→artifact mapping. Avoid publishing private information or raw personal data.

**Public claim rule:** publish only claims actually measured or explicitly described as proposals. Do not inflate the evidence table with mostly pending claims.


# 12. Risks, decisions and unresolved technical questions

| Risk | Severity | Validation / mitigation |
|---|---|---|
| Signed offchain mirror substitutes full product | Fatal product-lock risk | Matched A/B pilot, not hand-waving “decentralization” |
| Recovery entry point spoofed | Critical | Trust provisioning/bookmark, independent channel, clear identity and signed transition |
| SiteRegistry behavior mutable | High | Pin content digest/release at specific block, verify live ABI and historic reads |
| Protocol/contract upgrade | High | Implementation pin and cautious upgrade acknowledgment |
| Site depends on offchain services | High | Exclude unsupported capability or show degraded read-only UI |
| Security messaging overclaims | Critical | Banned-copy lint and public trust model |
| Publisher wallet/cost friction | Medium | Operator-only signing, no wallet for visitors, show live quotes |
| Uncontrolled uploads cost money | Medium | Explicit size caps, validate before write, limit org attempts |
| Demo depends on chain uptime | Medium | Genuine live path plus separately labeled recorded recovery replay; never present replay as live |
| Organizer changes deadline/rules | Medium | Recheck official page and submission form before final |

**Unresolved and must be investigated (not guessed):** current X Layer deployment addresses and code, SiteRegistry upload/append restrictions, opener activation and wallet costs, actual browser display latency, canonical activation and payment requirements, stable gateway bootstrap, source licensing, actual project-size limits, and whether target teams need/accept this workflow.

# 13. Final acceptance definition
Fallback is **ready for an honest hackathon submission** when:
1. A real onchain X Layer DeWEB release exists and can be independently retrieved and byte verified.
2. The public user can obtain it at a genuinely separate, correctly isolated origin.
3. An unexpected change to a harmless ordinary hosted fixture is differentiated from an approved update; unsupported observation is labeled unknown.
4. Release identity and trust assumptions remain legible with the sound off.
5. A credible signed independent mirror comparator has been built/tested and disclosed.
6. Guest journey, mobile, empty/error states, wallet-free viewing and repo clean-room setup all work.
7. Claims correspond to recorded measurements; security boundaries are clear.
8. All demos and links are live, the narrated real-footage film is ready, and the official form is validly completed.

**Product-lock status:** `REVISE; do not lock until a real sponsor advantage over signed mirrors is demonstrated`, pending live integration, paid-buyer signal and sponsor-removal test. A polished UI does not change this gate.

---



# Appendix A — Sources and evidence status

**Primary rule (checked 18 October 2026):** https://web3.okx.com/xlayer/build-x-series . One competition; 7 Dec 23:59 UTC provisional; X Layer integration, access link and product/business description required. Confirm the form on submission day. Eligibility terms also apply.

**Incident-class evidence (Tier C, not prevention proof):** https://www.bybit.com/en/learn/this-week-in-bybit/bybit-security-incident-timeline and https://www.bybit.com/en/press/post/bybit-confirms-security-integrity-amid-safe-wallet-incident-no-compromise-in-infrastructure-blt9986889e919da8d2 .

**Protocol spec:** https://github.com/TapeOutProtocol/TapeKit/blob/main/SPEC.md . Public v0.2 draft describes chain-based bytes, SHA-256 checks, limits, origin isolation, upgradable registry pinning. Listed addresses in its mainnet constants are for **BNB Chain**; do not use them on X Layer.

**Competitive context:** https://trytotapeout.github.io/TapeBrowser/ and https://github.com/trytotapeout/awesome-tapeout . TapeBrowser's announced script/file-change UX makes generic verification a collision.

**Technical deployment research, not our measurement:** https://github.com/NetLayerLabs/Cerebr/blob/main/TAPEOUT.md . A third-party fork study for X Layer, not a live test executed by the Fallback team.

**Unverified at the date of this PRD:** deployment cost, X Layer DeWEB upload/verification on our actual stack, customer demand, signed-mirror advantage, attack-prevention claims (not made), sponsor timing, conversion or retention. Evidence folders, logs and runtime screenshots are deliverables, not presently existing artifacts.

# Appendix B — Engineering build contract, to copy into repo

1. Evidence can revise assumptions in this PRD. Record revisions in `DECISIONS.md` with source/date.
2. Do not fabricate chain reads, timings, screenshots, user tests, transaction receipts or security grades.
3. UI state `VERIFIED` only derives from independently checked actual chain bytes and pinned identity, never default values or fake demo completion.
4. Never silently fall back to a local/hosted file if sponsor reads fail while retaining onchain verification language.
5. Keep measurable claim sources as raw machine-readable artifacts and preserve material failures.
6. No untrusted site code in privileged origin, no wallet injection in opaque preview.
7. Use identical controlled fixtures for baseline and Fallback. Disclose differences.
8. Commit incrementally; pin ABIs, addresses, deployment implementation, dependency versions.
9. Record actual sponsor acknowledge, visible and end-to-end latencies from ≥3 runs each.
10. Freeze features with enough time for real-session film, independent replay and final submission check.
