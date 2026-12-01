# FALLBACK — AUTONOMOUS BUILD EXECUTION BRIEF
## Agent handoff | X Layer × TapeOut Build X Hackathon
**Prepared:** 22 November 2026  
**Product state:** Zero implementation. Start from an empty or unverified workspace.  
**Primary product specification:** `Fallback_PRD_v3.0_Build_From_Zero_2026-11-22.md`

---

# 0. Mission and completion rule

You are the autonomous engineering agent responsible for taking Fallback from its current zero-implementation state to a working, tested, demonstrable, submission-ready product.

**Do not stop after planning, researching, scaffolding, or producing a prototype.** Continue through implementation, integration, testing, bug fixing, accessibility, responsive QA, documentation needed to run the product, deployment preparation, demo preparation, and final verification.

You may stop only when one of these conditions is true:

1. All completion criteria in this brief and the PRD are satisfied with evidence; or
2. A genuinely unavoidable manual action is required from the human, such as access to a private repository, a user-controlled wallet signature, a paid account activation, a secret that must never be disclosed to the agent, or an external approval that only the human can provide.

A missing credential is not permission to abandon the rest of the work. Continue all tasks that do not require it. Prepare the exact command, transaction details, configuration instructions, and expected result for the human. Mark only the blocked action as `WAITING_FOR_HUMAN`; continue other work.

**Never claim completion without proof. Never fabricate a green check, transaction, chain read, benchmark, screenshot, user test, deployment, or security result.**

The human wants the agent to work independently and persistently. Do not ask broad preference questions. Make sound, reversible engineering decisions, record them, and continue. Ask for human input only when a decision is genuinely irreversible, security-sensitive, financially consequential, or impossible to infer safely.

---

# 1. Mandatory first actions

1. Inspect the entire provided workspace and identify whether a repository already exists. Do not assume it does.
2. If a repository exists, inspect its status, branches, package manager, scripts, dependencies, source tree, tests, deployment config, and existing design assets before modifying it.
3. If no repository exists and a writable workspace is available, create the project repository and initialize version control.
4. Read the complete PRD v3.0. It is the product requirements source of truth. Read the original v2.0 only as research/context; v3.0 supersedes its build framing.
5. Create and maintain:
   - `AGENTS.md` — durable instructions for future coding agents.
   - `DECISIONS.md` — dated decisions, alternatives, rationale, and consequences.
   - `TASKS.md` — checklist with status, owner/agent, evidence, and blockers.
   - `evidence/` — actual logs, test reports, chain receipts, screenshots, benchmark data, and reproducibility instructions.
   - `RUNBOOK.md` — exact setup, run, test, deploy, and recovery instructions.
6. Establish the current state honestly. A blank project is `NOT IMPLEMENTED`, not `IN PROGRESS` or `DONE`.
7. Create a milestone plan, then immediately execute the first milestone. Do not return a plan as the final deliverable.

If repository access is not available in the current environment, complete all repository-independent research and implementation preparation, then ask for the exact repository/workspace access as the one manual blocker. Do not pretend to have edited a remote repository.

---

# 2. Product definition and non-negotiable scope

Fallback gives Web3 teams an independently retrievable copy of their last approved website release, so users have somewhere to go when the normal website becomes unavailable or the delivered files no longer match the approved release.

The first product is a **static website release continuity and recovery tool**. It is not a malware detector, audit, universal website verifier, wallet transaction protector, or full restoration of dynamic applications.

## P0 — mandatory end-to-end capabilities

- Accept one static website build.
- Validate archive paths, file count, expanded size, file size, and prohibited content.
- Generate a deterministic manifest with normalized paths, sizes, and SHA-256 hashes.
- Publish through the real TapeOut DeWEB integration on X Layer.
- Independently retrieve actual published bytes.
- Recompute hashes and compare with the manifest.
- Preserve chain/site/contract/transaction/block/manifest/verification evidence.
- Require explicit operator approval after successful independent verification.
- Generate a recovery URL separate from the normal website and operator dashboard.
- Serve the approved static release in an isolated viewer.
- Allow visitors to use the recovery URL without a wallet or account.
- Display precise success, mismatch, partial, unavailable, and untrusted states.

## P1 — only after P0 is real and stable

- Release history and supersession.
- Controlled Recovery Drill using harmless test assets.
- Exportable evidence report.
- Copy-ready incident/status note.
- Basic origin comparison.

## Explicit exclusions

No dynamic backend restoration, authentication restoration, private API restoration, database recovery, wallet state recovery, transaction execution, token, AI, generic security scanner, or new browser. Do not expand scope unless evidence shows a critical need and the P0 path is complete.

## Truth rules

- A local hash is not independent verification.
- A submitted transaction is not confirmed publication.
- A transaction receipt is not proof that every file can be independently retrieved.
- A hash match does not prove code is safe.
- A static copy is not a restored dynamic application.
- An old release is not necessarily the current release.
- If RPCs disagree, return inconclusive; never vote/guess a green result.
- Never silently fall back to hosted/local content while calling it onchain verified.

---

# 3. Execution loop — continue until done

Use this loop continuously:

1. Inspect current task state and repository status.
2. Choose the highest-priority unblocked task that advances a P0 requirement.
3. Read the relevant official documentation/source before implementing unfamiliar or security-sensitive behavior.
4. Implement the smallest complete slice.
5. Add or update unit, integration, and browser tests.
6. Run formatting, lint, typecheck, unit tests, integration tests, and relevant E2E tests.
7. Run the app and inspect the actual rendered UI at desktop and mobile viewports.
8. Fix every regression caused by the change.
9. Save evidence and update `TASKS.md`, `DECISIONS.md`, and `AGENTS.md` where needed.
10. Commit coherent working changes if repository policy permits.
11. Immediately select the next unblocked task.

Do not stop after one milestone. Do not ask the user to approve ordinary implementation choices. If a task is blocked by missing secrets, continue with mocks only for isolated development and tests, clearly label them, and keep working on all other tasks. Mocks must never be used to claim real integration success.

## Blocker protocol

When a real manual action is necessary, write `MANUAL_ACTION_REQUIRED.md` with:

- Exact action the human must perform.
- Why the agent cannot perform it.
- Exact account/site/chain/environment involved.
- Exact command or UI steps.
- Exact value/transaction being requested, without exposing secrets.
- Expected result and how the agent will verify it.
- What work is already complete.
- What the agent can continue while waiting.

Ask one concise question/action request. Never ask the human to paste private keys, seed phrases, passwords, or recovery codes. Prefer wallet confirmation, secret manager, or environment variable injection controlled by the human.

---

# 4. Frontend mandate — highest visual and interaction quality

The frontend is a first-class product deliverable. Do not produce a generic admin dashboard, default template, unstyled scaffold, or collection of placeholder cards.

## 4.1 Design before coding

Before implementing screens:

1. Map each P0 user journey to screens, states, and transitions.
2. Define the information hierarchy for operator and visitor experiences separately.
3. Create a design token sheet for color, type, spacing, radii, elevation, borders, focus, and motion.
4. Create a component inventory and interaction/state matrix.
5. Create high-fidelity screen references or Storybook stories for the key screens.
6. Review every screen against the PRD before implementation.

The interface must look like a deliberate, credible developer infrastructure product: calm, precise, trustworthy, restrained, and legible. Use a coherent visual system rather than decoration. Avoid gratuitous gradients, excessive glassmorphism, glowing borders, noisy backgrounds, oversized empty hero sections, random icon use, and generic SaaS dashboard clichés.

## 4.2 Required screen designs

### A. Operator workspace
- Clear product identity and concise navigation.
- Project/release status that distinguishes draft, published, independently verified, approved, superseded, and failed.
- One obvious next action.
- Empty state that explains how to create the first recovery release.
- No fabricated projects, activity, uptime, or metrics.

### B. New release flow
- Stepper: Select build → Validate → Publish → Independently verify → Approve → Share.
- Drag/drop upload plus accessible file picker.
- File inventory with path, type, size, validation status.
- Clear rejected-file reasons.
- Manifest digest and release identity in a technical details disclosure.
- Publication costs/requirements only when actually sourced from live integration.
- Approval disabled until independent verification succeeds.
- Confirmations for costly or irreversible actions.

### C. Release evidence view
- Clear release identity and version.
- Chain ID, registry/contract identity, site/container identity, transaction, block, manifest digest, approver.
- Per-file match/mismatch/missing state.
- Distinguish operator-supplied metadata from independently observed data.
- Copyable transaction and digest values.
- Real timestamps and explicit loading/error states.

### D. Public recovery portal
- Independent, visitor-facing layout—not a copy of the operator dashboard.
- Publisher identity and release version.
- Prominent action to open the recovery version.
- Clear result and checked time.
- Plain-language explanation of what matching files means and does not mean.
- Clear partial functionality warning when backend/API services are unavailable.
- Technical evidence behind a progressive disclosure/details section.
- No account creation, wallet prompt, operator navigation, or irrelevant dashboard UI.

### E. Controlled Recovery Drill (P1)
- Explicitly labelled test environment.
- Side-by-side ordinary-origin and recovery outcomes.
- Event timeline based on real test events.
- Clear indication of simulated/controlled actions.
- Never imply a real attacker or real compromise.

### F. Global states
Design and implement:
- First-use empty state.
- Loading/skeleton state.
- Slow network state.
- Upload progress and cancellation.
- Validation failure.
- Publication pending, confirmed, reverted, and unknown.
- Independent retrieval in progress.
- Verified match.
- Mismatch.
- Partial files.
- RPC disagreement.
- Wrong chain.
- Unknown/changed implementation.
- Recovery unavailable.
- Superseded release.
- 404 and unexpected application error.
- Mobile navigation and small viewport layout.

Every state must have useful next steps. Do not use color alone to communicate status.

## 4.3 Visual system requirements

Create tokens, not scattered one-off values. Use the PRD's restrained visual direction as a starting point, but refine based on contrast and real rendered screens.

- Typography: highly legible sans-serif for interface; tabular/monospaced numerals for hashes, addresses, blocks, and transaction identifiers.
- Use consistent type scale, line heights, weights, and max line lengths.
- Use a spacing scale consistently.
- Use a restrained semantic palette: neutral surfaces; distinct success, warning, danger, and informational states.
- Verify WCAG 2.2 AA contrast for text and interactive controls.
- Focus indicators must be visible and not removed.
- Touch targets must be comfortably usable on mobile.
- Use real icons from one consistent icon library; never mix random emoji into the product UI.
- Use motion only to clarify state changes; respect `prefers-reduced-motion`.
- Ensure long hashes/addresses wrap or truncate with a reliable copy/full-value affordance.
- Avoid layout shifts during upload, loading, and verification.
- Provide dark/light theme only if both can be implemented and tested properly; do not ship a broken theme toggle.

## 4.4 Component quality rules

- Prefer semantic HTML elements over clickable `div`s.
- All form controls require persistent, programmatically associated labels.
- Every interactive element must work with keyboard.
- Dialogs must manage focus, support Escape where appropriate, and return focus correctly.
- Menus, tabs, toasts, tooltips, and disclosure widgets must follow expected keyboard and ARIA patterns.
- Async status updates must be announced accessibly.
- Use correct heading hierarchy and landmark structure.
- Avoid placeholder text as the only label.
- Ensure visible validation messages are associated with their inputs.
- Use design tokens and shared components; do not duplicate slightly different buttons/forms across pages.
- No dead buttons, fake links, fake toggles, or inert navigation.
- No horizontal overflow at 360px viewport width.
- Test at 360px, 390px, 768px, 1024px, 1280px, and 1440px.
- Verify zoom/reflow and keyboard-only flows.

## 4.5 Frontend acceptance gate

A screen is not done merely because it compiles. It must:
- Match its approved design reference.
- Work with real state/data or clearly labelled development fixtures.
- Have loading, empty, error, and success states.
- Pass responsive review.
- Pass automated accessibility checks with no unexplained serious violations.
- Pass keyboard interaction review.
- Have browser tests for critical actions.
- Have no console errors or broken network requests in its expected path.
- Be reviewed with screenshots at desktop and mobile sizes.

---

# 5. Frontend reference library — use these sources

Use official documentation as implementation authority. Read the relevant sections before coding; do not blindly copy a third-party template.

## Framework and styling
- Next.js App Router: https://nextjs.org/docs/app
- Next.js production checklist: https://nextjs.org/docs/app/guides/production-checklist
- Tailwind CSS with Next.js: https://tailwindcss.com/docs/installation/framework-guides/nextjs
- React docs: https://react.dev/learn

## Components and accessibility
- shadcn/ui Next.js installation: https://ui.shadcn.com/docs/installation/next
- Radix UI introduction: https://www.radix-ui.com/primitives/docs/overview/introduction
- Radix accessibility guidance: https://www.radix-ui.com/primitives/docs/overview/accessibility
- Lucide React icons: https://lucide.dev/guide/packages/lucide-react
- WAI-ARIA Authoring Practices: https://www.w3.org/WAI/ARIA/apg/
- WCAG 2.2: https://www.w3.org/TR/WCAG22/
- GOV.UK accessibility for developers: https://www.gov.uk/service-manual/technology/accessibility-for-developers-an-introduction
- DWP frontend accessibility guidance: https://accessibility-manual.dwp.gov.uk/guidance-for-your-job-role/software-engineer-or-frontend-developer
- Carbon form accessibility reference: https://www.carbondesignsystem.com/building-blocks/core/components/form/accessibility

## Component QA and browser testing
- Playwright writing tests: https://playwright.dev/docs/writing-tests
- Playwright assertions: https://playwright.dev/docs/test-assertions
- Playwright accessibility testing: https://playwright.dev/docs/accessibility-testing
- Storybook accessibility testing: https://storybook.js.org/docs/writing-tests/accessibility-testing
- Storybook test stories: https://storybook.js.org/docs/11/ai/skills/test-stories
- axe-core: https://github.com/dequelabs/axe-core

## Design inspiration / patterns
Use these as pattern references, not as permission to copy their branding:
- Carbon Design System: https://carbondesignsystem.com/
- GOV.UK Design System: https://design-system.service.gov.uk/
- shadcn/ui component examples: https://ui.shadcn.com/docs/components
- Radix primitives: https://www.radix-ui.com/primitives

## Frontend implementation preference
If the repository is empty, use a modern, supported Next.js App Router + TypeScript + Tailwind CSS setup. Use shadcn/ui components built on Radix where appropriate, with Lucide icons. Keep dependencies limited and justify additions. Follow current official installation docs rather than stale blog tutorials.

Use Server Components by default; introduce Client Components only for real interactivity. Keep server secrets and chain credentials out of client bundles. Use the framework's supported font and image optimization features where relevant.

---

# 6. TapeOut / X Layer integration — prove before product polish

This is the highest-risk technical dependency. Research and validate the real integration before implementing assumptions.

## Required references
- TapeKit specification: https://github.com/TapeOutProtocol/TapeKit/blob/main/SPEC.md
- TAP-10 DeWEB Access and Messaging Layers: https://github.com/TapeOutProtocol/TAPs/blob/main/TAPs/TAP-10.md
- TapeBrowser: https://trytotapeout.github.io/TapeBrowser/
- TapeOut ecosystem references: https://github.com/trytotapeout/awesome-tapeout
- X Layer official developer documentation: https://docs.xlayer.tech/

## Mandatory protocol investigation

1. Read the current specification and relevant reference implementation source at a pinned commit.
2. Determine which exact protocol path supports X Layer and whether the current SiteRegistry deployment supports the required write and read operations.
3. Confirm chain ID from authoritative current X Layer documentation and live `eth_chainId`.
4. Discover current registry, processor, opener, container, proxy, and implementation addresses from authoritative current sources.
5. Verify deployed bytecode and proxy implementation slots. Do not trust an address merely because it appears in an old PRD, issue, fork, tutorial, or code snippet.
6. Inspect upload semantics, chunking, path rules, file limits, content types, activation/payment requirements, and read methods.
7. Use the exact X Layer-compatible ABI and client code.
8. Publish a small, non-sensitive fixture.
9. Independently read the actual published file from a separate path.
10. Recompute SHA-256 from returned bytes and compare against the authoritative recorded digest.
11. Capture transaction, block, contract identity, site/container identity, raw bytes, and verification logs.
12. Repeat and test negative cases: wrong path, missing file, hash mismatch, RPC timeout/disagreement, wrong chain, pending/reverted transaction, and changed implementation.

**Important documentation conflict to resolve:** the surfaced TapeKit SPEC v0.2 labels its mainnet constants as BNB Smart Chain / chainId 56. TAP-10 describes DeWEB access for BNB Smart Chain, Base, and X Layer. Do not copy SPEC v0.2 addresses into X Layer. Determine the X Layer deployment and integration from current authoritative evidence.

## No-go gate

Do not build the full product around a fake or guessed adapter. First prove one real `publish → independent retrieve → hash verify` cycle. If this is impossible, report the exact technical blocker and evaluate the next best protocol-supported route. Continue unrelated product, test harness, and UX work, but do not claim sponsor integration is complete.

---

# 7. Security architecture and implementation rules

- Treat every uploaded website as untrusted executable content.
- Recovery viewer must be on a separate origin from the operator dashboard and normal website.
- Render untrusted site code only in an appropriately sandboxed context; never grant `allow-same-origin` casually.
- No wallet provider injection into visitor recovery content.
- Never expose dashboard cookies, tokens, local storage, or privileged APIs to site content.
- Apply restrictive CSP and validate every file path.
- Enforce archive/decompression limits before publication.
- Reject secrets and private material; do not log uploaded private files.
- Pin chain/contract implementation identity and fail closed when unknown.
- Independent chain reads must follow the protocol's actual consistency rules.
- RPC disagreement or unavailable verification means `INCONCLUSIVE`/`UNAVAILABLE`, not success.
- Verify every file's actual bytes and size.
- Do not assume a contract proxy is immutable; check implementation identity.
- Separate publication, independent verification, and approval.
- Approval must bind to the exact release digest/site/chain identity.
- Keep old approvals and supersession history; do not rewrite history.
- Never sign, spend, deploy, or change production trust settings without explicit human authorization when the action is irreversible or financially consequential.
- Never request private keys, seed phrases, passwords, or recovery codes.

---

# 8. Testing and quality gates

## Required automated checks

Configure the project to run appropriate scripts for:
- Formatting.
- Lint.
- TypeScript type checking.
- Unit tests.
- Integration tests.
- Contract/ABI tests where possible.
- Playwright end-to-end tests.
- Accessibility scans with axe.
- Production build.

Run focused tests after each change and the full suite at each milestone. Do not weaken tests, lower accessibility thresholds, skip failing tests, or delete assertions merely to get a green run. Fix the underlying issue or document a justified, narrowly scoped exception.

## Required unit tests

- Archive path normalization and traversal rejection.
- Duplicate normalized path rejection.
- File count/size/expanded size boundaries.
- Deterministic manifest order and serialization.
- SHA-256 known vectors, including empty and binary files.
- Release identity construction.
- State transition guards.
- Approval binding and replay protection.
- Supersession semantics.
- RPC disagreement handling.
- Wrong chain and changed implementation handling.

## Required integration tests

- Upload validation to manifest creation.
- Publication state transitions.
- Transaction pending/confirmed/reverted paths.
- Independent read path.
- File byte/hash mismatch.
- Missing and partial files.
- Approval cannot occur before verification.
- Recovery viewer does not depend on normal origin.
- Visitor flow requires no wallet/account.
- Untrusted content cannot access privileged origin state.

## Required E2E tests

1. Fresh operator opens app and sees honest empty state.
2. Operator uploads valid static bundle.
3. Invalid bundle is rejected with actionable explanation.
4. Operator publishes fixture using test environment or real X Layer when authorized.
5. UI shows pending until actual confirmation.
6. Independent verification succeeds only after actual retrieval.
7. Hash mismatch produces failure, never green.
8. Operator explicitly approves verified release.
9. Visitor opens separate recovery URL without login or wallet.
10. Recovery page explains partial backend limitations.
11. Old release is labelled superseded after a new approved release.
12. Every key screen works at mobile and desktop sizes.

## Manual QA

Automated tests are necessary but insufficient. Manually inspect:
- Keyboard-only operation.
- Focus order and focus return.
- Screen reader labels and live status announcements.
- Zoom/reflow.
- Contrast and focus visibility.
- Slow network and offline states.
- Long hashes/addresses.
- Mobile touch targets.
- Actual browser console/network behavior.
- Recovery viewer isolation.

## Release gate

No P0 release is complete with:
- Failing tests.
- Type or lint errors.
- Unexplained console errors.
- Broken critical navigation.
- Fake data represented as live data.
- Unhandled security-critical error states.
- Known critical/high severity security issue.
- Unexplained serious accessibility violations.
- Unverified deployment or chain claims.

---

# 9. Suggested repository organization

Adapt to the existing repo if it has a sound structure. If empty, use a clear structure such as:

```text
/
  AGENTS.md
  README.md
  DECISIONS.md
  TASKS.md
  RUNBOOK.md
  MANUAL_ACTION_REQUIRED.md
  docs/
    product/
    architecture/
    security/
    frontend/
  src/
    app/
    components/
      ui/
      layout/
      release/
      recovery/
      evidence/
    features/
      projects/
      releases/
      publication/
      verification/
      approval/
      recovery/
    lib/
      chain/
      tapeout/
      manifest/
      validation/
      security/
      db/
  tests/
    unit/
    integration/
    e2e/
    fixtures/
  evidence/
    chain/
    verification/
    frontend/
    accessibility/
    performance/
    user/
  public/
```

Do not force this layout if the repository already has a coherent convention. Avoid premature monorepo/microservice complexity.

---

# 10. Delivery sequence and priority

## Phase 0 — repository and feasibility (first)
- Inspect/create repository.
- Read PRD and protocol references.
- Pin TapeKit source and inspect X Layer deployment.
- Build a tiny test fixture.
- Prove real publish → independent retrieve → SHA-256 verify.
- Record go/no-go evidence.

## Phase 1 — application foundation
- App shell and design tokens.
- Operator and visitor route separation.
- Data model and migrations.
- Auth for operator only.
- Upload/validation pipeline.
- Deterministic manifest.

## Phase 2 — real publication
- X Layer/TapeOut adapter.
- Correct transaction lifecycle.
- Actual site identity and evidence.
- Failure/retry behavior.

## Phase 3 — independent verification
- Separate read path.
- Actual byte retrieval.
- Hash and size checks.
- RPC/identity/implementation error states.
- Evidence capture.

## Phase 4 — approval and recovery
- Explicit approval bound to release identity.
- Separate recovery deployment/origin.
- Isolated viewer.
- Wallet-free visitor flow.
- Partial functionality disclosures.

## Phase 5 — frontend completion
- All required screens/states.
- Responsive and accessible behavior.
- Visual regression/screenshot review.
- Component stories and E2E tests.
- Fix every observed issue.

## Phase 6 — P1 and external testing
- Recovery Drill if P0 is stable.
- Release history and supersession.
- External uncoached recovery testers.
- Signed static mirror comparison.

## Phase 7 — deployment and submission
- Production-like build and deployment.
- Clean-room setup verification.
- Final security/accessibility/performance review.
- Real demo recording.
- Evidence and claims audit.
- Confirm competition requirements and deadline.
- Submit only with human authorization if required.

Do not allow a lower-priority feature to delay a P0 milestone. If time is short, cut P1 and visual embellishments, not real retrieval, verification, isolation, or truthful status.

---

# 11. Frontend quality review checklist

Before declaring the frontend complete, inspect every route and component against this list:

- [ ] The product has a distinctive, coherent visual identity.
- [ ] No generic template or placeholder dashboard remains.
- [ ] All P0 screens exist and map to real product states.
- [ ] All loading, empty, error, mismatch, unavailable, and success states exist.
- [ ] No button is decorative or inert.
- [ ] No fake chart, fake metric, fake activity, or fake customer record.
- [ ] No arbitrary gradients, shadows, radii, or spacing inconsistencies.
- [ ] Typography hierarchy and density are deliberate.
- [ ] Color contrast meets WCAG 2.2 AA.
- [ ] Keyboard focus is visible.
- [ ] Forms have persistent labels and actionable validation.
- [ ] Dialogs and menus are keyboard accessible.
- [ ] Status updates are announced to assistive technology.
- [ ] No horizontal overflow at 360px.
- [ ] Screens reviewed at 360, 390, 768, 1024, 1280, and 1440px.
- [ ] Long transaction/hash/address strings remain usable.
- [ ] Reduced motion is respected.
- [ ] No browser console errors in critical journeys.
- [ ] Playwright E2E tests cover all critical user paths.
- [ ] axe checks run on all main routes.
- [ ] Screenshots are saved for desktop and mobile evidence.
- [ ] Recovery portal is visually and technically distinct from operator dashboard.
- [ ] Visitor never sees an operator login or wallet requirement.

---

# 12. Definition of complete

The agent may report `DONE` only when every applicable item below is satisfied or explicitly marked as an externally blocked manual step with all remaining work complete.

## Product
- [ ] PRD P0 requirements implemented.
- [ ] Scope limitations visible in product.
- [ ] Publication, verification, and approval remain distinct.
- [ ] Release history/supersession semantics correct.

## Protocol
- [ ] Actual X Layer deployment verified from authoritative evidence.
- [ ] Real DeWEB publication succeeded.
- [ ] Actual published bytes independently retrieved.
- [ ] SHA-256 and size verified.
- [ ] Chain and contract/site evidence captured.
- [ ] Failure cases tested.
- [ ] No guessed addresses or fake adapter success.

## Frontend
- [ ] All P0 screens and states implemented.
- [ ] Design system and reusable components in place.
- [ ] Responsive review complete.
- [ ] Accessibility review complete.
- [ ] E2E and visual evidence captured.
- [ ] No dead controls or fake data.

## Security
- [ ] Recovery origin separated.
- [ ] Untrusted content isolated.
- [ ] No wallet injection into recovery content.
- [ ] No secrets in source or public bundles.
- [ ] Hash/identity/RPC failures fail closed.
- [ ] Trust limitations are clear.

## Engineering
- [ ] Clean install succeeds.
- [ ] Format/lint/typecheck/tests/build pass.
- [ ] Migrations and setup instructions work.
- [ ] CI configured if repository supports it.
- [ ] No critical/high severity known defect left unresolved.
- [ ] `RUNBOOK.md`, `DECISIONS.md`, `TASKS.md`, and `AGENTS.md` current.

## Evidence and handoff
- [ ] Real logs/receipts/verification evidence saved.
- [ ] Screenshots and test reports saved.
- [ ] Demo script and recording prepared.
- [ ] Claims audit performed; unsupported claims removed.
- [ ] Clean-room reviewer can run the project using the runbook.
- [ ] Remaining manual steps listed exactly.
- [ ] Final status report includes what works, what does not, evidence paths, deployment URLs, test results, known limitations, and any human action still required.

---

# 13. Final reporting format

When complete, return:

1. **Status:** DONE or WAITING_FOR_HUMAN (never say DONE if a required P0 feature is incomplete).
2. **Implemented:** concise list of real capabilities.
3. **Live integration evidence:** chain ID, contract/site identity, transaction, block, independent retrieval result, hash verification evidence.
4. **Frontend:** routes/screens, viewport coverage, accessibility findings, screenshots.
5. **Quality:** exact commands and pass/fail counts for lint, typecheck, unit, integration, E2E, build.
6. **Deployment:** actual URLs and deployment status.
7. **Known limitations:** explicit list.
8. **Manual actions:** exact remaining human action, if any.
9. **Next action:** if blocked, state what the human must do; otherwise state that the work is complete.

**Do not stop at a status report. The status report is the final output after all work is complete, not a substitute for doing the work.**
