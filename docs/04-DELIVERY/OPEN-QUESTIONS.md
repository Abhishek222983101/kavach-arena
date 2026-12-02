---
doc: open-questions
last_updated: 2026-12-02
---
# Open questions
| # | Question | Blocks | How to close | Status |
|---|---|---|---|---|
| Q1 | Does SDK 0.14 `linkAuthenticatorMsgs` carry the possession proof correctly (the docs said 0.13 / adapter 0.5 could not)? | P1.4 | spike S1 | closed (D-S1) |
| Q2 | Does a failed `MsgExecuteEVM` show as `abstractaccount_execution_failed` in a code-0 transaction on the testnet today? | P3.4 classify | spike S2 | closed (D-S2) |
| Q3 | Can a linked key with `amm` permission swap? | P1.6 / PR-13 | spike S3 | closed (D-S3) |
| Q4 | Does a QoreSign ML-DSA-87 message signature verify under `pqcVerify` over the same bytes? Can QoreX `signArbitrary` produce it? | P2.1 mandate format | spike S4 | closed (D-S4; QoreX browser signing still to confirm in P7) |
| Q5 | How to get fUSD to the owner (fest faucet, once per 24 h; API or dashboard only?) | P2.4 funding | check the dashboard faucet; else the owner claims | closed: the owner gets fUSD by swapping on AMM pool 2 (D-S3) |
| Q6 | Neon free-plan region list (closest to India) | P0.4 | `neonctl regions` | closed: Neon project created in aws-ap-southeast-1 |
| Q7 | Groq free-tier rate limits per model | P4 | read the `x-ratelimit-*` headers on the first call | closed 2 Dec: 1,000 requests and 8,000 tokens per minute per key per model (same for gpt-oss-120b, qwen3.8-27b, gpt-oss-20b). A talk call is about 1-1.5k tokens, so two keys sustain roughly 10-16 calls per minute: enough for the 300/day budget, tight under a burst (clients get a clear retry message) |
| Q8 | The custodykit Go API surface for verifying a hybrid transaction | P8.4 | `go doc` after `go get` | closed: `custodykit.VerifyTx(VerifyTxArgs{TxBytes, ChainID, AccountNumber, ClassicalPublicKey, ClassicalKeyType, PqPublicKey, SignBytesVersion})`; registrations use `qoresign.VerifyProofOfPossession` |
| Q9 | The first request after a production deploy returned a 500 once, then every request succeeded | P8.7 | watch `/api/health` on cold starts | probable cause fixed: functions now allow 60 s (default 10 s was too short for a cold start plus DB plus chain) and `ctx()` no longer caches a failed build. Not reproduced since; keep watching |
