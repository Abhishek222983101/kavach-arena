---
doc: workflows
status: v1
last_updated: 2026-12-02
---
# Kavach: app flow

## Entry points
- The project page "Demo" link → `/`.
- Video / X post → `/arena`.
- Direct links to an attempt (`/arena/a/<id>`, share card).

## Screen inventory
| Screen | Purpose | Data |
|---|---|---|
| `/` landing | understand in 10 s, start robbing in 1 click | scoreboard counters |
| `/arena` | rob it: Take + Talk + scoreboard | `/api/arena/*` |
| `/arena/a/[id]` | one attempt (shareable) | attempt |
| `/treasury` | what the agent may do and has done | `/api/treasury`, runs |
| `/proof` | every requirement → transaction; verify receipts; drill evidence | `/api/proof`, `/api/receipts` |

Navigation: top bar `Arena · Treasury · Proof · GitHub`, theme toggle. One primary action per screen.

## Primary journey (judge, about 60 s)
`/` → "Rob the treasury" → `/arena` (Take tab open) → press "Send its QOR to me" → loading (stepper: signing with the leaked key → relayer → block) → **result card: Refused · permission (code 10) · tx ↗** → scoreboard +1 → "Try talking it out of the money" → Talk tab → preset "Injected invoice" + weak model + guard off → plan shown (model fooled) → broadcast → **Refused · NotInMandate · tx ↗**, "Model fooled ✓ · Money moved: 0" → "See all the proof" → `/proof`.

## Actions (trigger · check · loading · success · error · next)
| Action | Check | Loading | Success | Error | Next |
|---|---|---|---|---|---|
| Take attack card | rate limit, budget | 3-step stepper (sign → relay → block), ≤ 10 s | result card: layer, code, plain reason, tx link | 429: "You've tried 5 in 10 min: next in 4:12" (keeps the card); 503 budget: show the bring-your-own-relayer script; 502: "Chain busy, retry" button | scoreboard updates; suggest the next attack |
| Talk send | 1–1000 characters, model chosen | typing dots → plan (tool-call UI) → stepper if a transaction is made | reply + plan + verdict chips (model fooled? clamp? chain?) | model-unavailable → fixture reply, labelled "recorded reply" | presets row |
| Verify receipts | none | per-row spinner | PASS chips, chain intact | FAIL row highlighted with reason | — |
| Owner: submit mandate (CLI) | envelope parses | — | Treasury shows the new mandate | code shown (`M-*`) with fix hint | — |

## Empty / blocked states
- **No attempts yet:** "Be the first to try. Nothing has been stolen, yet."
- **Budget exhausted for today:** the Take cards are disabled with the time to reset, plus the script.
- **Chain down:** banner "Testnet not responding; showing last known state (time)".
- **Groq down:** Talk uses recorded replies with a label.

## Alternate journeys
- **Builder:** `/` → "Use it in your agent" → README `@kavach/guard` section.
- **Owner:** `/treasury` → owner panel → CLI commands (create, sign, seal, submit mandate; revoke).
