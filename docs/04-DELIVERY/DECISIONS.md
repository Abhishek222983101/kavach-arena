---
doc: decisions
last_updated: 2026-12-02
---
# Decisions (newest first)
| # | Date | Decision | Why | Reversible? |
|---|---|---|---|---|
| D10 | 2 Dec | Receipts signed by a dedicated ML-DSA-87 receipt key on the server | no owner key server-side | yes |
| D9 | 2 Dec | Errors RFC 9457; zod everywhere | production API | no |
| D8 | 2 Dec | UI from our NiryatIQ shell (components untouched, content and tokens new) | proven premium components | no |
| D7 | 2 Dec | Rate limits and budgets in Postgres | fewer services | yes |
| D6 | 2 Dec | Next.js on Vercel + Neon + GitHub Actions cron | free, CLIs ready; Vercel Hobby cron is daily only | no |
| D5 | 2 Dec | Groq models (gpt-oss-120b / qwen3.8-27b / gpt-oss-20b, prompt-guard optional) | cost 0; a weak model for the demo | yes |
| D4 | 2 Dec | Authority = owner ML-DSA-87 mandate verified on chain | the model and the agent key can't widen anything | no |
| D3 | 2 Dec | Two published agent keys on agent account A: K1 (A's secp256k1, only inside A's scoped window → treasury) and K2 (ed25519 linked key, `evm` only, `allowed_evm_calls` = `Treasury.pay`); A's ML-DSA half held by the owner | both track guards (window + spending rules) proven live; least privilege | no |
| D11 | 2 Dec | The track's tx / value / duration / target limits = window `maxTxs` / `maxValue` / `blocks` / `allowedTargets` (`@qorechain/evm` 0.14 types) | found while reviewing docs; previously the window was only used for deploys | no |
| D2 | 2 Dec | New `KavachTreasury` contract; drill vaults untouched | the drill vault's owner is the drill account | no |
| D1 | 2 Dec | Separate repo `kavach-arena`, own Neon and Vercel projects, and a **new project page** (category Post-Quantum AI Agents). The old Kavach Vault project page is **not touched**: it holds the Q-Day Survivor drill entry | separate product; protects the Survivor award | no |

Spike results (P1) go here as D-S1…D-S4 with transaction hashes.
