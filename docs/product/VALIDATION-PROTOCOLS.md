# Validation protocols (human-dependent work)

These are the PRD §12 validation activities. **None has been performed.** The agent cannot recruit people. Each section is the exact protocol and the result template; nothing may be claimed until the table is filled with real data.

## 12.1 Customer discovery — status: WAITING_FOR_HUMAN
Interview ≥ 3 release engineers or technical leads at browser-based Web3 products (protocols, DAOs, wallets, or anyone who ships static docs/status pages). Record negative feedback as prominently as positive — a "we would never use this" is more valuable than a polite "sounds neat". The goal is three things, in order: confirm the failure mode is real, capture the **exact words** the person uses, and test willingness to pay.

### Who to interview
- Someone who has actually been paged for an outage or a disputed release (not a general "interested in Web3" person).
- One of the three should be outside the X Layer/TapeOut ecosystem, to check whether the value survives without blockchain interest.

### Opening (say this, don't coach)
> "Thanks. We're testing a way to keep a website's static pages reachable when the host, domain or deploy pipeline fails — a recovery link you share in advance that opens a verified copy. I want to understand how you handle outages today."

### Questions (ask in order; follow up on anything specific)
1. **Today.** When your site goes down or a release gets disputed, what do you actually do? Walk me through the last time it happened. *(Probe: what took the longest? what did you send users?)*
2. **Where the backups live.** Where do your older builds and backups sit today — the same host, cloud account or pipeline as the site, or somewhere separate?
3. **The artifact you already trust.** When things break, which URL or artifact do you already point people at (status page, doc, pinned post)? Who owns keeping it current?
4. **Would you pre-place a recovery link?** Would you maintain and distribute a separate recovery URL *before* an incident? Who on the team would own it?
5. **The deal-breaker.** What would make you *not* use this? *(Listen for: trust, maintenance burden, "we'd just fix the site", cost, tooling fatigue.)*
6. **Willingness to pay.** If this were hosted and automatic — publish + verify + monitor on every release — would your team pay? Who would sign off? What feels fair per protected site per month? *(Never lead with a price; record their number or "wouldn't pay".)*
7. **The quote (the gold for the submission).** "In your own words, what problem does this solve for you?" — write the exact sentence they say, verbatim.

### Record
Fill the table with one row per interview, including the verbatim quote and any objection in their words.

| # | Role / product type | Date | Does today | Would maintain a recovery link? | Would pay (per site/mo) | Objections / disinterest (verbatim) | The one-line quote |
|---|---|---|---|---|---|---|---|
| 1 | _role not captured yet_ | 2026-12-07 | — | Yes | — | — | _quote not captured yet_ |
| 2 | _role not captured yet_ | 2026-12-07 | — | Yes | — | — | _quote not captured yet_ |
| 3 | _not held_ | | | | | | |

**Progress: 2 of 3 interviews held (both positive).** The verbatim quote, role and willingness-to-pay cells above are still to be filled — capture the exact sentence each person said and add one more interview to reach the ≥3 threshold.

## 12.2 External uncoached usability — status: WAITING_FOR_HUMAN
≥ 2 people who did not build the product open a recovery link **without coaching**. Use a fresh browser profile. Give only: "Your team's website is down. Here is a link from an announcement. Open it and tell me what you found." Observe silently.
Record per tester: completed? time to first useful content, errors, and the comprehension question "What does the green result mean? What does it not mean?" (correct = states bytes match the approved release and not that code is safe).
| Tester | Completed (Y/N) | Time to first useful content | Errors / confusion | Correct on trust boundary? |
|---|---|---|---|---|
| — | _no sessions held_ | | | |
Stop condition (PRD §15): testers misread a match as "safe".
An automated check of the UI wording exists (`BANNED_COPY` test), but it is not a substitute for this study.

## 12.3 Signed static mirror baseline — status: WAITING_FOR_HUMAN
Build or specify a comparable signed static mirror with the same fixture (`tests/fixtures/sites/harbor-demo`) and similar UX: publish `manifest.json` + files on an independent host, sign the manifest digest with the same wallet, give visitors a viewer that checks the signature and hashes. Run the same controlled outage with the same testers.
| Measure | Fallback (X Layer) | Signed mirror |
|---|---|---|
| Setup time | _measure_ | _measure_ |
| Time to publish and retrieve | _measure_ | _measure_ |
| Time to first useful content during controlled outage | _measure_ | _measure_ |
| Correct identification of the approved release | | |
| User understanding of what verification proves | | |
| Operator burden and recurring cost (live fees, hosting) | | |
| Failure modes / reliability | | |
**Rule:** if no material user-valued advantage is shown, do not claim Fallback is superior because it uses a blockchain.

## What the agent measured instead (not a substitute)
Operator-side timings and costs on the **fork**, and read-path timings on **mainnet**, are in `evidence/` (see TASKS.md). They are engineering measurements with stated conditions, not user validation.
