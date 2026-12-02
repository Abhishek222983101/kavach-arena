---
doc: session-log
status: empty
last_updated: 
---

# SESSION-LOG

## 2026-12-02 · P7 to P9
- P7: UI built from the shell (landing, Arena with the refusal path, Treasury, Proof with live re-check and in-browser receipt verifier); axe clean; mobile and dark checked.
- P8: deployed to Vercel after fixing a Node/ESM bundling failure; cron workflows, CI security jobs, CBOM, MCP endpoint, security fixes (client IP, cron auth, ws advisory). Cut: Telegram, Go verifier.
- P9: README, AI_USAGE, cover image, submission block and video script written. Owner steps left: record the video, edit the project page, make the repo public, tag.


## 2026-12-02 · P4 to P6
- P4: agent (Groq, strict tools, clamp, K1/K2 executor, signed receipts); honest model findings: Kavach prompt 0/10 fooled, prompt-only agent fooled 8/10 on the over-cap request.
- P5: Neon schema, atomic rate limiter, 11 routes, relayer + attack templates, headers; found and fixed a Turbopack import issue, a polluted receipts table (cleaned), a port clash with another local session.
- P6: mandate on chain, two real payments, all attacks refused, limits and expiry proven, message codes, `pnpm evidence` 26/26.
- Next: P7 UI (landing + Arena + Treasury + Proof), P8 deploy + cron, P9 ship.


## 2026-12-02 · P1 to P3
- P1: keys, funding, PQC + KEM registered; spikes D-S1..D-S6 (K2 link works; failures hide in code-0 txs; window refusals have no tx hash; QoreSign signatures verify under pqcVerify; owner swaps for fUSD).
- P2: `KavachTreasury` (97.9% coverage, 4 invariants) deployed and funded; agent window + K2 rule live; real-signature test passed on chain.
- P3: `@kavach/guard` (36 tests): mandates, classifier, receipts, link; Solidity/TS golden vector.
- Behind schedule: P1 checkpoint was 10:00 IST, finished ~18:00 (setup, docs and research took the day). Next: P4 agent, P5 backend; apply cut lines.


## 2026-12-02 · P0 setup
- Monorepo, NiryatIQ shell copied (header/footer/metadata/landing placeholder for Kavach), Foundry, CI green, Neon + Vercel + GitHub (private) created, MIT licence, `.env.example`, Groq keys in `.secrets/`.
- Found: the window limits = tx/value/duration/target (D11); agent uses K1 inside its window + K2 linked key.
- Next: P1 chain spikes (new session with BUILD-PROMPT, `PHASES TO BUILD: P1 to P3`).


## 2026-12-02 · docs v1
- Research folded in (rivals, incidents, rubric). Kit installed, docs written: architecture, build plan, PRD, workflows, TRD, data model, API, integrations, design system, threat model, scenarios, build prompt.
- Decisions D1–D10. Open questions Q1–Q8 (spikes in P1).
- Next: P0 setup → P1 chain spikes.

