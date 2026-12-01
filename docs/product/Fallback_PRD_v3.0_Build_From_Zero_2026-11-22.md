> **Historical baseline (labelled 1 December 2026).** This is the requirements document the build started from. Statements such as "no implementation exists" describe the project on 22 November 2026, not today. For the current state see `README.md`, `TASKS.md` and `docs/product/SUBMISSION.md`. The canonical copy of each PRD version lives in `docs/product/`; copies elsewhere are byte-identical except for this note.

# FALLBACK

## Product Requirements Document v3.0 --- Build-from-Zero Edition

### X Layer × TapeOut Build X Hackathon

**Document date:** 22 November 2026\
**Competition deadline:** 7 December 2026, 23:59 UTC *(the original PRD
marks this as provisional; reconfirm on the official event page before
submission)*\
**Product status:** **CONCEPT --- NO IMPLEMENTATION EXISTS**\
**Document status:** Product and engineering requirements for a build
starting from zero.

> **This document is the source of truth for the initial build.** It
> does not claim that a repository, frontend, backend, database, smart
> contract, TapeOut integration, X Layer publication, recovery viewer,
> customer validation, benchmark, or submission already exists. Every
> capability described below is a requirement or proposal until
> demonstrated with real evidence.

------------------------------------------------------------------------

# 1. Executive summary

## 1.1 Product definition

**Fallback gives Web3 teams an independently retrievable copy of their
last approved website release, so users have somewhere to go when the
normal website becomes unavailable or the files being served no longer
match the approved release.**

Fallback is a release-continuity product for teams operating
browser-based Web3 products. A developer provides a static website
build. Fallback validates the bundle, publishes it through TapeOut DeWEB
on X Layer, independently retrieves the published files, verifies their
hashes against a deterministic manifest, and lets an authorized operator
approve that release. The operator receives a separate recovery URL that
can be distributed before an incident.

If the normal website later becomes unavailable or serves different
files, a visitor can use that independently distributed URL to retrieve
the approved static release. Visitors do not need a wallet or account.

Fallback is not a malware detector, an audit, a guarantee that code is
safe, or a complete restoration of a dynamic application. It verifies
that retrieved files match a previously recorded release identity. It
cannot prove that the approved release itself is benign.

## 1.2 The problem

A web product can become inaccessible or untrustworthy at the delivery
layer even when its team still has a known-good release artifact. During
an incident, the operator may need to locate an earlier build, establish
which version was approved, publish a static status or recovery page,
and distribute a working link.

The original PRD uses the February 2025 Bybit/Safe wallet frontend
incident as an incident-class reference. That incident motivates
independent delivery as a problem worth studying; it does **not** prove
Fallback would have prevented that theft or detected the compromise.

The initial customer problem to validate is narrower:

-   The team has a static release artifact it is willing to stand
    behind.
-   The normal website host or delivered files become unavailable or
    disputed.
-   The team needs an independently retrievable copy of a known release.
-   The recovery link must not depend solely on the potentially affected
    website.
-   Visitors need a clear explanation of what has and has not been
    verified.

## 1.3 Product promise

**"Keep a separately retrievable copy of the release you approved."**

The product must make four facts easy to understand:

1.  Which release is being offered.
2.  Who approved it, under the configured trust policy.
3.  Whether the retrieved files match the recorded manifest.
4.  Which parts of the original application will not work without its
    normal backend or external services.

## 1.4 Product category and target user

-   **Category:** release continuity, independent website recovery,
    developer operations.
-   **Primary user:** release engineer, technical lead, or incident
    responder responsible for a browser-based Web3 product.
-   **Initial customer segment:** DeFi interfaces, wallets and
    infrastructure products, dApps, DAO/governance tools, and Web3
    documentation/tooling teams.
-   **Visitor:** an end user opening a recovery URL. Visitors must not
    need an account or wallet.

------------------------------------------------------------------------

# 2. Current project reality

The project starts from zero. Do not infer implementation from this PRD
or from the earlier v2.0 concept document.

  -----------------------------------------------------------------------
  Area                    Current state           Required evidence
                                                  before calling it
                                                  complete
  ----------------------- ----------------------- -----------------------
  Product concept and     Documented              Approved scope and
  requirements                                    recorded decisions

  Git repository          Not created / not       Repository URL and
                          supplied                clean clone

  Frontend                Does not exist          Working screens and
                                                  tested flows

  Backend/API             Does not exist          Running endpoints and
                                                  tests

  Database                Does not exist          Schema, migrations,
                                                  persistence tests

  TapeOut integration     Not implemented or      Real publication and
                          proven                  independent retrieval

  X Layer integration     Not implemented or      Chain ID, verified
                          proven                  deployment identity,
                                                  transaction and block
                                                  evidence

  Manifest and hashing    Not implemented         Deterministic test
                                                  vectors and passing
                                                  tests

  Approval workflow       Not implemented         Explicit authorization
                                                  and state-transition
                                                  tests

  Recovery viewer         Not implemented         Separate-origin
                                                  retrieval and isolation
                                                  tests

  User validation         Not conducted           Interview notes and
                                                  observed task results

  Signed-mirror           Not conducted           Matched baseline
  comparison                                      results

  Demo/video/submission   Not produced            Final working demo,
                                                  recording and completed
                                                  submission
  -----------------------------------------------------------------------

**Rule:** no feature may be described as built, live, tested, verified,
or customer-validated until its evidence exists.

------------------------------------------------------------------------

# 3. Product scope

## 3.1 P0 --- must work for the hackathon

1.  Accept one static website build from a developer.
2.  Validate archive structure, file paths, file count, total size, and
    prohibited content.
3.  Generate a deterministic manifest containing normalized paths, byte
    sizes, and SHA-256 hashes.
4.  Publish the static site through a verified TapeOut DeWEB integration
    on X Layer.
5.  Independently retrieve the actual published files from the intended
    chain/site identity.
6.  Recompute and compare hashes against the manifest.
7.  Preserve the publication identity and evidence: chain,
    contract/registry identity, site/container identity, transaction,
    block, manifest digest, and verification result.
8.  Require explicit release approval after successful independent
    verification.
9.  Generate a separate public recovery URL that can be shared before an
    incident.
10. Serve the approved static release from a recovery viewer isolated
    from the operator dashboard and ordinary website.
11. Allow visitors to open the recovery experience without a wallet or
    account.
12. Show honest states for success, mismatch, partial functionality, and
    unavailable verification.

## 3.2 P1 --- only after P0 works end to end

-   Release history and clear supersession.
-   A controlled Recovery Drill that demonstrates an ordinary-host
    mismatch or outage using harmless test content.
-   Downloadable evidence report.
-   Copy-ready incident/status message.
-   Origin comparison for a controlled fixture.
-   Basic operator activity history.

## 3.3 P2 --- explicitly deferred

-   GitHub Actions or other CI integrations.
-   CLI and deployment automation.
-   Scheduled recovery drills.
-   Multiple projects and organization management.
-   Advanced roles, billing, enterprise support, and alert integrations.
-   Advanced monitoring and drift analytics.

## 3.4 Out of scope

-   Full restoration of dynamic applications.
-   Private APIs, authentication systems, databases, wallet state,
    backend transactions, or third-party services.
-   Malware detection, security audits, transaction protection, or
    guarantees that a release is safe.
-   A new blockchain browser or generic website verifier.
-   A new token, incentives, or custom storage protocol.
-   AI analysis or automated incident diagnosis.
-   Claims that publishing onchain makes a website immutable forever.

## 3.5 Static recovery boundary

The initial supported artifact is a static build: HTML, CSS, JavaScript,
fonts, images, and public deterministic assets. It must not contain
private keys, credentials, secrets, or private user data.

A site that depends on APIs, authentication, dynamic account state, or
other backend services may render its static interface, but the recovery
page must disclose those unavailable dependencies. If the full
application cannot operate without those services, the product must call
the output a **recovery page** or **static recovery copy**, not a
restored application.

------------------------------------------------------------------------

# 4. Core user journeys

## 4.1 Developer publishes a release

1.  Operator opens Fallback.
2.  Operator selects or uploads a static build archive.
3.  Fallback validates the archive and displays rejected files or
    unsupported dependencies.
4.  Fallback generates a deterministic manifest and release identity.
5.  Operator reviews the manifest and estimated publication
    requirements.
6.  Operator authorizes the TapeOut/X Layer publication transaction.
7.  Fallback waits for confirmed chain state according to the configured
    finality policy.
8.  A separate verification step retrieves the published files
    independently.
9.  Fallback recomputes hashes and compares every supported file with
    the manifest.
10. Fallback displays the actual result and evidence.
11. An authorized operator explicitly approves the release.
12. Fallback creates a recovery URL and copy-ready distribution
    instructions.

Publication and approval are separate actions. A successful upload is
not an approved release.

## 4.2 Visitor opens a recovery URL

1.  Visitor opens a previously distributed recovery URL.
2.  The recovery portal identifies the configured publisher and release.
3.  The portal independently checks the release identity and retrieves
    the required files.
4.  The portal verifies the files against the recorded manifest.
5.  The portal displays a precise result: verified match, mismatch,
    partial, unavailable, or untrusted identity.
6.  If the release is eligible, the visitor can open the static recovery
    version.
7.  The visitor sees a clear notice describing missing backend or
    external functionality.

No wallet connection, signature, payment, account creation, or operator
dashboard session is required for a visitor.

## 4.3 Operator runs a controlled Recovery Drill (P1)

1.  Operator selects a harmless test fixture.
2.  Fallback records the known approved release.
3.  The demo fixture is changed or made unavailable on its ordinary
    host.
4.  The operator opens the independent recovery URL.
5.  The recovery viewer retrieves the approved static files and verifies
    their hashes.
6.  The screen shows what happened, what was verified, and what remains
    unavailable.

All simulated disruptions must be labelled as controlled tests. Do not
present a test fixture as a real attack.

------------------------------------------------------------------------

# 5. Functional requirements

## 5.1 Upload and archive validation --- P0

-   Accept a documented static archive format.
-   Reject absolute paths, traversal paths (`../`), ambiguous encodings,
    duplicate normalized paths, symlinks unless explicitly supported and
    safely handled, and unsupported file types.
-   Enforce configurable maximum archive size, expanded size, file
    count, and per-file size.
-   Reject secrets and known credential file patterns where practical;
    explain that automated scanning is not a guarantee that an archive
    contains no secrets.
-   Require a valid entry point or an explicitly configured recovery
    route.
-   Show the operator a file inventory before publication.
-   Do not publish if validation fails.

## 5.2 Deterministic manifest --- P0

The manifest must include:

-   Schema version.
-   Chain ID and configured publication identity.
-   Site/container identity once assigned.
-   Application version and optional source commit.
-   Ordered normalized file paths.
-   File byte sizes.
-   SHA-256 digest per file.
-   A canonical manifest digest.
-   Creation time and provenance fields, clearly distinguishing supplied
    metadata from independently observed facts.

Canonicalization must be deterministic: stable path normalization,
stable ordering, stable JSON serialization, and documented digest
formatting. Publish test vectors for empty files, binary files, Unicode
paths where supported, and ordering.

The application-level release digest is not interchangeable with an
onchain file hash, a transaction hash, or an approver signature. The UI
and evidence report must preserve those distinctions.

## 5.3 TapeOut DeWEB publication --- P0

-   Integrate with the actual TapeOut protocol/client implementation
    selected for X Layer.
-   Pin the source commit, ABI, contract addresses, chain ID, and
    implementation identity used by the build.
-   Validate current X Layer deployments and activation requirements
    before any write.
-   Do not copy BNB Chain addresses into X Layer configuration.
-   Record transaction hash, block number, site/container identity, and
    relevant registry/processor identity.
-   Handle pending transactions, reverts, timeouts, and reorgs
    explicitly.
-   Do not show a successful publication state based only on a submitted
    transaction hash.

## 5.4 Independent retrieval and verification --- P0

This is the core technical proof.

-   Retrieve the published files through a separate read path, not from
    the upload buffer or local archive.
-   Confirm the chain and site/container identity.
-   Retrieve actual file bytes.
-   Recompute SHA-256 for each retrieved file.
-   Compare the retrieved bytes and hashes with the canonical manifest.
-   Report missing files, unexpected files, mismatched bytes,
    unavailable RPCs, and identity disagreements.
-   Retain evidence sufficient for an independent reviewer to reproduce
    the check.
-   A failed or inconclusive check must never become a green
    verification state.

Local hashing before upload is not independent verification.

## 5.5 Approval and release identity --- P0

-   Approval must bind to a specific manifest digest, chain identity,
    site/container identity, and release identity.
-   The operator must explicitly approve after independent verification.
-   The product must identify the configured approver or approval
    policy.
-   Key changes require an explicit trust transition; no silent key
    replacement.
-   A later release may supersede an earlier release but must not
    rewrite its history.
-   An old release must be labelled as old/superseded rather than
    silently presented as current.

For the first version, use the simplest verifiable approval design that
can be completed safely. A dedicated onchain release-anchor contract is
optional and must not delay proof of actual DeWEB publication and
retrieval. If approval is represented by an offchain signed manifest,
label that guarantee accurately.

## 5.6 Public recovery viewer --- P0

-   Deploy on an origin separate from the operator dashboard and
    ordinary website.
-   Do not depend on the ordinary website to discover the recovery URL
    during an incident; the URL must be distributed in advance.
-   Do not inject a wallet provider or expose operator session cookies.
-   Render untrusted site content in an isolated context with
    restrictive Content Security Policy and sandboxing.
-   Never grant untrusted content access to the parent DOM, privileged
    APIs, dashboard state, or wallet interfaces.
-   Display publisher identity, release identity, approval state,
    verification result, and limitations.
-   Make verification details available without overwhelming the primary
    visitor flow.
-   Provide clear retry behavior for unavailable chain/RPC data.
-   Never silently substitute a hosted/local copy when the independent
    chain retrieval fails.

## 5.7 Status language --- P0

Use precise labels such as:

-   `Release approved by configured publisher`
-   `Files match the recorded manifest`
-   `File mismatch`
-   `Cannot independently confirm`
-   `Old release`
-   `Partial functionality`
-   `Verification unavailable`
-   `Publisher identity not recognized`

Do not use unqualified labels such as `Safe`, `Secure`, `Unaffected`,
`Trusted`, `Safe to sign`, or `Guaranteed recovery`.

------------------------------------------------------------------------

# 6. Release lifecycle and state machine

A release should move through explicit states:

`DRAFT → VALIDATING → VALIDATED → AWAITING_PUBLICATION → PUBLISHING → PUBLISHED_UNVERIFIED → VERIFYING → VERIFIED_READY → APPROVED_CURRENT → SUPERSEDED`

Failure states must remain visible and recoverable:

-   `VALIDATION_FAILED`
-   `PUBLICATION_FAILED`
-   `VERIFICATION_FAILED`
-   `VERIFICATION_INCONCLUSIVE`
-   `APPROVAL_REJECTED`
-   `SUPERSESSION_FAILED`

Rules:

1.  A release cannot be approved before independent verification
    succeeds.
2.  A pending transaction is not a published release.
3.  A transaction receipt alone is not proof that every file can be
    retrieved and verified.
4.  A release with a hash mismatch cannot become approved.
5.  A superseded release remains in history.
6.  Every transition is validated server-side and is idempotent where
    possible.
7.  Concurrent approval/supersession attempts must fail safely rather
    than silently overwrite state.

Visitor-facing verification observations may use:

`UNKNOWN → CHECKING → MATCH | DIFFERENT | UNREACHABLE | INCONCLUSIVE`

These observations are time-bound. A previous match is not a permanent
guarantee about the chain, publisher, viewer, or current availability.

------------------------------------------------------------------------

# 7. Technical architecture proposal

The stack below is a proposal, not an assertion that any component has
been selected or created. Confirm compatibility with the real TapeOut
integration before committing to it.

## 7.1 Suggested stack

-   **Web:** Next.js and TypeScript.
-   **UI:** React with accessible components and CSS variables or
    Tailwind.
-   **API:** typed server route handlers for the initial version.
-   **Database:** PostgreSQL with Prisma or Drizzle.
-   **Chain client:** viem plus a pinned, compatible TapeKit
    implementation.
-   **Hashing:** Web Crypto SHA-256 or a well-reviewed runtime
    implementation with test vectors.
-   **Jobs:** a durable queue or database-backed worker for publication
    and verification.
-   **Hosting:** conventional managed hosting for the operator
    dashboard; a separate deployment/origin for the recovery viewer.
-   **Authentication:** OAuth or passkeys for operators. Visitors do not
    authenticate.
-   **Monitoring:** structured logs and error reporting, with secrets
    and private artifacts excluded.

Do not create microservices, a complex role system, or infrastructure
that does not serve the P0 end-to-end workflow.

## 7.2 Logical components

1.  Operator dashboard.
2.  Upload and validation service.
3.  Canonical manifest builder.
4.  TapeOut/X Layer publication adapter.
5.  Independent retrieval and verification worker.
6.  Release metadata store.
7.  Approval service.
8.  Separate public recovery portal and isolated static viewer.

The recovery portal must not require the dashboard to be operational at
incident time. The proof path and trust bootstrap must be documented.

## 7.3 Initial data model (proposed)

-   `Project`: id, name, slug, configured origin, chain configuration,
    publisher identity.
-   `Release`: id, project id, version, status, manifest digest, source
    commit, site/container identity, transaction hash, block number,
    timestamps.
-   `ReleaseFile`: release id, normalized path, size, SHA-256.
-   `VerificationRun`: release id, source identity, started/completed
    timestamps, result, per-file results, evidence reference.
-   `Approval`: release id, approver identity, signature or approval
    reference, policy version, timestamp.
-   `ReleaseEvent`: release id, event type, actor, timestamp, structured
    evidence.

Enforce state transitions and uniqueness constraints in the database and
service layer. Do not treat cached UI state as authoritative.

## 7.4 API surface (proposed)

  ----------------------------------------------------------------------------------
  Method                  Route                              Purpose
  ----------------------- ---------------------------------- -----------------------
  POST                    `/api/projects`                    Create a project

  POST                    `/api/projects/:id/releases`       Create a release draft

  POST                    `/api/releases/:id/validate`       Validate archive and
                                                             produce manifest

  POST                    `/api/releases/:id/publish`        Prepare/execute
                                                             authorized publication

  POST                    `/api/releases/:id/confirm`        Observe chain result
                                                             and start independent
                                                             verification

  POST                    `/api/releases/:id/approve`        Explicit approval after
                                                             verification

  GET                     `/api/public/releases/:id`         Public release metadata

  GET                     `/api/public/releases/:id/proof`   Verification evidence
                                                             and limitations

  POST                    `/api/projects/:id/drills`         Create a controlled
                                                             test drill (P1)
  ----------------------------------------------------------------------------------

These are proposed application endpoints, not TapeOut protocol
endpoints.

------------------------------------------------------------------------

# 8. X Layer and TapeOut technical proof

## 8.1 Mandatory Phase 0 spike

Before building the full dashboard, prove one real end-to-end path:

1.  Inspect the current TapeKit source and pin a commit.
2.  Inspect the X Layer registry/processor configuration and relevant
    ABI.
3.  Query the configured chain ID and verify deployed bytecode.
4.  Verify the current proxy and implementation identity where
    applicable.
5.  Publish a small, non-sensitive test site through the actual TapeOut
    DeWEB mechanism.
6.  Independently retrieve at least one published file.
7.  Recompute its SHA-256 and compare it with the recorded value.
8.  Capture transaction, block, site/container identity,
    contract/implementation identity, raw file bytes, and verification
    output.
9.  Repeat the test sufficiently to identify failure modes and
    distinguish acknowledgment, visible progress, and completed
    retrieval.

Use independent RPC sources for important state claims where supported.
Do not assume an address or deployment detail from an old note remains
current. The v2.0 source document recorded historical X Layer proxy
addresses reported on 28 September 2026; those are leads to revalidate,
not configuration values to copy.

## 8.2 Go/no-go gate

`<badge>`{=html}GO`</badge>`{=html} only if the team can demonstrate
real publication, independent retrieval, and byte verification using
actual X Layer/TapeOut data.

`<badge>`{=html}NO-GO`</badge>`{=html} if publication cannot be
completed, the published bytes cannot be independently retrieved,
verification relies on the local upload buffer, or the only working
recovery path depends on the ordinary origin.

If this gate fails, stop feature development and reassess the
integration or product concept. Do not hide the failure behind a mock,
static screenshot, or hosted fallback.

------------------------------------------------------------------------

# 9. Security, privacy, and trust boundaries

## 9.1 What verification proves

A successful hash match proves that the retrieved bytes match the bytes
represented by the checked manifest, subject to the correctness of the
manifest, retrieval path, hashing implementation, chain state, and
configured trust anchors.

It does **not** prove:

-   The code is benign.
-   The publisher was not compromised.
-   The approved release has no vulnerabilities.
-   The user's browser or device is uncompromised.
-   External APIs or backend services are available or safe.
-   The original incident was detected or prevented.

## 9.2 Mandatory controls

-   Validate and normalize all archive paths.
-   Enforce upload and decompression limits.
-   Keep secrets out of release bundles and logs.
-   Isolate untrusted HTML/JavaScript from privileged application
    contexts.
-   Use restrictive CSP and sandboxing.
-   Do not inject wallet APIs into recovery content.
-   Pin and verify the expected chain/contract implementation.
-   Treat RPC disagreement as inconclusive.
-   Fail closed on identity or hash mismatch.
-   Protect operator sessions and approval actions.
-   Use least-privilege CI credentials if CI integration is added later.
-   Keep recovery access independent from the normal website.
-   Provide a clear trust model and key-rotation process.

------------------------------------------------------------------------

# 10. Product experience and visual requirements

## 10.1 Primary screens

**A. Start / project screen** - One clear action: create a recovery
release. - Explain supported static content and limitations before
upload. - No inflated security claims.

**B. Release preparation** - Step sequence: select build → validate →
publish → independently verify → approve → share. - Show file inventory,
validation errors, size limits, and publication requirements. - Approval
is disabled until verification succeeds.

**C. Release evidence** - Show release identity, chain, site/container,
transaction, block, manifest digest, approver, and per-file
verification. - Separate observed facts from operator-supplied
metadata. - Make failure states as legible as success states.

**D. Public recovery page** - Publisher identity and release version. -
One dominant action to open the recovery version. - Verification result
and timestamp. - Clear partial-functionality notice. - Details drawer
for chain and file evidence. - No login or wallet prompt.

**E. Recovery Drill (P1)** - Two clearly labelled test states: ordinary
origin and independent recovery. - A timeline of actual events and
results. - All simulated changes labelled as controlled demo activity.

## 10.2 Accessibility and responsive behavior

-   Support mobile widths from 360px.
-   Keyboard navigation and visible focus.
-   Screen-reader labels for verification state.
-   Do not rely on color alone.
-   Reduced-motion support.
-   Errors must remain understandable during slow or failed requests.
-   Do not hide important limitations below a long technical
    explanation.

------------------------------------------------------------------------

# 11. Competition positioning and demo

## 11.1 Positioning

Fallback is an operator workflow for preparing and distributing a
separately retrievable static release. It is not a new generic verifier
or browser.

**Short pitch:** "When your normal website goes down or serves the wrong
files, Fallback gives users an independent way to retrieve the release
your team approved."

## 11.2 Sponsor fit

The X Layer/TapeOut integration is material only if the demo proves that
the recovery copy is actually published and independently retrieved
through the intended DeWEB path. Merely mentioning X Layer, displaying a
transaction hash, or hashing a local ZIP does not prove the product
works.

The project must fairly compare itself with a competent signed static
mirror. If the mirror provides equivalent user value with lower
complexity and cost, the team must revise its claims or stop claiming a
differentiated benefit.

## 11.3 Demo sequence

1.  Show the operator selecting a real static build.
2.  Show archive validation and manifest creation.
3.  Publish the site through the actual TapeOut/X Layer integration.
4.  Show the independent retrieval and file-hash verification.
5.  Approve the release and display the recovery URL.
6.  In a labelled controlled test, alter or disable the ordinary-host
    fixture.
7.  Open the previously distributed recovery URL in a clean browser.
8.  Show the actual retrieved release and verification evidence.
9.  Demonstrate one limitation honestly, such as a backend-dependent
    function being unavailable.
10. Close with the product boundary: verified bytes are not a guarantee
    of safe code.

Target film length: approximately 2--2.5 minutes. Use real product
footage. If a recorded replay is used because a live service is
unavailable, label it as a recording and do not present it as a live
transaction.

------------------------------------------------------------------------

# 12. Validation and success metrics

All numbers below are targets, not completed results.

## 12.1 Customer discovery

-   Interview at least three release engineers or technical leads.
-   Ask what they do today when their website is unavailable or a
    release is disputed.
-   Ask what artifact they already trust and distribute.
-   Test whether they would actually maintain and distribute a separate
    recovery URL.
-   Record negative feedback and disinterest, not only positive
    reactions.

## 12.2 External usability

-   At least two people who did not build the product attempt to open
    the recovery URL without coaching.
-   Record task completion, time to first useful content, errors, and
    whether they understand the verification result and limitations.
-   Do not describe a successful demo as customer validation.

## 12.3 Signed-mirror baseline

Build or specify a comparable signed static mirror with the same content
and similar user experience. Compare:

-   Setup time.
-   Time to publish and retrieve.
-   Time to first useful content during a controlled outage.
-   Correct identification of the approved release.
-   User understanding of what verification proves.
-   Operator burden and recurring cost.
-   Failure modes and recovery reliability.

If no material user-valued advantage is demonstrated, do not claim that
Fallback is superior because it uses a blockchain.

## 12.4 Metrics

-   End-to-end time from selected build to independently retrievable
    release.
-   Percentage of published files independently retrieved and
    hash-verified.
-   Visitor success rate opening the recovery version.
-   Time to first useful content.
-   False-positive and inconclusive verification rates.
-   Operator effort and cost per release.
-   Percentage of testers who correctly explain the trust boundary.

Every metric must include its denominator, collection method,
conditions, and failures.

------------------------------------------------------------------------

# 13. Build plan: 22 November--7 December 2026

This schedule assumes one small team or solo builder and is aggressive.
The technical proof gate takes priority over UI completeness.

  --------------------------------------------------------------------------------
  Dates             Phase             Deliverables               Exit condition
  ----------------- ----------------- -------------------------- -----------------
  22--23 Nov        Phase 0:          Create repo; inspect       Real end-to-end
                    feasibility       TapeKit/X Layer; publish   proof or explicit
                                      one test file;             no-go
                                      independently retrieve and 
                                      hash-verify it; save       
                                      evidence                   

  24--25 Nov        Foundation        App shell, project/release Valid and invalid
                                      data model, upload and     archive tests
                                      archive validation,        pass
                                      deterministic manifest     

  26--28 Nov        Publication       TapeOut adapter,           Real release can
                                      transaction lifecycle,     be published
                                      chain identity and         
                                      evidence capture           

  29--30 Nov        Verification      Independent retrieval,     Real published
                                      per-file hashes, failure   files verify
                                      handling, release state    independently
                                      machine                    

  1--2 Dec          Recovery viewer   Separate origin, isolated  Recovery URL
                                      rendering, wallet-free     works without
                                      visitor journey            normal origin

  3 Dec             Approval and demo Explicit approval, release Full P0 journey
                                      history, controlled        works end to end
                                      incident fixture           

  4 Dec             Recovery Drill    P1 drill if P0 is stable,  No fake success
                    and polish        error states,              states; core demo
                                      responsive/accessibility   reliable
                                      pass                       

  5 Dec             External testing  Two outside recovery       Findings
                                      testers; capture failures  documented
                                      and feedback               

  6 Dec             Submission        Demo recording, project    Submission
                    package           description, links,        checklist
                                      evidence, clean setup      complete

  7 Dec             Final buffer      Recheck official           Submit before
                                      rules/deadline, verify     23:59 UTC
                                      links and submission       
  --------------------------------------------------------------------------------

If the Phase 0 proof takes longer than expected, cut P1 features and
polish. Do not cut independent retrieval, verification, recovery
isolation, or honest status reporting.

------------------------------------------------------------------------

# 14. Definition of done

## P0 acceptance

-   [ ] A clean repository can be cloned and run using documented
    commands.
-   [ ] A developer can upload a supported static archive.
-   [ ] Invalid paths, oversized archives, and prohibited files are
    rejected.
-   [ ] Manifest generation is deterministic and covered by test
    vectors.
-   [ ] A real static site is published through TapeOut DeWEB on X
    Layer.
-   [ ] Published bytes are independently retrieved.
-   [ ] Retrieved bytes are checked against the manifest.
-   [ ] Chain, contract/site identity, transaction, block, and
    verification evidence are captured.
-   [ ] Release approval is explicit and bound to the verified release
    identity.
-   [ ] A separate recovery URL is generated and can be distributed in
    advance.
-   [ ] A visitor can use the recovery URL without wallet or account.
-   [ ] Recovery viewer is isolated from privileged dashboard state.
-   [ ] Partial functionality and verification failures are clearly
    disclosed.
-   [ ] No hosted/local fallback is misrepresented as independent
    retrieval.
-   [ ] A clean-browser end-to-end demo works.

## P1 acceptance, if time permits

-   [ ] Controlled Recovery Drill works with harmless test content.
-   [ ] Release history and supersession are clear.
-   [ ] Evidence report can be exported.
-   [ ] At least two external visitors have attempted the recovery flow.

## Submission acceptance

-   [ ] Official competition requirements and deadline reconfirmed.
-   [ ] X Layer/TapeOut integration evidence is real and reproducible.
-   [ ] Project description and demo links work.
-   [ ] Demo footage accurately represents the product.
-   [ ] Limitations and trust assumptions are disclosed.
-   [ ] No unmeasured performance, security, or customer claims are
    included.

------------------------------------------------------------------------

# 15. Stop conditions and decision rules

Stop or revise the project if:

1.  Real TapeOut/X Layer publication cannot be achieved.
2.  Published files cannot be independently retrieved and verified.
3.  The recovery viewer depends on the ordinary website or dashboard at
    incident time.
4.  The implementation can only demonstrate local hashing or mocked
    chain data.
5.  The signed-mirror baseline performs equally well and no recurring
    operator value is found.
6.  Testers misunderstand byte matching as proof that code is safe.
7.  The team cannot complete the core visitor journey reliably before
    submission.

A smaller, honest product is preferable to a broad, unproven security
promise.

------------------------------------------------------------------------

# 16. Engineering execution rules

1.  Start from zero. Do not assume a repository, app, service, contract,
    or integration exists.
2.  Inspect current TapeOut/X Layer documentation and source before
    choosing addresses or APIs.
3.  Pin source commits, ABIs, chain IDs, deployment identities, and
    dependency versions.
4.  Never reuse BNB Chain addresses as X Layer configuration.
5.  Never fabricate transactions, chain reads, timings, user tests,
    screenshots, or security grades.
6.  Never display `VERIFIED` unless independently retrieved bytes and
    pinned identity have actually been checked.
7.  Never silently fall back to a local or hosted copy while retaining
    onchain verification language.
8.  Keep publication, verification, and approval as separate lifecycle
    steps.
9.  Record technical decisions and evidence as they happen.
10. Build the end-to-end proof before spending time on visual polish.
11. Keep the scope static and narrow until external users demonstrate a
    reason to expand it.
12. Preserve failure evidence; do not delete inconvenient results from
    the demo or report.

------------------------------------------------------------------------

# Appendix A --- Source references carried forward from v2.0

These references are starting points and must be rechecked for current
status before implementation or submission.

-   X Layer Build X competition page:
    https://web3.okx.com/xlayer/build-x-series
-   TapeKit specification:
    https://github.com/TapeOutProtocol/TapeKit/blob/main/SPEC.md
-   TapeBrowser: https://trytotapeout.github.io/TapeBrowser/
-   TapeOut ecosystem references:
    https://github.com/trytotapeout/awesome-tapeout
-   Third-party X Layer/TapeOut research:
    https://github.com/NetLayerLabs/Cerebr/blob/main/TAPEOUT.md
-   Bybit incident chronology:
    https://www.bybit.com/en/learn/this-week-in-bybit/bybit-security-incident-timeline
-   Bybit follow-up statement:
    https://www.bybit.com/en/press/post/bybit-confirms-security-integrity-amid-safe-wallet-incident-no-compromise-in-infrastructure-blt9986889e919da8d2

The original v2.0 PRD notes that TapeKit's published draft includes BNB
Chain-specific constants and that X Layer deployment details must be
verified independently. Treat any historical address in that document as
a research lead only.

# Appendix B --- First work session checklist

-   [ ] Create the Git repository and default branch.
-   [ ] Add this PRD as the product requirements source of truth.
-   [ ] Add a decisions/evidence log.
-   [ ] Pin the TapeKit source commit to inspect.
-   [ ] Confirm X Layer chain ID and current registry/processor
    deployment.
-   [ ] Create the smallest non-sensitive static test site.
-   [ ] Publish it through the real DeWEB path.
-   [ ] Retrieve the published file through an independent read path.
-   [ ] Recompute SHA-256 and compare with the recorded value.
-   [ ] Save raw evidence and write a short go/no-go decision.

**The next engineering milestone is not a polished dashboard. It is one
real publish → independent retrieve → hash-verify cycle on X Layer.**
