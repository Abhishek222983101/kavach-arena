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
| D3 | 2 Dec | Agent key: secp256k1 authenticator, permission `evm` only, `allowed_evm_calls` = treasury | least privilege | no |
| D2 | 2 Dec | New `KavachTreasury` contract; drill vaults untouched | the drill vault's owner is the drill account | no |
| D1 | 2 Dec | Separate repo `kavach-arena`, own Neon and Vercel projects; the project page relinks to it | separate product per track | no |

Spike results (P1) go here as D-S1…D-S4 with transaction hashes.
