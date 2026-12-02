---
doc: open-questions
last_updated: 2026-12-02
---
# Open questions
| # | Question | Blocks | How to close | Status |
|---|---|---|---|---|
| Q1 | Does SDK 0.14 `linkAuthenticatorMsgs` carry the possession proof correctly (the docs said 0.13 / adapter 0.5 could not)? | P1.4 | spike S1 | 🧪 open |
| Q2 | Does a failed `MsgExecuteEVM` show as `abstractaccount_execution_failed` in a code-0 transaction on the testnet today? | P3.4 classify | spike S2 | 🧪 open |
| Q3 | Can a linked key with `amm` permission swap? | P1.6 / PR-13 | spike S3 | 🧪 open |
| Q4 | Does a QoreSign ML-DSA-87 message signature verify under `pqcVerify` over the same bytes? Can QoreX `signArbitrary` produce it? | P2.1 mandate format | spike S4 | 🧪 open |
| Q5 | How to get fUSD to the owner (fest faucet, once per 24 h; API or dashboard only?) | P2.4 funding | check the dashboard faucet; else the owner claims | open |
| Q6 | Neon free-plan region list (closest to India) | P0.4 | `neonctl regions` | open |
| Q7 | Groq free-tier rate limits per model | P4 | read the `x-ratelimit-*` headers on the first call | open |
| Q8 | The custodykit Go API surface for verifying a hybrid transaction | P8.4 | `go doc` after `go get` | open |
