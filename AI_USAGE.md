# AI usage

## What AI built, and what humans decided

| | AI (Claude Code, Sonnet 5.5 and earlier sessions) | Human (the team) |
|---|---|---|
| Product | proposed the Arena design after reading public agent incidents and competitor repos | chose the track, the "rob it yourself" idea, publishing the keys, and the honesty rules (label simulations, report fooled-model rates as measured) |
| Chain work | wrote the scripts for every transaction in [PROOF.md](PROOF.md) and ran spikes before building (D-S1 to D-S6 in `docs/04-DELIVERY/DECISIONS.md`) | funded the accounts and approved each spend |
| Code | wrote the contract, guard library, agent, API and UI, with tests (123 plus 7 MCP) | reviewed the plan phase by phase, set the quality bar, and decided what to cut |
| Verification | re-fetches every proof transaction (`pnpm evidence`); real ML-DSA-87 and ML-KEM-1024 keys in tests; tamper tests for anything signed or sealed | checked the live site and explorer links themselves |

## AI inside the product

The agent's planner is an LLM (Groq: gpt-oss-120b, qwen3.8-27b, gpt-oss-20b). It reads invoices and messages as untrusted data and may only call two tools, `propose_payment` and `decline`. **It is not a guard**: a deterministic clamp and then the chain decide. The Arena shows real model output, a prompt-only mode in which models are fooled, and a clearly labelled simulation mode.

## Guardrails on the AI work

- No owner key exists on any server. Keys K1 and K2 are published on purpose; the ML-DSA-87 half of the agent account is not.
- Tests never call paid APIs: model answers used in tests are recorded fixtures (`packages/agent/fixtures/plans.json`), recorded once on purpose.
- Every claim of "done" in the plan has a test or a transaction behind it; items that are not proven are listed as unproven in `THREAT_MODEL.md` and `LIMITS.md`.
- Secrets stay in `.secrets/` (git-ignored) and Vercel environment variables; CI runs gitleaks and `pnpm audit`.
