# Screen-reader proxy audit

Generated 2026-12-03T09:41:49.373Z with Playwright Chromium. This is what a screen reader is given (accessibility tree, names, landmarks, headings, Tab order). It is **not** a human session with NVDA, Narrator or VoiceOver.

**Total flags: 0**

## http://operator.localhost:3000/

- **Title announced:** Fallback: a second way in for your website, verified on X Layer
- **Language:** en
- **Landmarks:** header · nav "Product" · main · section "A second way in to your website, verified on X Lay" · section "What Fallback is built on" · section "When a website fails, its backups often fail with " · section "Four steps. Once per release." · header · section "A plain answer, and a copy they can open." · header · section "What “verified” means. Exactly." · header · section "Every byte lives on X Layer, through TapeOut." · header · section "For teams whose users can’t be left at a dead link" · header · region "Use cases" · section "Open source. Paid when we run it for you." · header · section "What Fallback can’t do." · header · section "What you need, and what you do." · header · section "Decide where your users go before you need to." · footer · nav "Product links" · nav "Use Fallback" · nav "Disclosures"
- **Interactive controls:** 32

**Flags (0):** none

**Heading outline**

- h1: A second way in to your website, verified on X Layer.
  - h2: When a website fails, its backups often fail with it.
    - h3: Same account, same failure
    - h3: No second route
    - h3: Incident time is slow time
  - h2: Four steps. Once per release.
    - h3: Publish
    - h3: Verify independently
    - h3: Approve
    - h3: Share the recovery link
  - h2: A plain answer, and a copy they can open.
    - h3: Every file is the one you approved.
  - h2: What “verified” means. Exactly.
    - h3: A match shows
    - h3: A match does not show
  - h2: Every byte lives on X Layer, through TapeOut.
  - h2: For teams whose users can’t be left at a dead link.
    - h3: Web3 front-ends
    - h3: Developers and release engineers
    - h3: Agencies
    - h3: Docs, status and marketing sites
    - h3: Use cases
  - h2: Open source. Paid when we run it for you.
    - h3: Open source
    - h3: Team
    - h3: Agency & enterprise
  - h2: What Fallback can’t do.
    - h3: Static files only
    - h3: Not an audit or a malware scanner
    - h3: Maybe not your latest release
    - h3: Relies on the chain’s node operators
    - h3: Publishing has costs and prerequisites
    - h3: Self-hosted today
  - h2: What you need, and what you do.
    - h3: Have a static build
    - h3: Have a wallet and a circuit
    - h3: Run Fallback and sign in
    - h3: Publish, verify, approve, share
  - h2: Decide where your users go before you need to.
  - h2: Product
  - h2: Use it
  - h2: Disclosures

**Tab order (30 stops)**

1. link: Skip to main content
2. link: Fallback home
3. link: How it works
4. link: Built on TapeOut
5. link: Use cases
6. link: Pricing
7. link: Have a recovery link?
8. link: Operator sign-in
9. link: Get started
10. link: Get started
11. link: See how recovery works
12. link: Read the full explanation
13. tab: Files match
14. link: Sign in to the operator dashboard
15. link: Read the setup guide
16. link: Operator sign-in
17. link: I have a recovery link
18. link: The problem
19. link: Built on TapeOut
20. link: Pricing
21. link: How it works
22. link: Use cases
23. link: What it can’t do
24. link: Get started
25. link: Operator sign-in
26. link: Open a recovery link
27. link: The full explanation
28. link: Limits and disclosures
29. link: Privacy
30. link: limits and disclosures

<details><summary>Accessibility tree (what a screen reader reads)</summary>

```yaml
- link "Skip to main content":
  - /url: "#main"
- banner:
  - link "Fallback home":
    - /url: /
    - text: Fallback
  - navigation "Product":
    - list:
      - listitem:
        - link "How it works":
          - /url: /#how-it-works
      - listitem:
        - link "Built on TapeOut":
          - /url: /#ecosystem
      - listitem:
        - link "Use cases":
          - /url: /#use-cases
      - listitem:
        - link "Pricing":
          - /url: /#pricing
  - link "Have a recovery link?":
    - /url: http://recovery.localhost:3100
  - link "Operator sign-in":
    - /url: /login
  - link "Get started":
    - /url: /#get-started
- main:
  - region "A second way in to your website, verified on X Layer.":
    - paragraph: Release continuity on X Layer
    - heading "A second way in to your website, verified on X Layer." [level=1]
    - paragraph: Fallback puts the release you approved on X Layer through TapeOut DeWEB, reads it back independently, and gives you a recovery link to share in advance. When your site is down or serving the wrong files, your users open the link and their own browser checks every file before showing anything.
    - link "Get started":
      - /url: "#get-started"
    - link "See how recovery works":
      - /url: "#how-it-works"
    - list:
      - listitem: No wallet or account for visitors
      - listitem: Checked by 2+ independent node operators
      - listitem: For static websites
    - 'figure "Illustration: the normal site fails, the visitor opens the recovery link shared in advance, and their browser checks every file against X Layer before showing anything."'
  - region "What Fallback is built on":
    - list:
      - listitem: X Layer · chain 196
      - listitem: TapeOut DeWEB SiteRegistry
      - listitem: TapeOut circuits and containers
      - listitem: TapeKit kernel · pinned 37c617e
      - listitem: SHA-256 manifest on chain
      - listitem: EIP-191 signed approvals
      - listitem: Two independent node operators
      - listitem: Sandboxed recovery viewer
      - listitem: No wallet for visitors
  - region "When a website fails, its backups often fail with it.":
    - paragraph: 01 / The problem
    - heading "When a website fails, its backups often fail with it." [level=2]
    - list:
      - listitem:
        - paragraph: "01"
        - heading "Same account, same failure" [level=3]
        - paragraph: Backups and older builds sit with the same host, cloud account or pipeline as the site. A suspended account, an expired domain or a compromised pipeline takes all of them at once.
      - listitem:
        - paragraph: "02"
        - heading "No second route" [level=3]
        - paragraph: Users reach you through one address. When it is down, or serving files you did not ship, there is nowhere else to send them and no way for them to tell what you actually released.
      - listitem:
        - paragraph: "03"
        - heading "Incident time is slow time" [level=3]
        - paragraph: Teams hunt for the right build and argue whether it is safe to point people at, while users wait. A route prepared in advance removes most of that.
    - paragraph: "Fallback is the second route, prepared before you need it: an independently retrievable copy of the release you approved, that does not share the first route’s weak points."
  - region "Four steps. Once per release.":
    - paragraph: 02 / How it works
    - heading "Four steps. Once per release." [level=2]
    - paragraph: Publishing, checking and approving are separate on purpose. A published file is not a verified file, and a verified file is not an approved release.
    - list:
      - listitem:
        - paragraph: Step 01
        - heading "Publish" [level=3]
        - paragraph: Upload your static build. Fallback checks every path and file, writes a deterministic SHA-256 manifest, then your own wallet publishes the files to your TapeOut container on X Layer. Fallback never holds your keys.
      - listitem:
        - paragraph: Step 02
        - heading "Verify independently" [level=3]
        - paragraph: A separate reader fetches the files back from the chain through at least two independent node operators, pinned to one block, and recomputes every hash. It never reuses your upload.
      - listitem:
        - paragraph: Step 03
        - heading "Approve" [level=3]
        - paragraph: Only after a fresh, exact match can you approve. Your wallet signs the exact release, container and manifest. The signature can’t be replayed for another release.
      - listitem:
        - paragraph: Step 04
        - heading "Share the recovery link" [level=3]
        - paragraph: You get a link to publish before anything goes wrong. It carries the release identity and your signature, and keeps working without your website, the Fallback dashboard, a wallet or an account.
    - figure "The operator dashboard today. A real screenshot from the local test environment, so it shows the test-chain banner on purpose.":
      - 'img "The operator dashboard: a release with every step done, an independent verification result “Files match the recorded manifest” with each file marked as matching, and the recovery link to share."'
      - text: The operator dashboard today. A real screenshot from the local test environment, so it shows the test-chain banner on purpose.
    - paragraph:
      - link "Read the full explanation":
        - /url: /how-it-works
  - region "A plain answer, and a copy they can open.":
    - paragraph: 03 / What your users see
    - heading "A plain answer, and a copy they can open." [level=2]
    - paragraph: No sign-up, no wallet prompt, nothing to install. The page says exactly what it checked and what it found, in one of three outcomes.
    - tablist "Recovery page outcomes":
      - tab "Files match" [selected]
      - tab "Can’t confirm"
      - tab "Bad link"
    - tabpanel "Files match":
      - paragraph: Files match
      - heading "Every file is the one you approved." [level=3]
      - paragraph: The page shows who signed the approval, when it checked, and a button to open the static copy. Nothing opens unless the match is complete and exact.
    - figure "Real screenshots of the recovery page, taken in the local test environment.":
      - img "Recovery page on a phone showing “Files match the recorded manifest”, the signing address, and an “Open recovery version” button."
      - text: Real screenshots of the recovery page, taken in the local test environment.
  - region "What “verified” means. Exactly.":
    - paragraph: 04 / Verification
    - heading "What “verified” means. Exactly." [level=2]
    - paragraph: Fallback only says “match” when every file matches. It never reports success when it could not finish checking.
    - term: Two operators, one answer
    - definition: At least two independent node operators must return exactly the same bytes. If they disagree or one is unreachable, the result is “cannot independently confirm”, never a vote.
    - term: Pinned to one block
    - definition: Every read happens at the same block, so an update in the middle of a check cannot mix old and new files.
    - term: Every file re-hashed
    - definition: The SHA-256 and size of the bytes actually retrieved are compared with the approved manifest. Extra and missing files are reported.
    - term: Manifest on chain
    - definition: A recovery link plus the chain is enough to verify. It does not need Fallback’s servers.
    - term: Contracts pinned
    - definition: If the TapeOut storage contract is upgraded to code Fallback has not reviewed, reading stops instead of trusting it.
    - heading "A match shows" [level=3]
    - list:
      - listitem: The files read from the chain are byte-for-byte the release you approved.
      - listitem: The wallet that signed the approval, for that exact release and location.
    - heading "A match does not show" [level=3]
    - list:
      - listitem: That the code is free of bugs, vulnerabilities or malicious logic.
      - listitem: That your team or wallet was not compromised when you approved.
      - listitem: That this is your newest release, or that any backend is working.
  - region "Every byte lives on X Layer, through TapeOut.":
    - paragraph: 05 / Built on TapeOut
    - heading "Every byte lives on X Layer, through TapeOut." [level=2]
    - paragraph: Fallback is a TapeOut DeWEB application. Your release is published into a TapeOut container you own and read back with the TapeKit kernel, so the recovery portal can verify it without your original site or the Fallback dashboard.
    - list:
      - listitem:
        - paragraph: "01"
        - paragraph: Your build
        - paragraph: Static files + SHA-256 manifest
      - listitem:
        - paragraph: "02"
        - paragraph: TapeOut circuit
        - paragraph: Your container, e.g. 27.2.2.tape
      - listitem:
        - paragraph: "03"
        - paragraph: DeWEB SiteRegistry
        - paragraph: Files and manifest on X Layer
      - listitem:
        - paragraph: "04"
        - paragraph: TapeKit kernel
        - paragraph: Read back via 2+ node operators
      - listitem:
        - paragraph: "05"
        - paragraph: Visitor’s browser
        - paragraph: Re-checks, then opens the copy
    - term: TapeOut DeWEB SiteRegistry
    - definition: Each file, its chunks and the release manifest are written to your container. Registry 0xd6ef…adb6 on X Layer (chain 196).
    - term: TapeOut circuits and containers
    - definition: You publish into a circuit your wallet owns, such as 27.2.2.tape. Opening the container and activating its name (DomainBinding) are part of setup; fees are read live and shown before you sign.
    - term: TapeKit kernel
    - definition: Vendored unmodified and hash-pinned at commit 37c617e. Fallback uses it to read releases back through independent node operators.
    - term: X Layer
    - definition: Reads are pinned to a block and the registry implementation is pinned (ERC-1967), so an unreviewed upgrade stops verification instead of passing it.
  - region "For teams whose users can’t be left at a dead link.":
    - paragraph: 06 / Who it’s for
    - heading "For teams whose users can’t be left at a dead link." [level=2]
    - list:
      - listitem:
        - heading "Web3 front-ends" [level=3]
        - paragraph: DeFi interfaces, wallets, DAO and governance tools, where users need a known-good interface when the hosted one is down or disputed.
      - listitem:
        - heading "Developers and release engineers" [level=3]
        - paragraph: Pin every approved build by hash, somewhere your hosting provider does not control.
      - listitem:
        - heading "Agencies" [level=3]
        - paragraph: Hand each client a recovery link and an evidence report of what was approved, and when.
      - listitem:
        - heading "Docs, status and marketing sites" [level=3]
        - paragraph: Any static site that has to stay reachable, Web2 included. No visitor ever needs a wallet.
    - region "Use cases":
      - heading "Use cases" [level=3]
      - list:
        - listitem:
          - paragraph: 01 Hosting account suspended or locked
          - paragraph: The recovery link does not depend on that account.
        - listitem:
          - paragraph: 02 A bad or tampered deploy goes live
          - paragraph: Users can open the release you approved and see, file by file, that it matches.
        - listitem:
          - paragraph: 03 Domain or DNS trouble
          - paragraph: The recovery page lives at its own address, separate from your site.
        - listitem:
          - paragraph: 04 Planned migration
          - paragraph: Share the link in advance so users have a working version while you move.
  - region "Open source. Paid when we run it for you.":
    - paragraph: 07 / Business model
    - heading "Open source. Paid when we run it for you." [level=2]
    - paragraph: "The chain’s security properties are not something we can charge for. The work around them is: publishing and checking every release, rehearsing failover, and noticing when the live site stops matching."
    - paragraph: Available now
    - heading "Open source" [level=3]
    - paragraph: Free, MIT licensed
    - paragraph: You pay X Layer network fees only, read live from the chain before you sign.
    - list:
      - listitem: Self-host the dashboard and recovery page
      - listitem: Publish, verify, approve, share
      - listitem: Release history and evidence export
      - listitem: Controlled recovery drill
    - paragraph: Planned
    - heading "Team" [level=3]
    - paragraph: Per protected site, monthly
    - paragraph: For teams that ship often and want it automatic.
    - list:
      - listitem: Publish and verify from CI on every release
      - listitem: Scheduled recovery drills
      - listitem: Alerts when the live site stops matching
      - listitem: Hosted recovery page on your domain
    - paragraph: Planned
    - heading "Agency & enterprise" [level=3]
    - paragraph: Annual
    - paragraph: For many sites, many clients, or many approvers.
    - list:
      - listitem: Several approvers per release
      - listitem: Client hand-over reports
      - listitem: Compliance-friendly evidence export
      - listitem: Support
    - paragraph: "Prices for the planned tiers will be set after pilot interviews; none are invented here. Teams keep paying because the work recurs: every release has to be published, verified and approved again, and a failover plan is only worth something if it is rehearsed."
  - region "What Fallback can’t do.":
    - paragraph: 08 / Limits
    - heading "What Fallback can’t do." [level=2]
    - paragraph: The honest list, before you rely on it.
    - list:
      - listitem:
        - heading "Static files only" [level=3]
        - paragraph: HTML, CSS, JavaScript, images and fonts. No databases, APIs, logins, payments or backends. The recovery copy tells visitors what will not work.
      - listitem:
        - heading "Not an audit or a malware scanner" [level=3]
        - paragraph: It proves the files are the ones you approved, not that they are harmless. Review what you approve.
      - listitem:
        - heading "Maybe not your latest release" [level=3]
        - paragraph: A recovery link points at the release that was current when you shared it. Visitors are told it may be older.
      - listitem:
        - heading "Relies on the chain’s node operators" [level=3]
        - paragraph: Two by default. If they are unreachable, visitors see “cannot independently confirm”, not a guess.
      - listitem:
        - heading "Publishing has costs and prerequisites" [level=3]
        - paragraph: A wallet, a TapeOut circuit on X Layer, and some OKB for fees, which the app reads live from the chain before you sign.
      - listitem:
        - heading "Self-hosted today" [level=3]
        - paragraph: You run the dashboard and the recovery page on your own domains. There is no hosted service yet.
    - paragraph: Where this stands today
    - paragraph: Fallback is pre-release. The deployed recovery portal reads X Layer mainnet live. Publishing has been tested end to end on a local copy of X Layer with the real TapeOut contracts; the first release published to mainnet is still pending. It has not been independently audited, and has no customers or case studies to point to.
  - region "What you need, and what you do.":
    - paragraph: 09 / Get started
    - heading "What you need, and what you do." [level=2]
    - paragraph: Nothing is published and no funds are spent until you confirm each transaction in your own wallet.
    - list:
      - listitem:
        - text: "1"
        - heading "Have a static build" [level=3]
        - paragraph: A .zip or a folder such as dist/, with an index.html.
      - listitem:
        - text: "2"
        - heading "Have a wallet and a circuit" [level=3]
        - paragraph: A wallet that signs on X Layer and a TapeOut circuit it owns. The app shows live fees for anything still to set up.
      - listitem:
        - text: "3"
        - heading "Run Fallback and sign in" [level=3]
        - paragraph: Run the dashboard and the recovery page on separate addresses, with your wallet configured as the operator.
      - listitem:
        - text: "4"
        - heading "Publish, verify, approve, share" [level=3]
        - paragraph: Follow the steps in the dashboard, then put the recovery link somewhere permanent.
    - link "Sign in to the operator dashboard":
      - /url: /login
    - link "Read the setup guide":
      - /url: /how-it-works#get-started
  - region "Decide where your users go before you need to.":
    - heading "Decide where your users go before you need to." [level=2]
    - paragraph: Prepare the recovery link now. Hope you never have to use it.
    - link "Operator sign-in":
      - /url: /login
    - link "I have a recovery link":
      - /url: http://recovery.localhost:3100
- contentinfo:
  - text: Fallback
  - paragraph: A verified copy of your static website that still opens when your site doesn’t.
  - navigation "Product links":
    - heading "Product" [level=2]
    - list:
      - listitem:
        - link "The problem":
          - /url: /#problem
      - listitem:
        - link "Built on TapeOut":
          - /url: /#ecosystem
      - listitem:
        - link "Pricing":
          - /url: /#pricing
      - listitem:
        - link "How it works":
          - /url: /#how-it-works
      - listitem:
        - link "Use cases":
          - /url: /#use-cases
      - listitem:
        - link "What it can’t do":
          - /url: /#limits
  - navigation "Use Fallback":
    - heading "Use it" [level=2]
    - list:
      - listitem:
        - link "Get started":
          - /url: /#get-started
      - listitem:
        - link "Operator sign-in":
          - /url: /login
      - listitem:
        - link "Open a recovery link":
          - /url: http://recovery.localhost:3100
      - listitem:
        - link "The full explanation":
          - /url: /how-it-works
  - navigation "Disclosures":
    - heading "Disclosures" [level=2]
    - list:
      - listitem:
        - link "Limits and disclosures":
          - /url: /disclosures
      - listitem:
        - link "Privacy":
          - /url: /privacy
  - paragraph:
    - text: Fallback is pre-release software. It is not a security audit, does not guarantee recovery, and a matching result does not mean code is free of bugs or malicious logic. No terms of service have been published; see
    - link "limits and disclosures":
      - /url: /disclosures
    - text: .
  - paragraph: This instance is connected to a local test chain, not X Layer mainnet.
- alert
```

</details>

## http://operator.localhost:3000/how-it-works

- **Title announced:** How Fallback works · Fallback
- **Language:** en
- **Landmarks:** header · nav "Product" · main · nav "On this page" · section "The path of a release" · section "What a visitor sees" · section "What you are trusting" · section "What a match means" · section "What it can’t restore" · section "Costs and requirements" · section "Get started" · section "Where this stands today" · footer · nav "Product links" · nav "Use Fallback" · nav "Disclosures"
- **Interactive controls:** 33

**Flags (0):** none

**Heading outline**

- h1: How Fallback works
  - h2: On this page
  - h2: The path of a release
  - h2: What a visitor sees
  - h2: What you are trusting
  - h2: What a match means
  - h2: What it can’t restore
  - h2: Costs and requirements
  - h2: Get started
  - h2: Where this stands today
  - h2: Product
  - h2: Use it
  - h2: Disclosures

**Tab order (33 stops)**

1. link: Skip to main content
2. link: Fallback home
3. link: How it works
4. link: Built on TapeOut
5. link: Use cases
6. link: Pricing
7. link: Have a recovery link?
8. link: Operator sign-in
9. link: Get started
10. link: The path of a release
11. link: What a visitor sees
12. link: What you are trusting
13. link: What a match means
14. link: What it can’t restore
15. link: Costs and requirements
16. link: Get started
17. link: Where this stands today
18. link: Operator sign-in
19. link: Have a recovery link?
20. link: limits and disclosures
21. link: The problem
22. link: Built on TapeOut
23. link: Pricing
24. link: How it works
25. link: Use cases
26. link: What it can’t do
27. link: Get started
28. link: Operator sign-in
29. link: Open a recovery link
30. link: The full explanation
31. link: Limits and disclosures
32. link: Privacy
33. link: limits and disclosures

<details><summary>Accessibility tree (what a screen reader reads)</summary>

```yaml
- link "Skip to main content":
  - /url: "#main"
- banner:
  - link "Fallback home":
    - /url: /
    - text: Fallback
  - navigation "Product":
    - list:
      - listitem:
        - link "How it works":
          - /url: /#how-it-works
      - listitem:
        - link "Built on TapeOut":
          - /url: /#ecosystem
      - listitem:
        - link "Use cases":
          - /url: /#use-cases
      - listitem:
        - link "Pricing":
          - /url: /#pricing
  - link "Have a recovery link?":
    - /url: http://recovery.localhost:3100
  - link "Operator sign-in":
    - /url: /login
  - link "Get started":
    - /url: /#get-started
- main:
  - paragraph: Fallback
  - heading "How Fallback works" [level=1]
  - paragraph: Fallback keeps a separately retrievable copy of the static website release you approved, and lets anyone check that copy against your record without trusting your website, our dashboard, or us.
  - navigation "On this page":
    - heading "On this page" [level=2]
    - list:
      - listitem:
        - link "The path of a release":
          - /url: "#path"
      - listitem:
        - link "What a visitor sees":
          - /url: "#visitor"
      - listitem:
        - link "What you are trusting":
          - /url: "#trust"
      - listitem:
        - link "What a match means":
          - /url: "#proves"
      - listitem:
        - link "What it can’t restore":
          - /url: "#cannot"
      - listitem:
        - link "Costs and requirements":
          - /url: "#costs"
      - listitem:
        - link "Get started":
          - /url: "#get-started"
      - listitem:
        - link "Where this stands today":
          - /url: "#status"
  - region "The path of a release":
    - heading "The path of a release" [level=2]
    - list:
      - listitem:
        - strong: Select and validate.
        - text: You give Fallback a static build (a .zip or a folder). It rejects unsafe paths (such as
        - code: ../
        - text: ), symbolic links, encrypted or oversized entries, server-side scripts, key files and anything that looks like a secret, and it builds a list of every file with its SHA-256 hash. That list, the
        - emphasis: manifest
        - text: ", is canonical: the same build always produces the same digest."
      - listitem:
        - strong: Publish.
        - text: "Your own wallet writes the files, and then the manifest, to your container on the X Layer blockchain through TapeOut. Every transaction is shown to you and confirmed in your wallet. Fallback never holds a private key. A submitted transaction is not treated as published: the release only moves on once the chain has confirmed it."
      - listitem:
        - strong: Verify independently.
        - text: A separate process, which never sees your upload, reads everything back from the blockchain through at least two independent node operators at one pinned block, recomputes every hash, and compares the result with the manifest. Any difference, missing file or extra file is a failure.
      - listitem:
        - strong: Approve.
        - text: Only after a successful verification can you approve. You sign a message in your wallet that binds your approval to the exact manifest, chain, contract and container. Approving a new release marks the previous one as superseded; history is kept.
      - listitem:
        - strong: Share.
        - text: "Fallback gives you a recovery link. Publish it somewhere that does not depend on your website: your documentation, a status page, a pinned announcement. Distribute it"
        - emphasis: before
        - text: an incident.
  - region "What a visitor sees":
    - heading "What a visitor sees" [level=2]
    - paragraph: "The visitor opens the link. No account, no wallet, nothing to install. Their own browser reads your approved release from the blockchain and compares it with the record in the link, then shows one plain result:"
    - list:
      - listitem:
        - strong: Files match the recorded manifest.
        - text: A button opens the static copy in a sandbox.
      - listitem:
        - strong: File mismatch.
        - text: At least one file differs from, or is not part of, the approved release. The copy is not opened.
      - listitem:
        - strong: Cannot independently confirm.
        - text: "The check could not finish: the nodes disagreed, were unreachable, or files were missing. Nothing is shown as verified."
    - paragraph: Every result shows when it was checked, and every successful result lists what a match does and does not mean. A notice explains that anything needing your original servers will not work in the copy.
  - region "What you are trusting":
    - heading "What you are trusting" [level=2]
    - list:
      - listitem:
        - strong: The X Layer blockchain
        - text: and that at least two independent node operators are honest. Only two operators are configured by default; if either is unreachable, visitors see “cannot confirm” rather than a guess.
      - listitem:
        - strong: The TapeOut contracts.
        - text: They are upgradeable. Fallback pins the implementations it reviewed and refuses to read if they change.
      - listitem:
        - strong: Your own wallet and team.
        - text: A matching result cannot tell whether you approved something you should not have.
      - listitem:
        - strong: The recovery link.
        - text: It is the trust anchor. Anyone can create a link that names a different approver, so users must get yours from a channel they already trust. The page shows the approver’s address so it can be compared.
      - listitem:
        - strong: Publishing is not forever.
        - text: The container’s owner can change or remove files later. Fallback reports that as a mismatch.
  - region "What a match means":
    - heading "What a match means" [level=2]
    - paragraph:
      - strong: It shows
      - text: that the files read from the blockchain have exactly the hashes and sizes in the manifest you approved, and that your configured wallet signed that approval for that location.
    - paragraph:
      - strong: It does not show
      - text: that the code is free of bugs, vulnerabilities or malicious logic; that your team or wallet was not compromised when you approved; that this is your newest release; or that any backend, API or account system works. Fallback is not an audit and is not a malware scanner.
  - region "What it can’t restore":
    - heading "What it can’t restore" [level=2]
    - paragraph: "A recovery copy is a static set of files: HTML, CSS, JavaScript, images and fonts. It is not a restored application. Databases, private APIs, authentication, payments, wallet state and other backend services are out of scope, and visitors are told so every time. The viewer runs your site in a sandbox that blocks network access and adds no wallet. Browser extensions that visitors installed themselves may still add their own code to frames; Fallback cannot control that."
  - region "Costs and requirements":
    - heading "Costs and requirements" [level=2]
    - paragraph: You need a wallet that can sign on X Layer, a TapeOut circuit that wallet owns (opened and activated), and a small amount of OKB for fees. The dashboard reads the fees from the chain at the moment you are about to sign, because they can be changed by the contract’s owner. We do not quote prices here for that reason. Gas figures shown before publishing are labelled estimates.
  - region "Get started":
    - heading "Get started" [level=2]
    - paragraph: "Fallback is self-hosted today: you run two small web apps, the dashboard and the recovery page, on two different addresses, so that an incident on one cannot take the other with it."
    - list:
      - listitem: Install Node.js 22.13 or newer and get the project files.
      - listitem:
        - text: Run
        - code: npm install
        - text: .
      - listitem:
        - text: Set
        - code: FALLBACK_OPERATOR_ADDRESS
        - text: to your wallet’s address, and set the dashboard and recovery origins to your two addresses (they must differ). Details are in
        - code: RUNBOOK.md
        - text: .
      - listitem:
        - text: Run
        - code: npm run build
        - text: and
        - code: npm run start
        - text: .
      - listitem: "Open the dashboard, sign in with your wallet, and follow the steps: new release, publish, verify, approve, share."
    - link "Operator sign-in":
      - /url: /login
    - link "Have a recovery link?":
      - /url: http://recovery.localhost:3100
  - region "Where this stands today":
    - heading "Where this stands today" [level=2]
    - paragraph:
      - text: Fallback is pre-release software. The deployed recovery portal reads X Layer mainnet live. Publishing has been tested end to end on a local copy of X Layer with the real TapeOut contracts, including the failure cases above; the first release published to mainnet is still pending. It has not been independently audited, and has no customers or case studies. See
      - link "limits and disclosures":
        - /url: /disclosures
      - text: .
- contentinfo:
  - text: Fallback
  - paragraph: A verified copy of your static website that still opens when your site doesn’t.
  - navigation "Product links":
    - heading "Product" [level=2]
    - list:
      - listitem:
        - link "The problem":
          - /url: /#problem
      - listitem:
        - link "Built on TapeOut":
          - /url: /#ecosystem
      - listitem:
        - link "Pricing":
          - /url: /#pricing
      - listitem:
        - link "How it works":
          - /url: /#how-it-works
      - listitem:
        - link "Use cases":
          - /url: /#use-cases
      - listitem:
        - link "What it can’t do":
          - /url: /#limits
  - navigation "Use Fallback":
    - heading "Use it" [level=2]
    - list:
      - listitem:
        - link "Get started":
          - /url: /#get-started
      - listitem:
        - link "Operator sign-in":
          - /url: /login
      - listitem:
        - link "Open a recovery link":
          - /url: http://recovery.localhost:3100
      - listitem:
        - link "The full explanation":
          - /url: /how-it-works
  - navigation "Disclosures":
    - heading "Disclosures" [level=2]
    - list:
      - listitem:
        - link "Limits and disclosures":
          - /url: /disclosures
      - listitem:
        - link "Privacy":
          - /url: /privacy
  - paragraph:
    - text: Fallback is pre-release software. It is not a security audit, does not guarantee recovery, and a matching result does not mean code is free of bugs or malicious logic. No terms of service have been published; see
    - link "limits and disclosures":
      - /url: /disclosures
    - text: .
  - paragraph: This instance is connected to a local test chain, not X Layer mainnet.
- alert
```

</details>

## http://operator.localhost:3000/disclosures

- **Title announced:** Limits and disclosures · Fallback
- **Language:** en
- **Landmarks:** header · nav "Product" · main · section "Status" · section "What Fallback does not promise" · section "Things you depend on that Fallback does not contro" · section "Public data" · section "Test environments" · section "More" · footer · nav "Product links" · nav "Use Fallback" · nav "Disclosures"
- **Interactive controls:** 24

**Flags (0):** none

**Heading outline**

- h1: Limits and disclosures
  - h2: Status
  - h2: What Fallback does not promise
  - h2: Things you depend on that Fallback does not control
  - h2: Public data
  - h2: Test environments
  - h2: More
  - h2: Product
  - h2: Use it
  - h2: Disclosures

**Tab order (24 stops)**

1. link: Skip to main content
2. link: Fallback home
3. link: How it works
4. link: Built on TapeOut
5. link: Use cases
6. link: Pricing
7. link: Have a recovery link?
8. link: Operator sign-in
9. link: Get started
10. link: How Fallback works
11. link: Privacy
12. link: The problem
13. link: Built on TapeOut
14. link: Pricing
15. link: How it works
16. link: Use cases
17. link: What it can’t do
18. link: Get started
19. link: Operator sign-in
20. link: Open a recovery link
21. link: The full explanation
22. link: Limits and disclosures
23. link: Privacy
24. link: limits and disclosures

<details><summary>Accessibility tree (what a screen reader reads)</summary>

```yaml
- link "Skip to main content":
  - /url: "#main"
- banner:
  - link "Fallback home":
    - /url: /
    - text: Fallback
  - navigation "Product":
    - list:
      - listitem:
        - link "How it works":
          - /url: /#how-it-works
      - listitem:
        - link "Built on TapeOut":
          - /url: /#ecosystem
      - listitem:
        - link "Use cases":
          - /url: /#use-cases
      - listitem:
        - link "Pricing":
          - /url: /#pricing
  - link "Have a recovery link?":
    - /url: http://recovery.localhost:3100
  - link "Operator sign-in":
    - /url: /login
  - link "Get started":
    - /url: /#get-started
- main:
  - paragraph: Fallback
  - heading "Limits and disclosures" [level=1]
  - paragraph: Plain statements about what Fallback does not promise. This is not legal advice, and no terms of service have been published for this pre-release software.
  - region "Status":
    - heading "Status" [level=2]
    - list:
      - listitem: Pre-release software. The deployed recovery portal reads X Layer mainnet live; publishing is tested end to end on a local copy of X Layer; the first release published to mainnet is pending.
      - listitem: Not independently audited or penetration-tested.
      - listitem: No customers, adoption figures, uptime figures or testimonials exist, and none are claimed.
      - listitem: Accessibility was checked with automated tools only; no screen-reader, Firefox, Safari or physical-device testing has been done.
  - region "What Fallback does not promise":
    - heading "What Fallback does not promise" [level=2]
    - list:
      - listitem: It does not guarantee recovery. A recovery copy can be unavailable if the blockchain nodes are unreachable, the contracts change, or the host serving the recovery portal is down. Host the portal separately from your main site (ideally on a different domain and provider).
      - listitem: It does not guarantee that approved code is safe. A matching result means the bytes equal the approved release, nothing more.
      - listitem: It does not restore backends, databases, accounts or APIs.
      - listitem: It does not make a website immutable. The container’s owner can change or remove files; Fallback reports that as a mismatch.
      - listitem: It is not a replacement for ordinary backups, security reviews or incident response.
  - region "Things you depend on that Fallback does not control":
    - heading "Things you depend on that Fallback does not control" [level=2]
    - list:
      - listitem: The X Layer blockchain and its public node operators.
      - listitem: The TapeOut contracts, which are upgradeable by their owner. Fallback pins the implementations it reviewed and refuses to read if they change.
      - listitem: Network fees, which are set by contract owners and the network and can change.
      - listitem: Your wallet software and the security of your signing keys.
  - region "Public data":
    - heading "Public data" [level=2]
    - paragraph: Files you publish go onto a public blockchain. Anyone can read them, and they cannot be reliably deleted. Do not publish anything private. Fallback’s secret check catches common mistakes only and does not guarantee a build contains no secrets.
  - region "Test environments":
    - heading "Test environments" [level=2]
    - paragraph: When a page says “Fork test environment · not X Layer mainnet”, everything shown there happened on a local copy of the chain for testing. Nothing on that page is a mainnet transaction.
  - region "More":
    - heading "More" [level=2]
    - paragraph:
      - link "How Fallback works":
        - /url: /how-it-works
      - text: ·
      - link "Privacy":
        - /url: /privacy
- contentinfo:
  - text: Fallback
  - paragraph: A verified copy of your static website that still opens when your site doesn’t.
  - navigation "Product links":
    - heading "Product" [level=2]
    - list:
      - listitem:
        - link "The problem":
          - /url: /#problem
      - listitem:
        - link "Built on TapeOut":
          - /url: /#ecosystem
      - listitem:
        - link "Pricing":
          - /url: /#pricing
      - listitem:
        - link "How it works":
          - /url: /#how-it-works
      - listitem:
        - link "Use cases":
          - /url: /#use-cases
      - listitem:
        - link "What it can’t do":
          - /url: /#limits
  - navigation "Use Fallback":
    - heading "Use it" [level=2]
    - list:
      - listitem:
        - link "Get started":
          - /url: /#get-started
      - listitem:
        - link "Operator sign-in":
          - /url: /login
      - listitem:
        - link "Open a recovery link":
          - /url: http://recovery.localhost:3100
      - listitem:
        - link "The full explanation":
          - /url: /how-it-works
  - navigation "Disclosures":
    - heading "Disclosures" [level=2]
    - list:
      - listitem:
        - link "Limits and disclosures":
          - /url: /disclosures
      - listitem:
        - link "Privacy":
          - /url: /privacy
  - paragraph:
    - text: Fallback is pre-release software. It is not a security audit, does not guarantee recovery, and a matching result does not mean code is free of bugs or malicious logic. No terms of service have been published; see
    - link "limits and disclosures":
      - /url: /disclosures
    - text: .
  - paragraph: This instance is connected to a local test chain, not X Layer mainnet.
- alert
```

</details>

## http://operator.localhost:3000/privacy

- **Title announced:** Privacy · Fallback
- **Language:** en
- **Landmarks:** header · nav "Product" · main · section "Visitors using a recovery link" · section "Operators using the dashboard" · section "Public pages like this one" · section "More" · footer · nav "Product links" · nav "Use Fallback" · nav "Disclosures"
- **Interactive controls:** 24

**Flags (0):** none

**Heading outline**

- h1: Privacy
  - h2: Visitors using a recovery link
  - h2: Operators using the dashboard
  - h2: Public pages like this one
  - h2: More
  - h2: Product
  - h2: Use it
  - h2: Disclosures

**Tab order (24 stops)**

1. link: Skip to main content
2. link: Fallback home
3. link: How it works
4. link: Built on TapeOut
5. link: Use cases
6. link: Pricing
7. link: Have a recovery link?
8. link: Operator sign-in
9. link: Get started
10. link: Limits and disclosures
11. link: How Fallback works
12. link: The problem
13. link: Built on TapeOut
14. link: Pricing
15. link: How it works
16. link: Use cases
17. link: What it can’t do
18. link: Get started
19. link: Operator sign-in
20. link: Open a recovery link
21. link: The full explanation
22. link: Limits and disclosures
23. link: Privacy
24. link: limits and disclosures

<details><summary>Accessibility tree (what a screen reader reads)</summary>

```yaml
- link "Skip to main content":
  - /url: "#main"
- banner:
  - link "Fallback home":
    - /url: /
    - text: Fallback
  - navigation "Product":
    - list:
      - listitem:
        - link "How it works":
          - /url: /#how-it-works
      - listitem:
        - link "Built on TapeOut":
          - /url: /#ecosystem
      - listitem:
        - link "Use cases":
          - /url: /#use-cases
      - listitem:
        - link "Pricing":
          - /url: /#pricing
  - link "Have a recovery link?":
    - /url: http://recovery.localhost:3100
  - link "Operator sign-in":
    - /url: /login
  - link "Get started":
    - /url: /#get-started
- main:
  - paragraph: Fallback
  - heading "Privacy" [level=1]
  - paragraph: What the software stores and what it does not collect. Fallback is self-hosted, so whoever runs an instance controls its data. This describes what the software itself does.
  - region "Visitors using a recovery link":
    - heading "Visitors using a recovery link" [level=2]
    - list:
      - listitem: No account, no sign-in and no cookies. The recovery page sets and reads no cookies.
      - listitem:
        - text: The details of the link stay in the part of the address after the
        - code: "#"
        - text: ", which browsers never send to any server, including the recovery page’s own host."
      - listitem: No analytics, advertising or tracking scripts are included.
      - listitem:
        - strong: Your browser talks to blockchain node operators directly
        - text: to read the release. Those operators can see your IP address and which on-chain data you requested. This is how public blockchain reads work; Fallback cannot hide it.
  - region "Operators using the dashboard":
    - heading "Operators using the dashboard" [level=2]
    - list:
      - listitem: The configured wallet address, and a session cookie (httpOnly, same-site strict, eight hours) after you sign in by signing a message. No password is stored.
      - listitem: The static builds you upload, release records, verification evidence, approvals and an event history, stored in a database file on the machine running the dashboard.
      - listitem: Private keys and seed phrases are never requested, sent or stored.
  - region "Public pages like this one":
    - heading "Public pages like this one" [level=2]
    - paragraph: No sign-in is needed and no wallet is contacted. These pages set no cookies of their own.
  - region "More":
    - heading "More" [level=2]
    - paragraph:
      - link "Limits and disclosures":
        - /url: /disclosures
      - text: ·
      - link "How Fallback works":
        - /url: /how-it-works
- contentinfo:
  - text: Fallback
  - paragraph: A verified copy of your static website that still opens when your site doesn’t.
  - navigation "Product links":
    - heading "Product" [level=2]
    - list:
      - listitem:
        - link "The problem":
          - /url: /#problem
      - listitem:
        - link "Built on TapeOut":
          - /url: /#ecosystem
      - listitem:
        - link "Pricing":
          - /url: /#pricing
      - listitem:
        - link "How it works":
          - /url: /#how-it-works
      - listitem:
        - link "Use cases":
          - /url: /#use-cases
      - listitem:
        - link "What it can’t do":
          - /url: /#limits
  - navigation "Use Fallback":
    - heading "Use it" [level=2]
    - list:
      - listitem:
        - link "Get started":
          - /url: /#get-started
      - listitem:
        - link "Operator sign-in":
          - /url: /login
      - listitem:
        - link "Open a recovery link":
          - /url: http://recovery.localhost:3100
      - listitem:
        - link "The full explanation":
          - /url: /how-it-works
  - navigation "Disclosures":
    - heading "Disclosures" [level=2]
    - list:
      - listitem:
        - link "Limits and disclosures":
          - /url: /disclosures
      - listitem:
        - link "Privacy":
          - /url: /privacy
  - paragraph:
    - text: Fallback is pre-release software. It is not a security audit, does not guarantee recovery, and a matching result does not mean code is free of bugs or malicious logic. No terms of service have been published; see
    - link "limits and disclosures":
      - /url: /disclosures
    - text: .
  - paragraph: This instance is connected to a local test chain, not X Layer mainnet.
- alert
```

</details>

## http://operator.localhost:3000/login

- **Title announced:** Operator sign-in · Fallback
- **Language:** en
- **Landmarks:** header · main
- **Interactive controls:** 7

**Flags (0):** none

**Heading outline**

- h1: Operator sign-in
  - h2: Here to open a recovery link?
  - h2: Sign in with your wallet

**Tab order (7 stops)**

1. link: Skip to main content
2. link: Fallback home
3. link: Back to the product page
4. link: recovery page
5. link: how it works
6. link: product page
7. button: Connect wallet and sign in

<details><summary>Accessibility tree (what a screen reader reads)</summary>

```yaml
- link "Skip to main content":
  - /url: "#main"
- note:
  - paragraph: Fork test environment · not X Layer mainnet. Transactions and results here are not on X Layer mainnet.
- banner:
  - link "Fallback home":
    - /url: /
    - text: Fallback
  - link "Back to the product page":
    - /url: /
- main:
  - paragraph: For the team that publishes
  - heading "Operator sign-in" [level=1]
  - paragraph: Sign in with your operator wallet to publish a release, check it independently, approve it, and get the recovery link to share.
  - list:
    - listitem: Signing in is a signature, not a transaction. It sends no funds and approves nothing.
    - listitem: Your keys stay in your wallet. Fallback never asks for or stores them.
    - listitem: Only the wallet configured as the operator for this instance can sign in.
  - heading "Here to open a recovery link?" [level=2]
  - paragraph:
    - text: Visitors don’t sign in anywhere. Open the link your website’s team gave you on the
    - link "recovery page":
      - /url: http://recovery.localhost:3100
    - text: ", with no account or wallet."
  - paragraph:
    - text: New to Fallback? Read
    - link "how it works":
      - /url: /how-it-works
    - text: or go back to the
    - link "product page":
      - /url: /
    - text: .
  - heading "Sign in with your wallet" [level=2]
  - button "Connect wallet and sign in"
  - status
  - paragraph: Signing in proves you control the operator wallet. It sends no transaction, spends no funds, and does not approve any release.
- alert
```

</details>

## http://recovery.localhost:3100/

- **Title announced:** Open a recovery link
- **Language:** en
- **Landmarks:** header · main · section "Open a recovery link" · section "What happens when you check a link" · section "What you will see" · section "Where to get a link you can rely on" · footer
- **Interactive controls:** 8

**Flags (0):** none

**Heading outline**

- h1: Open a recovery link
  - h2: What happens when you check a link
    - h3: Paste the link
    - h3: Your browser checks
    - h3: You get a plain result
  - h2: What you will see
    - h3: Files match
    - h3: Files differ
    - h3: Could not be checked
  - h2: Where to get a link you can rely on
  - h2: What this page does not do

**Tab order (8 stops)**

1. link: Skip to main content
2. link: What is Fallback?
3. textbox: Recovery link
4. button: Check this link
5. link: How Fallback works, in full
6. link: About Fallback
7. link: Limits and disclosures
8. link: Privacy

<details><summary>Accessibility tree (what a screen reader reads)</summary>

```yaml
- link "Skip to main content":
  - /url: "#main"
- note:
  - paragraph: Fork test environment · not X Layer mainnet. Transactions and results here are not on X Layer mainnet.
- banner:
  - text: Fallback Recovery portal
  - link "What is Fallback?":
    - /url: http://operator.localhost:3000
- main:
  - region "Open a recovery link":
    - paragraph: For visitors
    - heading "Open a recovery link" [level=1]
    - paragraph: If a website you rely on is down or behaving strangely, its team may have shared a recovery link with you. This page checks the files behind that link against the release the team approved, then lets you open a static copy of the site. No account, wallet or install.
    - paragraph:
      - strong: You need a link from the website’s owner.
      - text: This page cannot look a site up by name, and it has nothing to check without a link.
    - text: Recovery link
    - paragraph: Paste the link the publisher gave you.
    - textbox "Recovery link"
    - button "Check this link"
  - region "What happens when you check a link":
    - paragraph: How it works
    - heading "What happens when you check a link" [level=2]
    - list:
      - listitem:
        - paragraph: "01"
        - heading "Paste the link" [level=3]
        - paragraph: The website’s team gave you a recovery link in advance. Everything that identifies the release is inside it.
      - listitem:
        - paragraph: "02"
        - heading "Your browser checks" [level=3]
        - paragraph: It reads the release’s files from X Layer through more than one independent node, and compares every file with the release the team approved.
      - listitem:
        - paragraph: "03"
        - heading "You get a plain result" [level=3]
        - paragraph: Files match, files differ, or the check could not be completed. Only a complete, exact match lets you open the copy.
  - region "What you will see":
    - paragraph: Results
    - heading "What you will see" [level=2]
    - list:
      - listitem:
        - heading "Files match" [level=3]
        - paragraph: Every file is identical to the approved release. You can open the static copy.
      - listitem:
        - heading "Files differ" [level=3]
        - paragraph: Something is missing, extra or changed. The copy is not opened, and the page lists what differs.
      - listitem:
        - heading "Could not be checked" [level=3]
        - paragraph: The nodes disagreed or could not be reached. That is never treated as a pass. Try again later.
  - region "Where to get a link you can rely on":
    - heading "Where to get a link you can rely on" [level=2]
    - paragraph: Use a link the publisher announced through a channel you already trust, such as their documentation or a pinned announcement. Do not use a link from a search result, a reply or a private message. This page cannot tell a genuine link from a forged one.
    - heading "What this page does not do" [level=2]
    - list:
      - listitem: It opens a static copy only. Features that need the original servers, databases or accounts will not work.
      - listitem: A match does not mean the code is free of bugs or malicious logic.
      - listitem: It does not prove the release is the newest one.
    - paragraph:
      - link "How Fallback works, in full":
        - /url: http://operator.localhost:3000/how-it-works
- contentinfo:
  - paragraph: This page needs no account, wallet or cookies. It reads files from X Layer in your browser and compares them with a release the publisher approved. It cannot tell you that the code is free of bugs or malicious logic.
  - paragraph:
    - link "About Fallback":
      - /url: http://operator.localhost:3000
    - link "Limits and disclosures":
      - /url: http://operator.localhost:3000/disclosures
    - link "Privacy":
      - /url: http://operator.localhost:3000/privacy
- alert
```

</details>

## http://recovery.localhost:3100/r#garbage

- **Title announced:** Release check · Fallback recovery
- **Language:** en
- **Landmarks:** header · main · section "Result of the check" · footer
- **Interactive controls:** 6

**Flags (0):** none

**Heading outline**

- h1: This link cannot be used
  - h2: Result of the check

**Tab order (4 stops)**

1. button: Check again
2. link: About Fallback
3. link: Limits and disclosures
4. link: Privacy

<details><summary>Accessibility tree (what a screen reader reads)</summary>

```yaml
- link "Skip to main content":
  - /url: "#main"
- note:
  - paragraph: Fork test environment · not X Layer mainnet. Transactions and results here are not on X Layer mainnet.
- banner:
  - text: Fallback Recovery portal
  - link "What is Fallback?":
    - /url: http://operator.localhost:3000
- main:
  - heading "This link cannot be used" [level=1]
  - region "Result of the check":
    - heading "Result of the check" [level=2]
    - alert:
      - paragraph: Verification unavailable
      - paragraph: This is not a valid recovery link
      - paragraph: The link data is missing, damaged or not a Fallback recovery link.
      - list:
        - listitem: Ask the publisher for the link again.
    - paragraph:
      - text: Checked
      - time: 2026-12-03 09:42:11 UTC
      - text: . This is the state at that moment, not a permanent guarantee.
    - button "Check again"
- contentinfo:
  - paragraph: This page needs no account, wallet or cookies. It reads files from X Layer in your browser and compares them with a release the publisher approved. It cannot tell you that the code is free of bugs or malicious logic.
  - paragraph:
    - link "About Fallback":
      - /url: http://operator.localhost:3000
    - link "Limits and disclosures":
      - /url: http://operator.localhost:3000/disclosures
    - link "Privacy":
      - /url: http://operator.localhost:3000/privacy
- alert
```

</details>
