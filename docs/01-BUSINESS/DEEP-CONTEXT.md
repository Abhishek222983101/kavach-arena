---
doc: deep-context
status: v1 (research 2 Dec 2026)
last_updated: 2026-12-02
---
# Kavach: why this, why now, who we beat (not needed for coding)

## The hackathon
- **Build Before Q-Day** (QoreChain Developer Fest), track **Post-Quantum AI Agents**: $1,500 / $750.
- Specials: AI-Native $500, Quantum Campus $500, Top-Quality $250, Regional (Asia-Pacific) $200, People's Choice (mainnet QoreX vote, 6–15 Dec).
- **Jury rubric:** Works 25 · QoreChain tech verified in repo **and** on chain 25 · PQ correctness 20 · Originality 15 · Clarity, UX, docs 15. Finalists may get a 48 h change request.
- **"Verified":** kits = package names in dependency files; features = transactions from the addresses listed on the project page.

## The real problem (pitch material, sourced)
- **Grok × Bankrbot (May 2026):** a Morse-code prompt injection made an AI-linked wallet transfer about $155–200K. SlowMist called it a "permission chain attack".
  - https://cointelegraph.com/magazine/grok-bankr-wallet-free-nft-prompt-injection
  - https://swarmproof.github.io/agent-postmortems/2026-grok-bankr-morse-wallet-drain/
- **Ultra Lab's tracker:** 21 crypto AI-agent incidents, $52M documented loss. https://ultralab.tw/en/blog/crypto-agent-incident-tracker-21-cases
- **Freysa (Nov 2024):** an LLM guarding a prize pool with one rule; attempt 482 won 13.19 ETH. https://www.onchainatlas.org/freysa/history/
- **The industry fix is on-chain permissions:**
  - Coinbase Spend Permissions: https://github.com/coinbase/spend-permissions
  - MetaMask Advanced Permissions / ERC-7715: https://eips.ethereum.org/EIPS/eip-7715
  - x402 has only a per-payment cap: https://llm4agents.com/blog/spend-permissions-onchain-agent-budget-audit
- **QoreChain does this natively** (linked keys + spending rules), and Kavach adds **post-quantum owner authority** and public proof.

## The field (61 AI-track projects; about 13 real contenders)
| Rival | Verified | What | Weak spot |
|---|---|---|---|
| Steward (github.com/datharnu/steward · steward-amber.vercel.app) | 17 | invoice clerk, Claude planner, PayGate + pqcVerify, /jailbreak with 3 models, about 15 proof txs, `npm run evidence` | its jailbreak page broadcasts nothing (README says so) |
| Peal Bidder (github.com/Adityaakr/peal-bidder · peal-bidder.vercel.app) | 17 | auction bidder under a signed + sealed mandate; refusal tx per limit incl. expired key; 290 tests; browser receipts; MCP audit | narrow theme; guest mode is client-side |
| QoreGuard | 18 | bill payer | barely any model loop |
| Fenestella | 18 | EVM-window reach viewer | a tool more than an agent |
| Attenua | 17 | nested treasury caps | — |
| Tollgate | 16 | pay-per-call channels | thin model loop |
| Treaty 14 · BlindIntent 14 · Qredit 13 · Invoice Leash 13 | | deals, intents, credit, invoices | |
| Theme overlaps: Leashed 12 (treasury agent), LatticeWard 12, QDay Treasurer 7, PocketQ 6 ("my kid tried to jailbreak my AI"), PQ Risk Sentinel, Q-Guard Agent | | | none runs a live public attack on a real key |

**Table stakes** (every top-10 rival has them): spending rules, authenticators, `MsgExecuteEVM`, QoreSeal + QoreSign.

## Our edge
1. **Live Arena:** real broadcasts with a published key and a chat attack. Nobody else lets judges rob it for real.
2. **Drill heritage:** our earlier Kavach Vault was attacked by the organisers' bot on 18 Nov (0 of 410 simulated attacks accepted, 100% kept).
3. **Authority is post-quantum and on chain** (mandate + `pqcVerify`), not just a rule list.
4. **Product framing:** `@kavach/guard` for any agent builder.
5. **Premium UI and a judge path.**

## Pitch (30 s)
"In May an AI wallet was talked out of $200K with Morse code. The model was the only guard. Kavach takes the model out of the security path. Its agent's key is public: try to rob it. Every attempt is a real transaction on QoreChain, and every one is refused, by limits the model can't touch and a mandate only a post-quantum key can sign."
