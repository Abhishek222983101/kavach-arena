---
doc: current-state
last_updated: 2026-12-02
---
# Current state (real vs mocked)
| Area | State |
|---|---|
| P0 | done: monorepo, UI shell, CI green, Neon, Vercel link, GitHub (private) |
| P1 | done: 6 accounts/keys, funded, PQC + KEM registered, K2 linked, relayer path, scoped window, signature format, AMM swap (D-S1..D-S6) |
| P2 | done: `KavachTreasury` deployed `0xeeea8b99f77e8c516dad68e352db522486516ae6`, funded with 30 fUSD (ERC-20 form); agent account A window live (target = treasury, 200 txs, 20 QOR fee budget, ~24 h, expires block 11164016); K2 rule = `Treasury.pay` only; 33 forge tests incl. 4 invariants, 97.9% line coverage |
| P3 | done: `@kavach/guard` (mandate encode/sign/seal/verify with 9 codes, K2 execute, classifier, receipts, link) 36 tests; golden vector shared with Solidity; live signature test passed |
| Not built yet | P4 agent, P5 backend (DB schema, API, relayer, rate limits), P6 evidence runs (mandate is **not yet set on chain**; payments and refusal transactions not yet run), P7 UI, P8 ops, P9 ship |
| Funds (2 Dec ~18:15 IST) | funder 329.36 · owner 104.46 · agent 59.53 · relayer 119.66 QOR; treasury 30 fUSD |
| Windows | agent window must be renewed before block 11164016 (about 24 h from opening) |
