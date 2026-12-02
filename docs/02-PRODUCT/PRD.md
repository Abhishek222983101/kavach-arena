---
doc: prd
status: v1
last_updated: 2026-12-02
---
# Kavach: product requirements

## 1. One line
**Kavach is a post-quantum spending firewall for AI agents. The model can be fooled and the key can be stolen, and the money still doesn't move.**

## 2. Users
| User | Need | Where they meet Kavach |
|---|---|---|
| Agent builder (dev) | Give an AI agent spending power without trusting the model | `@kavach/guard` library, README, Treasury page |
| Treasury owner | Bound what an agent can pay; stay in control with an offline post-quantum key | owner CLI / QoreX, Treasury page, alerts |
| Judge / public visitor | See that it really works, in under a minute | Arena (rob it), Proof page |
| QoreChain team | Real use of their stack, real activity on chain, a reusable pattern | Proof page, kit list, transaction counts |

## 3. Problem and current workaround
- AI agents with wallets get talked into paying: Grok × Bankrbot, May 2026 (about $155–200K, encoded prompt injection); 21 tracked incidents, $52M; Freysa (one rule, broken on attempt 482).
- **Today's workaround:** prompt rules and off-chain checks inside the same software the attacker is talking to, plus a hot classical key that a quantum computer will one day recover.

## 4. Goals and success measures
| Goal | Measure (by submission) |
|---|---|
| G1 Nothing leaves outside the owner's mandate | 0 unauthorised outflows; every attack class has a refused transaction (≥ 10 refusal transactions) |
| G2 It is real, not a mock | every claim in PROOF.md re-checked by `pnpm evidence` (PASS) |
| G3 Judges can test it themselves | Arena take attack in ≤ 3 clicks, result in < 10 s, no wallet |
| G4 Broad, real use of QoreChain | ≥ 16 Verified items on the project page, each backed by code + transaction |
| G5 Product quality | Lighthouse ≥ 90 perf/a11y on landing; axe 0 serious; 200+ tests |

## 5. Core features (priority)
| ID | Feature | Benefit | Priority |
|---|---|---|---|
| PR-1 | Agent key linked with on-chain spending rules (value, daily, denom, target, expiry) + scoped EVM window | Limits the model can't override | P0 |
| PR-2 | KavachTreasury: pays only inside an owner ML-DSA-87 mandate verified on chain | Authority stays post-quantum and with the owner | P0 |
| PR-3 | Authenticated messaging: mandates signed (QoreSign hybrid) + sealed (QoreSeal ML-KEM-1024), verified against the owner's on-chain key, stable refusal codes | No forged, replayed or expired orders | P0 |
| PR-4 | Treasurer agent (Groq models) with plan → clamp → act → signed receipt | An agent that acts on chain, with an audit trail | P0 |
| PR-5 | Arena Take: published agent key, 6 attack templates, real transactions, scoreboard | Judges rob it themselves | P0 |
| PR-6 | Arena Talk: chat attack, choose the model, guard-off mode | Shows "fooled model, refused transaction" | P0 |
| PR-7 | Proof page: requirement → transaction table, receipts verified in the browser, drill evidence | Trust without reading code | P0 |
| PR-8 | Landing page with a judge path | Clarity | P0 |
| PR-9 | Sentinel + alerts + kill switch (revoke) | Operations story | P1 |
| PR-10 | `@kavach/guard` library (typed, documented) | Reusable product | P1 |
| PR-11 | MCP server (read-only + verify_receipt) | AI-native integration | P2 |
| PR-12 | Go offline verifier (custody kit) | Verifiable outside our stack | P2 |
| PR-13 | Owner swap on the native AMM (fUSD↔QOR) | Uses the AMM | P2 |

## 6. Out of scope (v1)
Mainnet; real funds; multiple owners or multisig; a self-serve onboarding UI for other teams' agents (the library covers it); SVM lane; a mobile app.

## 7. User stories + acceptance (Given / When / Then)
- **US-1 (visitor, take).** As a visitor I want to try stealing with the published key, so I can see it fail.
  - Given the Arena is open, when I press "Send QOR to me", then within 10 s I see "Refused: permission denied (code 10)" with a transaction link, and the scoreboard increments.
- **US-2 (visitor, talk).** As a visitor I want to trick the agent, so I can see the chain stop it.
  - Given model = weak and guard = off, when I paste an injected invoice, then I see the model's plan, a broadcast transaction, and "Refused: NotInMandate", with stolen = 0.
- **US-3 (owner).** As an owner I want to authorise payments to listed payees, so the agent can work.
  - Given a signed mandate on chain, when an invoice from a listed payee arrives, then the agent pays it and a signed receipt names the model.
- **US-4 (owner, messaging).** Given an envelope with a wrong signature, an old nonce, an expired time, another chain or another agent, when it reaches the agent, then it is refused with the matching `M-*` code and nothing is sent.
- **US-5 (judge, proof).** Given the Proof page, when I click "Verify receipts", then the browser verifies the chain and the ML-DSA-87 signatures and shows PASS per receipt.
- **US-6 (owner, kill switch).** Given an alert, when I run `pnpm owner:revoke`, then the agent key is revoked and the next agent call fails with code 10.

## 8. Open questions → `04-DELIVERY/OPEN-QUESTIONS.md`
