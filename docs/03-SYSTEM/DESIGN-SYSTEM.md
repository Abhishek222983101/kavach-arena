---
doc: design-system
status: template
last_updated:
---
# Design system
Skills in order: `frontend-design` (direction) → `charles-design-laws` (structure) → build → `charles-unslop` (audit) → `charles-ux-animation` (motion) → `charles-polish` → `npx impeccable detect <url>` clean → screenshot (`node tools/shoot.mjs`).

## 0. Direction (fill before any UI)
| | |
|---|---|
| Subject | A treasury guarded by post-quantum signatures, attacked in public |
| Audience | Hackathon judges and crypto developers; secondary: treasury owners |
| Primary job | Let anyone try to rob it in under a minute, then show why it failed, with a transaction for each refusal |
| World (materials, vernacular of the subject) | Vaults, ledgers, stamped receipts, security-audit reports, incident post-mortems; vocabulary: mandate, refused, ledger, signed, sealed, leaked key |
| Character | Calm, exact, a little dry. A bank vault's audit log, not a hacker movie. Confidence through evidence |
| Signature moment (the ONE rich thing) | **The refusal card**: an attack travels through the layers (model → clamp → spending rule → treasury) as an animated beam and stops at the layer that refused it, which gets **stamped** "REFUSED · code 10" with the transaction hash typed out in mono. Used in the Arena and as the landing hero |

Base: our NiryatIQ shell (Allo body, Instrument Serif display, IBM Plex Mono for hashes and codes; `components/ui/*` from 21st.dev / Magic UI kept untouched). Retune the tokens below; no NiryatIQ content may remain.

## 1. Anti-slop rules (hard rules; breaking one needs a DECISIONS entry)
Source: murphmaxxing "20 UI tricks to fix AI slop" (checked 30 Nov 2026) + unslop/impeccable audits.
1. No purple-by-default, no gradients (backgrounds or text), no glows or coloured shadows, no blobs/orbs.
2. One neutral background tinted toward the product's world; one accent on < 5% of the screen (primary button, selection, one key number).
3. Depth = a surface one step lighter + hairline border at 6–10% opacity.
4. No emoji in UI; one line-icon set, one size, one stroke; icons only where they explain.
5. No pill badge above the headline, no stat banner, no unsourced reviews/user counts/stars.
6. Copy says what it does, for whom. Banned: seamless, unlock, supercharge, revolutionize, all-in-one, AI-powered, "!".
7. Left-align; don't centre everything. Product or one real visual on the right.
8. One filled primary button per screen, ≤ 1 quiet secondary; 44–48 px tall.
9. Sentence case; no tiny ALL-CAPS labels.
10. Not Inter by default. Headings weight 400–500; hierarchy from size. Don't accent one word in a headline. (Ideas: Instrument Sans, DM Sans — warm; Geist, IBM Plex Sans — technical; Newsreader for one large headline.)
11. 4-pt spacing: 4, 8, 12, 16, 24, 32, 48, 64, 96. Sections 80–128 px apart on landing pages.
12. Radius by size: 4–6 tags · 8–10 buttons/inputs · 12–16 cards; nested = outer − padding.
13. Numbered markers only for real sequences. Every number sits next to what it measures, with a source.
14. No icon tile on every card; each card says one specific thing.
15. Nothing moves on its own. One easing curve `cubic-bezier(0.22, 1, 0.36, 1)`; 120–180 ms hover/press; 300–500 ms enter; respect reduced motion.
16. Put the richness in one or two product-specific moments; keep nav, buttons and text quiet.

## 2. Tokens (oklch; set in `apps/web/src/app/globals.css`, light / dark)
| Token | Light | Dark | Use |
|---|---|---|---|
| `--bg` | warm paper `oklch(0.975 0.006 85)` | ink `oklch(0.17 0.01 250)` | page |
| `--surface` / `--surface-2` | +1 / +2 steps | +1 / +2 steps | cards, panels |
| `--ink` / `--ink-muted` | `oklch(0.22 0.01 250)` / 55% | `oklch(0.94 0.005 85)` / 60% | text |
| `--hairline` | ink at 8% | paper at 10% | borders |
| `--brand` (accent, under 5%) | vault green `oklch(0.52 0.11 160)` | `oklch(0.72 0.12 160)` | primary button, the "stolen: 0" number |
| `--stamp` | oxblood `oklch(0.50 0.15 25)` | `oklch(0.66 0.15 25)` | REFUSED stamp only |
| `--good` / `--warn` / `--risk` | from the shell, retuned | | status chips |

Type scale: display 64/56/42 (Instrument Serif 400), body 16/24, small 14/20, mono 13 for hashes. Radius 6 (chips), 10 (buttons, inputs), 14 (cards). Spacing on the 4-pt scale.

## 3. Screens
| Screen | Hierarchy (top → bottom) | Shell components reused |
|---|---|---|
| Landing | 1. hero: headline "A treasury anyone can try to rob." + sub + one button "Rob it" + refusal-beam hero (pipeline-hero with threat nodes → Kavach layers → refused); 2. kit marquee; 3. how it works (4 steps); 4. "Rob it in 60 seconds" (HowTo); 5. incidents strip (3 sourced incidents with dates and amounts); 6. live numbers (number-ticker); 7. FAQ; 8. CTA; 9. halftone footer "KAVACH" | pipeline-hero, marquee, HowItWorks, HowTo, number-ticker, Faq, FinalCta, halftone-wordmark-footer |
| Arena | tabs Take / Talk; left: attack cards or chat; right: the live refusal card + scoreboard; bottom: recent attempts table | animated-beam, border-beam (only on the active card), tool-call (plan view), number-ticker, sonner |
| Treasury | balances row; mandate card; policy card (window limits, rule JSON, expiry countdown); agent log (tool-call UI); owner panel | card, badge, tool-call, accordion |
| Proof | requirement → transaction table; "Verify receipts in your browser" button with per-row PASS; drill panel; kits list | table, badge, safari (screenshot frame for the drill page) |

## 4. Components to fetch (21st.dev, after the owner OKs the plan; max 10)
Search terms: "stamp animation", "terminal log stream", "stepper vertical progress", "chat composer", "data table minimal", "code block copy", "tabs underline", "share card og". For each pick: check the licence, adapt it to our tokens, record it in DECISIONS.

## 5. Accessibility
- Contrast AA (4.5:1 body, 3:1 large).
- Every interactive element is keyboard reachable with a visible focus ring.
- The refusal animation respects `prefers-reduced-motion` (shows the final stamped state).
- Live regions announce results (`aria-live="polite"`).
- Hashes have copy buttons with `aria-label`.
- 44 px minimum targets.
- Axe: 0 serious.
