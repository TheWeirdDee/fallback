# Fallback design system

Source of truth for values: `packages/ui/src/styles.css`. `packages/ui/test/contrast.test.ts` re-checks every colour pairing against WCAG 2.2 AA on each run (30 checks). Reference screens are the real rendered pages in `evidence/frontend/` (six required widths plus 320 px).

## Public site (since 1 December 2026, DECISIONS D-023)
The public pages (`/`, `/how-it-works`, `/disclosures`, `/privacy`) use a dark `void` surface (`--color-void`, `--color-void-2`, `--color-void-3`, hairlines `--color-hair`, `--color-hair-strong`, secondary text `--color-dim`, caution `--color-warn-night`) with the mint accent. Display type is Bricolage Grotesque (`--font-display`, used by every `h1` and `h2` in all three surfaces), reading type Instrument Sans (`--font-sans`), data JetBrains Mono (`--font-mono`).

Motion lives in `apps/operator/src/components/site/motion/SiteMotion.tsx` and is declared in markup: `data-reveal` (fade and lift on entry), `data-split` (headline lines rise; `"now"` for above the fold), `data-scrub-words` (paragraph lights up word by word with scroll), `data-parallax="0.2"`, `data-draw` (SVG stroke draws within `[data-draw-scope]`). Lenis drives smooth scrolling and in-page anchors. None of it runs for `prefers-reduced-motion: reduce`, and nothing is hidden without JavaScript. The hero's animated console (`HeroConsole`) is decorative (`aria-hidden`, described by its caption) and shows its final, verified frame when motion is off.

## Direction (operator workspace and recovery portal)
A calm, precise developer-infrastructure tool. Neutral surfaces, one teal action colour, separate semantic colours for state, generous whitespace, hairline borders. Technical identifiers (hashes, addresses, blocks, transaction ids) are set in monospace with tabular numerals. No gradients, glow, glass, decorative charts or stock imagery. Two surfaces, deliberately different:
- **Operator workspace** — dense, multi-section, wide (max 72 rem), navigation and sign-in.
- **Recovery portal** — single narrow column (max 48 rem), no navigation, no account chrome; the verification result is the first thing read; limitations are never hidden below a fold.

## Tokens
| Group | Token | Value | Use |
|---|---|---|---|
| Surface | canvas / surface / raised | `#f7f8f5` / `#ffffff` / `#ebf1ef` | page / cards, inputs / table heads, hover |
| Text | ink / muted | `#0d1725` / `#4b5b66` | body (16.9:1) / secondary (6.6:1) |
| Brand | primary / primary-hover / link | `#166b68` / `#0f524f` / `#0b5c59` | buttons, active marks / links |
| Control | control | `#6b7e78` | input/button borders (4.0:1 vs canvas, WCAG 1.4.11) |
| Focus | focus | `#0b57d0` | 3 px outline, 2 px offset on `:focus-visible` (6.0:1) |
| Success | success / bg / line | `#175c33` / `#e4f2e9` / `#2f7d4b` | verified, approved |
| Warning | warning / bg / line | `#7a4210` / `#fbeedc` / `#b45b30` | partial, old, cannot confirm |
| Danger | danger / bg / line / solid | `#9f1d31` / `#fce9ec` / `#b42338` / `#b42338` | mismatch, failure |
| Info | info / bg / line | `#1b4a87` / `#e6effa` / `#2e64b0` | in progress, notes |
| Type | sans / mono | Geist / Geist Mono (bundled, no network) | UI / identifiers |
| Scale | xs…3xl | 12 / 14 / 16 / 18 / 22 / 28 / 36 px, line-height 18–44 px | one scale everywhere |
| Radius | sm / md / lg | 6 / 8 / 12 px | chips / controls / cards |
| Elevation | pop | `0 8px 24px /14%` | dialogs only; cards use a 1 px border |
| Spacing | Tailwind 4 px scale | used in multiples of 4/8 | |
| Motion | spin 1.1 s, accordion chevron | `prefers-reduced-motion` collapses all durations to ~0 | state clarification only |

**Light theme only.** A dark theme was deliberately not shipped: the brief forbids a theme toggle that is not fully tested, and only light was tested to AA on every screen (DECISIONS D-011).

## Status is never colour alone
Every status uses icon + words + colour (`StatusBadge`, `Callout`). Per-file results repeat the verdict as text. The stepper pairs numbered/check/warning glyphs with "Done / In progress / Needs attention / Not started".

## Component inventory
| Component | File | Notes |
|---|---|---|
| Button (primary, secondary, ghost, danger; md/sm/lg; loading) | `button.tsx` | native `<button>`, 44 px min target, `aria-busy` when loading |
| StatusBadge, StatusIcon, Callout | `status.tsx` | `role=status|alert` chosen per call site |
| CopyValue | `data.tsx` | wraps long values (`break-all`), full value in `title`/`data-full-value`, copy button with `aria-label`, announces "copied" |
| KeyValue, Provenance (supplied / computed / observed) | `data.tsx` | `dl`; provenance chips separate operator facts from observed facts |
| Skeleton, LiveRegion | `data.tsx` | polite live region for async status |
| Card, CardHeader, Disclosure, EnvironmentBanner, PageHeader, Logo | `layout.tsx` | Disclosure is native `<details>` |
| Field, Input, Textarea, FileDropzone | `form.tsx` | persistent label, hint and error tied by `aria-describedby`; dropzone has real file + folder pickers |
| ConfirmDialog | `dialog.tsx` | Radix AlertDialog: focus trap, Escape, focus returns to trigger |
| Stepper | `stepper.tsx` | `<nav><ol>`, `aria-current="step"` |
| App header / mobile menu | `apps/operator/src/components/AppHeader.tsx` | disclosure button with `aria-expanded`, Escape closes |
| PublishPanel, VerifyPanel, ApprovePanel, SharePanel, BuildInventory, VerificationResult, NewReleaseForm, LoginPanel | `apps/operator/src/components/` | feature components |
| RecoveryClient, LinkEntry, site-render | `apps/recovery/src/` | visitor flow and sandboxed viewer |

## Screen → state matrix
| Screen | Empty | Loading | Success | Failure / limited | Notes |
|---|---|---|---|---|---|
| Sign-in | — | button busy + live region | redirect | not operator, declined signature, no wallet, not configured | no password, no key custody |
| Workspace | "Create your first recovery release" | route skeleton | list + current release | — | no fabricated metrics; one next action |
| New release | form | upload progress bar + cancel | → release page | too large, network lost, bad version/publisher | validation errors tied to fields |
| Release (build) | — | — | inventory, warnings, manifest digest | rejected files with reasons | nothing published on failure |
| Release (publish) | circuit entry | per-transaction progress, "sent, waiting to be mined" | confirmed → verify step | reverted, reorged, unknown, wrong owner, setup needed, declined in wallet | resumable from chain state |
| Release (verify) | run button | "reading from independent nodes", slow-network text | files match | mismatch, partial, cannot confirm | approval locked unless match |
| Release (approve) | locked + reasons | — | signed approval, share step | blocked, expired, replayed | explicit dialog, wallet signature |
| Evidence | "not verified yet" | — | identity, tx, per-file, approval, events | failure shown as clearly as success | JSON export |
| Recovery portal | landing + paste link | checking + slow text | match + open button | different, partial, disagreement, wrong chain, unavailable, implementation changed, identity/approval/link/env problems | each has next steps; none offers the copy |
| Recovery viewer | — | — | sandboxed copy with identity strip | — | partial-functionality banner always |
| 404 / error | both apps | — | — | opaque error with retry | no stack traces |

## Accessibility implementation notes
Landmarks (`header`, `nav` with labels, `main#main`, `footer`), one `h1` per page, skip link, `lang="en"`, `aria-current` on navigation, tables with `<caption class="sr-only">` and `<th scope>`, focus moved to the result heading on the recovery page when checking completes, live regions for async status, `prefers-reduced-motion` honoured, forms use persistent labels. Automated: axe (WCAG 2.0/2.1/2.2 A/AA tags) on every main route; manual checklist in `evidence/accessibility/MANUAL-REVIEW.md`.
