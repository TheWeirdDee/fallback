# Accessibility and responsive review record

Scope: both apps, WCAG 2.2 AA target. This file states what was actually checked, by what method, and what was **not** done. Nothing here is a certification.

## Automated (repeatable, in the test suite)
| Check | Method | Result record |
|---|---|---|
| axe-core, tags wcag2a/2aa/21a/21aa/22aa, fails on serious/critical | Playwright on operator sign-in, empty state, 404, rejected build, validated build, mismatch, match, shared release, evidence, workspace history, superseded release, drill, and recovery landing, match, mismatch, partial, unavailable, viewer; at 320, 360, 390, 1280 px | `evidence/accessibility/axe-*.json` (one file per scan, includes remaining minor/moderate findings) |
| Colour contrast of every token pair (text 4.5:1, controls/graphics 3:1) | `packages/ui/test/contrast.test.ts` (30 checks) | passes |
| No horizontal overflow at 320, 360, 390, 768, 1024, 1280, 1440 px | `06-responsive-a11y.spec.ts` on every key route, both apps | screenshots in `evidence/frontend/` |
| Keyboard-only: sign-in, dialog focus trap + Escape + focus return, mobile menu (Enter/Escape), recovery flow (Tab to "Open recovery version", Enter), focus moves to the result heading | Playwright keyboard events | `05-supersession`, `06`, `03-visitor` specs |
| Visible focus indicator on controls | computed outline on the focused primary action | `03-visitor` keyboard test |
| Touch/click targets ≥ 24 px (we aim for 44 px) at 360 px | DOM measurement, visually-hidden skip link excluded (it is full size when focused) | `06` |
| Reduced motion | context with `reducedMotion: reduce`; transitions collapse to ~0 | `06` |
| Console errors / failed requests on the critical operator journey and the visitor journey | `watchHealth` page listeners asserting none | `01`, `02`, `03` |

## Design choices that serve accessibility (inspectable in code)
Semantic landmarks and one `h1` per page; skip link; native `<details>` for disclosures; tables with captions and `scope`; scrollable tables are focusable labelled regions; status never conveyed by colour alone (icon + words); persistent labels with `aria-describedby` for hints and errors; polite/assertive live regions for async status; Radix AlertDialog for confirmations; long hashes wrap (`break-all`) and have a copy control with an announced result.

## NOT done (be explicit)
- **No real screen-reader testing** (NVDA/JAWS/VoiceOver) was performed: none was available. ARIA correctness is established only by axe and by role/name-based Playwright selectors. A screen-reader pass by a person should be done before claiming conformance.
- **No browser zoom / OS text-size testing by a person.** 320 px reflow is emulated; 200% text spacing was not separately tested.
- **No Firefox or Safari testing.** All E2E ran on desktop Chrome (installed channel). The viewer's sandbox/CSP behaviour was verified only there.
- **No testing on physical phones**; mobile = Chrome at narrow viewports.
- **No high-contrast / forced-colors mode testing.**
- **No user testing with people who use assistive technology.**
- axe finds roughly a third of WCAG issues; passing it is necessary, not sufficient.
