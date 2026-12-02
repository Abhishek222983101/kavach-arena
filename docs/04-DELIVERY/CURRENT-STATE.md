---
doc: current-state
last_updated: 2026-12-03
---
# Current state (real vs mocked)
| Area | State |
|---|---|
| P0 to P3 | done (setup, chain spikes, `KavachTreasury`, `@kavach/guard`) |
| P4 Agent | done: Groq client (2 keys, retries, DB cache), strict tool schemas, deterministic clamp, K1/K2 executor, signed receipts, prompt-only mode; 32 tests; 36 real-model fixtures |
| P5 Backend | done: Neon schema live (11 tables, insert-only receipts), problem+json, atomic rate limiter and daily budget, relayer, 11 attack templates, 11 API routes, security headers; 6 db + 7 API tests |
| P6 Evidence | done: mandate set on chain (`0xd1b6a123…c747`), 2 real model-planned payments, every attack refused, 4 limits, 8 message codes, measured fooled rates; `pnpm evidence`: 26 transactions re-verified; PROOF.md, LIMITS.md |
| P7 UI | done: landing, Arena (take/talk, refusal path, scoreboard), Treasury (live), Proof (live re-check, in-browser receipt verifier, fooled-rate table, drill); axe 0 serious; light/dark/390 px |
| P8 Ops | done: Vercel production (https://kavach-arena.vercel.app), GitHub Actions sentinel + treasurer, CI (tests, build, forge, gitleaks, audit, CBOM, evidence), MCP at `/api/mcp`. Telegram alerts (optional) and the Go verifier are built |
| P9 Ship | done: README, AI_USAGE, THREAT_MODEL, LIMITS, cover image (`assets/cover.png`). Repo is public. Not done (owner): video and project page edit (needs sign-in) |
| Tests | 49 forge (5 fuzz properties x 5,000 runs; 100% coverage; `pnpm mutate` 35/35) + 45 guard + 32 agent + 6 db + 7 API + 7 mcp + 4 alerts = 150; plus `pnpm evidence` (26 tx), `pnpm evidence:go` (21 native tx, offline hybrid signatures), `pnpm fuzz` (984 randomized live attacks) |
| Infra | production on Vercel works against the live chain and Neon; cron workflows tested by dispatch |
| Funds (2 Dec) | relayer ~119 QOR, owner ~100, agent account ~59, funder ~329; treasury 8 fUSD |
| Renewals | agent window expires about block 11164016; owner/agent windows used for tests are closed |
