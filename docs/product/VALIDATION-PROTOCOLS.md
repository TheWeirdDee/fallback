# Validation protocols (human-dependent work)

These are the PRD §12 validation activities. **None has been performed.** The agent cannot recruit people. Each section is the exact protocol and the result template; nothing may be claimed until the table is filled with real data.

## 12.1 Customer discovery — status: WAITING_FOR_HUMAN
Interview ≥ 3 release engineers or technical leads at browser-based Web3 products. Record negative feedback as prominently as positive.
Questions: (1) What do you do today when your site is down or a release is disputed? (2) Which artifact do you already trust and distribute? (3) Would you maintain and distribute a separate recovery URL before an incident? Who would own it? (4) What would make you not use it?
| # | Role / product type | Date | Does today | Would maintain a recovery link? | Objections / disinterest | Notes |
|---|---|---|---|---|---|---|
| — | _no interviews held_ | | | | | |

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
