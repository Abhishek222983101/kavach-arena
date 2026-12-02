---
doc: current-state
last_updated: 2026-12-02
---
# Current state (real vs mocked)
| Area | State |
|---|---|
| P0 to P3 | done (setup, chain spikes, `KavachTreasury`, `@kavach/guard`) |
| P4 Agent | done: Groq client (2 keys, retries, DB cache), strict tool schemas, deterministic clamp, K1/K2 executor, signed receipts, prompt-only mode; 32 tests; 36 real-model fixtures |
| P5 Backend | done: Neon schema live (11 tables, insert-only receipts), problem+json, atomic rate limiter and daily budget, relayer, 11 attack templates, 11 API routes, security headers; 6 db + 7 API tests |
| P6 Evidence | done: mandate set on chain (`0xd1b6a123…c747`), 2 real model-planned payments, every attack refused, 4 limits, 8 message codes, measured fooled rates; `pnpm evidence`: 26 transactions re-verified; PROOF.md, LIMITS.md |
| Not built | P7 UI (landing, Arena, Treasury, Proof pages), P8 ops (cron workflows, deploy), P9 ship (README, THREAT_MODEL update, AI_USAGE, video, cover, project page, public repo) |
| Tests | 33 forge + 45 guard + 32 agent + 6 db + 7 API = 123 |
| Infra | local API on :3217 works against the live chain and Neon; Vercel not deployed yet |
| Funds (2 Dec) | relayer ~119 QOR, owner ~100, agent account ~59, funder ~329; treasury 8 fUSD |
| Renewals | agent window expires about block 11164016; owner/agent windows used for tests are closed |
