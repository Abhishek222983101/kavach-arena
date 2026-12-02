# Every shipped feature and where the film shows it

| # | Feature (shipped, live) | Shown how | Scene |
|---|---|---|---|
| F1 | Published keys K1 (classical secp256k1) and K2 (linked ed25519) | Arena "published keys" panel; keys blur-reveal | S1, S4 |
| F2 | 11 real attacks (6 with K2, 5 with K1), each a real testnet attempt | Three attacks run on camera; the list scrolls past | S4–S6 |
| F3 | Refusal path: layer, code, transaction | The spine overlay, lit per attack | S4–S8 |
| F4 | K2 smart-account spending rule (only `Treasury.pay`, 1 uqor) | Refusal on "Send its QOR to me"; rule JSON on Treasury | S4, S9 |
| F5 | Treasury mandate caps (payees, per-payment, daily, budget) | `OverPerPayment` stamp | S5, S7 |
| F6 | Scoped EVM window (target = treasury only) | K1 refused at the node, no transaction | S6 |
| F7 | Real models (gpt-oss-120b and others), prompt-only vs Kavach prompt | Talk tab, injected invoice, model fooled | S7 |
| F8 | Off-chain clamp (switchable) | Shown switched off on purpose | S7 |
| F9 | Owner ML-DSA-87 mandates (QoreSign), sealed with ML-KEM-1024 (QoreSeal), verified by `pqcVerify` | Motion card: signature → contract → tick | S8 |
| F10 | The account's post-quantum key is not published (Q-Day) | One line plus the "Spend natively with K1 alone" refusal | S8 |
| F11 | Live Treasury page (balances, mandate, window, rule, decisions) | Screen pan | S9 |
| F12 | Signed receipt chain (SHA-256 links plus ML-DSA-87) | Proof page: verify, then tamper → fails | S10 |
| F13 | 26 proof transactions re-checked live | Proof page button | S10 |
| F14 | Scoreboard (attempts, refused, $0 stolen) | Corner counter plus scoreboard shot | S1, S11 |
| F15 | Measured fooled rates (8/10 prompt-only, 0/10 Kavach prompt) | Number card | S7 |
| F16 | Contract: 100% coverage, 35/35 mutants caught, 49 tests | Number cards | S11 |
| F17 | ~1,000 randomized attacks (simulated against the live contract) | Number card | S11 |
| F18 | Independent Go verifier (custody kit) | Terminal snippet | S11 |
| F19 | MCP server (read-only tools) | Terminal snippet | S11 |
| F20 | Ops: sentinel, treasurer (paid real invoices), Telegram alerts, window auto-renew | Small chips | S11 |

Not shown, on purpose (time): the Go code itself, CI, the threat model. They are linked from the end card ("everything is in the repo").
