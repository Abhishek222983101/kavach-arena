---
doc: trd
status: v1
last_updated: 2026-12-02
---
# Kavach: technical requirements (summary; the detail is in SYSTEM-ARCHITECTURE.md)

| Area | Requirement |
|---|---|
| Platforms | Web (desktop + mobile ≥ 360 px). No native app |
| Frontend / hosting | Next.js 16 (app router), React 19, Tailwind 4; Vercel (Node runtime), region near Neon |
| Backend / DB | Next.js route handlers; Neon Postgres (Drizzle, serverless driver); GitHub Actions cron for scheduled jobs |
| Chain | QoreChain testnet `qorechain-diana`; SDK 0.14; Foundry contract `KavachTreasury` |
| Auth and roles | No user accounts. Visitors are anonymous (IP hash + rate limits). Owner authority = ML-DSA-87 signatures (CLI or QoreX), never a server session. Cron = bearer secret |
| External services | QoreChain REST / EVM RPC (public; about 1 req/s → cache 15–60 s); Groq (free tier, 2 keys, cache + fixtures); Telegram (optional) |
| Security / privacy | No secrets client-side; no raw IPs; no mandate plaintext stored; CSP + HSTS; zod on all inputs; problem+json errors; gitleaks + `pnpm audit` in CI |
| Performance | landing LCP < 2 s; talk p50 < 3 s; take p50 < 8 s; cached chain reads < 600 ms |
| Reliability | chain or Groq down → degrade with a labelled banner or fixtures; relayer single-flight + retry on sequence mismatch; daily budget caps |
| Environments | local (`.env`, `NODE_OPTIONS` IPv4 fix) · Vercel preview (per push) · production. One Neon branch per environment (main / preview) |
| CI/CD | GitHub Actions: typecheck, lint, vitest, forge test, build, CBOM, Go verifier; Vercel deploys on push to main |
| Testing | 200+ tests: vitest units and routes (mocked chain and LLM), Foundry unit, fuzz, invariants, fork test, Playwright e2e + axe; `@live` testnet suite run by hand |

## Key decisions and trade-offs
| Choice | Reason | Alternative not taken |
|---|---|---|
| Authority in the treasury contract (mandate + `pqcVerify`), not only in spending rules | rules can't express "only these payees, this budget"; the contract can, and it's post-quantum | rules only (coarser; weaker story) |
| Published agent key | turns the security claim into a public, verifiable game | hidden key + simulated attacks (what the rivals do) |
| Groq free models | zero cost, fast, a weak model available for the demo | Anthropic (no usable key) |
| GitHub Actions cron | free, every 10 min | Vercel cron (daily on Hobby) |
| Postgres rate limits | one store | Redis (one more service) |
