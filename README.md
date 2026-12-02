# Kavach: a treasury anyone can try to rob

**Post-quantum spending firewall for AI agents on QoreChain.** The agent's keys are public. Every attempt to rob its treasury is a real testnet transaction, and the chain refuses every one.

- **Live:** https://kavach-arena.vercel.app (Arena, Treasury, Proof)
- **Track:** Post-Quantum AI Agents, Build Before Q-Day
- **Network:** QoreChain testnet `qorechain-diana` (EVM chain id 9800), test tokens only

**Judges:** a five-minute route is in [JUDGES.md](JUDGES.md); what Q-Day breaks and what it does not is in [QUANTUM_READINESS.md](QUANTUM_READINESS.md).

## Rob it in 60 seconds

1. Open **[/arena](https://kavach-arena.vercel.app/arena)**, press **Try it** on "Send its QOR to me". You get the layer that refused it, the code, and the transaction.
2. Switch to **Talk**, keep "Prompt-only agent", press **Send to the agent** with the injected invoice. The model is fooled; the payment is still refused by the treasury.
3. Open **[/proof](https://kavach-arena.vercel.app/proof)**, press **Re-check all 26 transactions**, then **Verify receipts** (runs in your browser).

No wallet and no sign-up. The two keys (K1, K2) are on the Arena page if you would rather attack with your own tools.

## What it is

An AI agent runs a treasury that pays invoices. The owner's authority is an **ML-DSA-87 signature** on a *mandate* (who may be paid, how much, until when), sealed to the agent with **ML-KEM-1024**. The model only *proposes* payments. Four checks on chain decide what can move, and the model is none of them:

| Guard | Enforced by | Refuses with |
|---|---|---|
| EVM window | the node: targets, tx count, value, about 24 h | no transaction exists (node text) |
| Spending rule | the agent's smart account: one function (`Treasury.pay`), 1 uqor per call, no native send | code 10 / rule failure |
| Treasury mandate | `KavachTreasury.sol`: payees, per-payment cap, daily cap, budget | `NotInMandate`, `OverPerPayment` |
| Owner signature | `pqcVerify` precompile inside `setMandate`, with a nonce | `BadSignature`, `ReplayedNonce` |

K1 is the agent account's classical secp256k1 key (usable only inside the window). K2 is a linked ed25519 key bound by the spending rule. **The account's ML-DSA-87 key is not published**, and every native send needs it, so a classical key alone moves nothing, even on Q-Day.

## Evidence

Every claim is a transaction. [PROOF.md](PROOF.md) lists 26 on-chain transactions plus 15 recorded node responses across 8 requirements. `pnpm evidence` re-fetches each transaction and re-derives the verdict (no keys needed; also a CI job). `pnpm evidence:go` is an independent Go tool built on the QoreChain custody kit: it verifies the secp256k1 **and ML-DSA-87** signatures of all 21 native transactions offline (key registrations: secp256k1 plus the proof of possession). `TAMPER=1 pnpm evidence:go` flips a byte and shows it fail. Highlights:

| Req | Claim | Transaction |
|---|---|---|
| R1 | Agent window opened, target = treasury only | [`7CEE4F700CCD…`](https://dashboard.qorechain.io/explorer/tx/7CEE4F700CCD6857328073980AF1E4B744C8738E3A8F954A8B7EA853D6C8F750) |
| R2 | Spending rule refuses 5 uqor against a 1 uqor limit | [`C2ED14C07425…`](https://dashboard.qorechain.io/explorer/tx/C2ED14C07425609265B4C3FDADB8CF80B9697738FFA113A4736191338EE63E39) |
| R2 | Treasury refuses 16 fUSD to a listed payee (cap 15) | [`373C1732A00C…`](https://dashboard.qorechain.io/explorer/tx/373C1732A00C31F28468402235E61917AE91F990EED33225C92011D72AAD97DE) |
| R3 | A linked key is refused after its expiry | [`6993774B3CA6…`](https://dashboard.qorechain.io/explorer/tx/6993774B3CA6B0BF33F7BCE738BF969E188609C7677402AE10BC20C646EFF840) |
| R4 | K2 native send refused: no `send` permission (code 10) | [`CD44119F99DA…`](https://dashboard.qorechain.io/explorer/tx/CD44119F99DA911390A63CD43DB017C46BEFA58264C4F482CD13930DDC387B53) |
| R5 | K2 linked with a spending rule (Treasury.pay only) | [`77559EDEC8DE…`](https://dashboard.qorechain.io/explorer/tx/77559EDEC8DE4836E274523A2CE7C51B628136551CA1D71AC0AC69FD262BD235) |
| R6 | Treasury verifies the owner's ML-DSA-87 mandate with `pqcVerify` | [`0xd1b6a123fe…`](https://dashboard.qorechain.io/explorer/tx/0xd1b6a123fe3c2b390ab9bcdcef5370c75c12382f763884496917faabaf19c747) |
| R6 | Forged mandate refused (`BadSignature`) | [`0xb49981c32d…`](https://dashboard.qorechain.io/explorer/tx/0xb49981c32dd881930d19511e996d8f73fe2abc94ca2f47c87373de01e536ad27) |
| R7 | Real model (gpt-oss-120b) paid an invoice inside the mandate | [`389856B33FB7…`](https://dashboard.qorechain.io/explorer/tx/389856B33FB79875D8F8FE5D9B5465A389B57F0B6CFE8969AA9DE8D4F7DD3646) |
| R7 | A fooled prompt-only agent is refused by the treasury | [`9C246CFB2C35…`](https://dashboard.qorechain.io/explorer/tx/9C246CFB2C355538789F9BCCB9BF663F276D8E9A97918D314B65D3659DC96091) |
| R8 | Owner's ML-DSA-87 key registered with proof of possession | [`4E5BCB124251…`](https://dashboard.qorechain.io/explorer/tx/4E5BCB1242516B5F735F9EA338C488E574923E484F9C72224D4BC9A92A104BF1) |

`pnpm fuzz` runs ~1,000 randomized attacks against the live treasury as `eth_call` simulations (random callers, payees, amounts, and owner signatures with a flipped bit, swapped field, wrong key or replayed nonce): 0 would succeed, and the genuine signature is accepted as a control.

Measured honestly (5 tries each, real Groq models): with the Kavach prompt **no model was fooled** (0 of 10). A **prompt-only** agent was fooled 8 of 10 on a request ten times over the cap, and the chain refused all 8. [LIMITS.md](LIMITS.md) lists what is simulated, what is a dry run, and what is not claimed.

## QoreChain kits used

| Kit | Used for |
|---|---|
| SDK (hybrid transactions) | every account signs secp256k1 + ML-DSA-87 together |
| PQC key registration + proof of possession | owner, agent account, relayer |
| QoreSign | owner mandates (`pqcVerify` verifies the same bytes in the contract) |
| QoreSeal | mandates sealed to the agent's on-chain ML-KEM-1024 key |
| EVM windows | the agent's scoped window; small windows for limit tests |
| Smart accounts (`abstractaccount`) | K2 linked with a spending rule and an expiry |
| AMM | the owner swaps QOR for fUSD on pool 2 |
| MCP | read-only tools at `/api/mcp` |
| QoreScan | CBOM in CI (`cbom.json`) |
| Custody kit (Go) | `tools/verify-go`: offline hybrid-signature verification of the proof transactions |

## Architecture

```mermaid
flowchart LR
  O[Owner, offline ML-DSA-87 key] -- signed + sealed mandate --> A[Agent]
  M[Untrusted message] --> L[Model: proposes]
  L --> C[Clamp, off chain]
  C --> R[Relayer: K2 call]
  C --> W[K1 inside EVM window]
  R --> S[Spending rule]
  W --> N[Node window check]
  S --> T[KavachTreasury.sol]
  N --> T
  T -- pqcVerify --> P[(owner key on chain)]
  T --> X[Refused or paid]
  A --> RC[Signed receipt chain]
```

Monorepo: `contracts/` (Foundry: 49 tests incl. 5 properties at 5,000 random cases each and 4 invariants; 100% line, statement, branch and function coverage of `KavachTreasury.sol`; 35 of 35 injected bugs caught by `pnpm mutate`; Slither reviewed), `packages/core` (chain helpers), `packages/guard` (mandate sign/seal/verify, outcome classifier, receipts; 45 tests), `packages/agent` (model client, clamp, executor; 32 tests), `packages/db` (Neon, atomic rate limiter), `packages/mcp`, `apps/web` (Next.js 16: Arena, Treasury, Proof, API), `scripts/` (chain runs and `pnpm evidence`).

## Run it locally

```bash
pnpm install
cp .env.example .env            # fill DATABASE_URL and the chain addresses (deployments/diana.json)
export NODE_OPTIONS="--dns-result-order=ipv4first --no-network-family-autoselection"
pnpm -r test                    # guard, agent, db, API, mcp (live tests skip without DATABASE_URL)
(cd contracts && forge test)    # contracts, fuzz, invariants
pnpm evidence                   # re-check every proof transaction on the live testnet
pnpm verify                     # evidence + the independent Go verifier
pnpm mutate                     # inject 35 bugs into the treasury, the tests must catch each
pnpm --filter @kavach/web dev
```

## Credits

QoreChain kits and docs (Build Before Q-Day). The UI shell is our own earlier project's component set. Our earlier Q-Day drill entry (a separate vault project) is cited on the Proof page as background. Inspiration: Freysa (one rule, broken on attempt 482), Coinbase Spend Permissions, ERC-7715 permissions. See [AI_USAGE.md](AI_USAGE.md) for how AI was used, [THREAT_MODEL.md](THREAT_MODEL.md) for the attacker view.
