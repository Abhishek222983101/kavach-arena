---
doc: start-here
status: active
last_updated: 2026-12-02
---
# Kavach: start here
> A post-quantum spending firewall for AI agents on QoreChain, proven in public: a live treasury whose agent key is published, that anyone can try to rob. Track: Post-Quantum AI Agents (Build Before Q-Day).

## Read in this order (read only what the task needs)
| File | Holds | Read when |
|---|---|---|
| `04-DELIVERY/BUILD-PROMPT.md` | the per-session prompt + loop | paste at every build session |
| `04-DELIVERY/BUILD-PLAN.md` | phases + sub-phases, live checklist | every build session (current phase only) |
| `03-SYSTEM/SYSTEM-ARCHITECTURE.md` | what we build (main reference) | §0–§5 once; module sections per phase |
| `03-SYSTEM/DATA-MODEL.md` · `API.md` · `INTEGRATIONS.md` · `TRD.md` | schema · endpoints · chain/Groq/Neon/Vercel · tech summary | backend and chain phases |
| `03-SYSTEM/DESIGN-SYSTEM.md` | direction, anti-slop rules, tokens, screens | any UI work |
| `03-SYSTEM/LANDING.md` | the landing page: each shell component → Kavach content (hero props, steps, FAQ) | P0.2, P7.2 |
| `02-PRODUCT/PRD.md` · `WORKFLOWS.md` | requirement IDs (PR-*) · journeys and states | before changing a feature |
| `../THREAT_MODEL.md` | attacks → defences → tests | contract, guard, relayer work |
| `04-DELIVERY/SCENARIOS.md` | demo presets, take templates, video beats | P4, P6, P9 |
| `04-DELIVERY/DECISIONS.md` · `OPEN-QUESTIONS.md` · `CURRENT-STATE.md` | locked choices · unknowns · real vs mocked | session start |
| `01-BUSINESS/DEEP-CONTEXT.md` | rubric, rivals, pitch (not for coding) | pitch, README, video |
| `_local/LOCAL-NOTES.md` (gitignored) | local paths, funds, keys | setup, funding |

## Current state
| | |
|---|---|
| Stage | docs v1 written; P0 not started |
| Next | P0 setup → P1 chain spikes (by 10:00 IST) |
| Blocking questions | Q1–Q4 (spikes in P1) |
| Live link | — |
| Deadline | submit by **Wed 2 Dec 23:00 IST** (hard: Thu 05:29 IST) |

## Hard rules
1. The chain is the guard: never make correctness depend on the model or an off-chain check.
2. No owner key on any server. Secrets only in `.secrets/` (0600) and Vercel env.
3. Every claim has a transaction (PROOF.md) or a test. Unproven → LIMITS.md.
4. No paid or LLM calls in tests (`KAVACH_LLM=fixture`).
5. Pushed docs never reference other local projects or paths; use public URLs. Local notes live in `docs/_local/`.
6. Never send from the old drill account; never touch mainnet.

## Truth labels
`[CONFIRMED]` · `[OBSERVED]` · `[ASSUMED]` · `[UNKNOWN]` · `[DECISION]`
