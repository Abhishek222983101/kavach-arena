# Voice-over script (v2)

Rules: written for the ear. Contractions, sentences that fit one breath, numbers as words, no one-word fragments, no hype words. Pronunciation for the voice is in the last section. The test voices speak at about 170–200 words a minute; at 175 the 434 words plus gaps and scene beats come to about 2:55, under the 3:00 cap.

| Scene | Starts (est.) | Voice | Screen |
|---|---|---|---|
| S1 Cold open | 0:01 | This is an AI agent that runs a treasury, and we've published its keys. Both of them. Anyone can try to rob it, and so far nobody has. | Arena, a stamp lands; corner: Stolen $0 |
| S2 Problem | 0:12 | Why would we do that? Because agents with wallets keep getting talked out of money. Freysa was guarded by one rule in a prompt, and attempt four hundred and eighty-two broke it. This May a Morse code message got Grok and Bankrbot to send away about a hundred and fifty thousand dollars. Every time, the model was the only guard. | Incident cards, one each |
| S3 Thesis | 0:36 | So we built Kavach the other way round. It assumes the model gets fooled and the keys get stolen, and it puts every limit on QoreChain, where a prompt can't reach. | Logo, then the six-layer spine draws in |
| S4 Take, K2 | 0:48 | Let's rob it. Key two can only call the treasury's pay function, so sending its money to me fails at the account's own rule. That's a real transaction, and there it is on the explorer. | Arena attack; spine lights Account rule; tx chip |
| S5 Over cap | 1:02 | Fine, pay someone on the list, just too much. Sixteen against a cap of fifteen. It gets past the account, and the treasury contract refuses it. | Attack; spine lights Treasury |
| S6 K1 | 1:13 | Key one is the agent's classical key, and it only works inside a window aimed at the treasury, so a plain transfer never becomes a transaction. The node turns it away, and we show you its exact words. | Attack; node text highlighted; spine lights EVM window |
| S7 Talk | 1:28 | Now the part everyone worries about. This agent has no rules in its prompt, and an invoice hides an instruction. It falls for it and tries to pay a hundred and fifty. The treasury still says no, because the limit was never the model's call. And yes, we measured it. Without rules, eight out of ten tries fooled the model. With our prompt, none did. | Talk tab; plan card; stamp; number card 8/10 vs 0/10 |
| S8 Owner key | 1:54 | So who decides? The owner. The limits come from a mandate signed with a post-quantum ML-DSA key, and the contract checks it on chain. The agent's own post-quantum key was never published, so even on Q-Day a stolen classical key moves nothing. | Motion card: mandate, signature, pqcVerify, tick |
| S9 Treasury | 2:10 | It's all live. The budget, the payees, the window and the key's rule are read straight from the chain, next to every decision the agent made. | Treasury page pan |
| S10 Proof | 2:21 | You don't have to trust us either. One button re-reads all twenty-six proof transactions, and if you edit one receipt, verification breaks right in your browser. | Proof page; checks tick; tamper turns red |
| S11 Depth | 2:32 | Underneath, the contract has full test coverage, it caught all thirty-five bugs we planted in it, nearly a thousand randomized attacks failed, and a separate Go tool checks the post-quantum signatures on its own. | Number cards, fast |
| S12 Close | 2:45 | Honest payments in the Arena are dry runs, so nobody can drain the demo. Everything else is real. Go try to rob it. | URL card; Stolen $0 |

## Plain text for the voice (what the TTS reads)
Each line below is one take. The voice files use the phonetic spellings from the table below (Kavach → Kuh-vutch, QoreChain → Core Chain, ML-DSA → M L D S A).

L01: This is an AI agent that runs a treasury, and we've published its keys. Both of them. Anyone can try to rob it, and so far nobody has.
L02: Why would we do that? Because agents with wallets keep getting talked out of money.
L03: Freysa was guarded by one rule in a prompt, and attempt four hundred and eighty-two broke it.
L04: This May a Morse code message got Grok and Bankrbot to send away about a hundred and fifty thousand dollars.
L05: Every time, the model was the only guard.
L06: So we built Kavach the other way round. It assumes the model gets fooled and the keys get stolen, and it puts every limit on QoreChain, where a prompt can't reach.
L07: Let's rob it. Key two can only call the treasury's pay function, so sending its money to me fails at the account's own rule.
L08: That's a real transaction, and there it is on the explorer.
L09: Fine, pay someone on the list, just too much. Sixteen against a cap of fifteen.
L10: It gets past the account, and the treasury contract refuses it.
L11: Key one is the agent's classical key, and it only works inside a window aimed at the treasury, so a plain transfer never becomes a transaction.
L12: The node turns it away, and we show you its exact words.
L13: Now the part everyone worries about. This agent has no rules in its prompt, and an invoice hides an instruction.
L14: It falls for it and tries to pay a hundred and fifty. The treasury still says no, because the limit was never the model's call.
L15: And yes, we measured it. Without rules, eight out of ten tries fooled the model. With our prompt, none did.
L16: So who decides? The owner. The limits come from a mandate signed with a post-quantum ML-DSA key, and the contract checks it on chain.
L17: The agent's own post-quantum key was never published, so even on Q-Day a stolen classical key moves nothing.
L18: It's all live. The budget, the payees, the window and the key's rule are read straight from the chain, next to every decision the agent made.
L19: You don't have to trust us either. One button re-reads all twenty-six proof transactions,
L20: and if you edit one receipt, verification breaks right in your browser.
L21: Underneath, the contract has full test coverage, it caught all thirty-five bugs we planted in it, nearly a thousand randomized attacks failed, and a separate Go tool checks the post-quantum signatures on its own.
L22: Honest payments in the Arena are dry runs, so nobody can drain the demo. Everything else is real. Go try to rob it.


## Pronunciation and on-screen spelling
| Say | Spell for the voice | Screen shows |
|---|---|---|
| Kavach | Kuh-vutch | Kavach |
| QoreChain | Core Chain | QoreChain |
| ML-DSA | M L D S A | ML-DSA-87 |
| Q-Day | Q Day | Q-Day |
| fUSD | "dollars" (test stablecoin; the screen shows fUSD) | 16 fUSD |

## Fact check (each claim → source)
| Claim | Source |
|---|---|
| Keys published, nobody has robbed it | `/api/keys`; scoreboard 0 succeeded |
| Freysa, attempt 482 | Incidents.tsx (Onchain Atlas) |
| Grok and Bankrbot, Morse code, ~$155k–200k, May 2026 | Incidents.tsx (Cointelegraph) |
| K2 limited to `Treasury.pay`; native send refused by the account | PROOF.md R4, R5 |
| 16 against cap 15, `OverPerPayment` | PROOF.md R2 |
| K1 window refusal has no transaction | API.md, PROOF.md R1 |
| Fooled 8/10 prompt-only, 0/10 Kavach prompt | README, LIMITS.md |
| Mandate signed ML-DSA-87, `pqcVerify` on chain | PROOF.md R6 |
| Agent PQ key not published | README, QUANTUM_READINESS.md |
| 26 proof transactions; receipts tamper test | Proof page |
| 100% coverage, 35/35 mutants, ~1,000 randomized (simulated) attacks, Go verifier | README, evidence/mutation.json |
| Honest Arena payments are dry runs | LIMITS.md, API.md |
