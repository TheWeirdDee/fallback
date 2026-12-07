# Validation kit: run the user sessions yourself in one day

The protocols are in `VALIDATION-PROTOCOLS.md`. This kit turns them into copy-paste messages and a results sheet. Only real
answers from real people go into the submission; send me your notes and I will fill the tables and the pitch with exactly
what they said, including the negative parts.

| Activity | People | Time each | Needs mainnet publication first? |
|---|---|---|---|
| A. Customer interviews | 3 or more | 15 min | No, start today |
| B. Uncoached recovery-link test | 2 or more | 5–10 min | Yes (they open a real recovery link) |
| C. Signed-mirror comparison | same testers as B | +5 min | Yes |

## Where to find people (fastest first)

1. Other teams in this hackathon (the X Layer / TapeOut builder chat). Many run a front-end and know the pain.
2. Web3 developer friends: anyone who has shipped a dApp front-end, wallet UI, DAO tool or docs site.
3. Agency or freelance web developers (they run sites for clients).
4. For B, anyone non-technical is fine too: the visitor side must work for ordinary users.

## A. Interview invitation (paste into DM / chat)

> Hi! I'm building Fallback for the X Layer × TapeOut hackathon: it keeps a verifiable backup copy of a website's last
> approved release on X Layer, so users can still reach it when the normal site, domain or host breaks. Could I ask you
> 4 quick questions (15 min, call or text)? I want honest answers, including "I wouldn't use this".

**Ask exactly these, and write down their words:**
1. What do you do today when your site is down, or when a release is disputed?
2. Which file or link do you already trust and share with users in an incident?
3. Would you maintain a separate recovery link before an incident happens? Who on your team would own it?
4. What would stop you from using this?

Do not pitch or argue. Record objections as carefully as praise.

## B. Uncoached tester invitation (after the mainnet publication)

> Could you help me test something for 5 minutes? Open a fresh private/incognito browser window and click this link:
> <RECOVERY LINK>. Say what you're thinking out loud or type notes as you go.

**Say only this, then stay silent:** "Your team's website is down. Here is a link from an announcement. Open it and tell me
what you found."

Note: did they get to the site copy (yes/no), how many seconds until they saw useful content, anything that confused them.

**Then ask one question:** "What does the green result mean? What does it *not* mean?"
(Correct = the files match the release the team approved. It does *not* mean the code is safe.)

**Stop and tell me immediately if anyone reads a green result as "safe".** That is the PRD's stop condition.

## C. Signed-mirror comparison (same testers, +5 min)

I will prepare the comparable signed mirror (same demo site, manifest signed by the same wallet, on an ordinary host).
Testers open both links; you note which one they trusted, how long each took, and why. Do not claim Fallback is better
unless they actually preferred it.

## Results sheet (copy, fill, send back to me)

```
INTERVIEWS
#1 role/product: ...  date: ...
  Q1: ...
  Q2: ...
  Q3: ...
  Q4: ...
#2 ...
#3 ...

TESTERS (B)
T1 completed Y/N, seconds to useful content: ..., confusion: ..., green means: "..."
T2 ...

MIRROR (C)
T1 preferred: Fallback / mirror / no difference, because: ...
```

Use first names or roles only; do not send me anyone's contact details.
