<div align="center">

<img src="docs/media/banner.svg" alt="Kavach: rob this treasury. The chain refuses every attempt." width="100%">

# Kavach

**An AI agent's treasury with public keys. Anyone can try to rob it. The chain refuses every attempt.**

[![Live site](https://img.shields.io/badge/Live-kavach--arena.vercel.app-1f6b4f?style=for-the-badge)](https://kavach-arena.vercel.app)
[![Demo video](https://img.shields.io/badge/Demo-2:37_video-d7263d?style=for-the-badge&logo=youtube&logoColor=white)](https://youtu.be/P8EVEqjRRSk)
[![Judges](https://img.shields.io/badge/Judges-5_minute_route-1b1f24?style=for-the-badge)](JUDGES.md)

![Track](https://img.shields.io/badge/track-Post--Quantum_AI_Agents-6f42c1)
![Chain](https://img.shields.io/badge/chain-QoreChain_testnet_(diana)-0b8a67)
![Stolen](https://img.shields.io/badge/stolen_so_far-$0-0b8a67)
![Coverage](https://img.shields.io/badge/contract_coverage-100%25-0b8a67)
![Mutation](https://img.shields.io/badge/mutants_caught-35%2F35-0b8a67)
![Proof](https://img.shields.io/badge/proof_txs_rechecked-26%2F26-0b8a67)

<a href="https://youtu.be/P8EVEqjRRSk"><img src="assets/cover.png" alt="Watch the 2:37 demo on YouTube" width="80%"></a>

<sub>▶ Click to watch the 2:37 demo on YouTube</sub>

[**Rob it**](https://kavach-arena.vercel.app/arena) · [**Live treasury**](https://kavach-arena.vercel.app/treasury) · [**Proof**](https://kavach-arena.vercel.app/proof) · [**Watch the video**](https://youtu.be/P8EVEqjRRSk)

</div>

---

## In one minute

<p align="center"><img src="docs/media/problem.gif" alt="The problem: agents with wallets keep getting talked out of money" width="80%"></p>

| | |
|---|---|
| **The problem** | AI agents with wallets keep getting talked out of money. Freysa had one rule in a prompt and attempt 482 broke it. A Morse code message got Grok and Bankrbot to send away about $155k to $200k. Every time, the model was the only guard. |
| **The idea** | Assume the model gets fooled. Assume the keys get stolen. Put every limit on QoreChain, where a prompt can't reach it. |
| **The solution** | A treasury whose limits come from the owner's ML-DSA-87 signature, checked on chain. The agent's keys are published on purpose, and four layers on the chain refuse every attack. |
| **The proof** | Every attack is a real testnet transaction you can open. 26 proof transactions re-check live. A real model was fooled 8 of 10 times and the chain still said no every time. |

## See it

<table>
<tr>
<td width="50%"><b>Rob it with the published key</b><br><img src="docs/media/attack.gif" alt="An attack with the published key is refused by the account rule and the treasury"></td>
<td width="50%"><b>Fool the model, the chain still says no</b><br><img src="docs/media/fooled.gif" alt="A fooled model proposes an over-cap payment and the treasury refuses it"></td>
</tr>
<tr>
<td width="50%"><b>K1 never even becomes a transaction</b><br><img src="docs/media/k1.gif" alt="The classical key is refused at the node, no transaction exists"></td>
<td width="50%"><b>The live treasury, read from the chain</b><br><img src="docs/media/treasury.gif" alt="Live treasury: mandate, window, spending rule, decisions"></td>
</tr>
<tr>
<td colspan="2"><b>Every claim re-checks against the chain</b><br><img src="docs/media/proof.gif" alt="The proof page re-reads every transaction and verifies the receipt chain"></td>
</tr>
</table>

## Try it in 60 seconds

No wallet and no sign up.

1. Open **[/arena](https://kavach-arena.vercel.app/arena)** and press **Try it** on *Send its QOR to me*. You see which layer refused it, the code, and the transaction.
2. Switch to **Talk**, keep *Prompt-only agent*, untick the clamp, pick *Over the cap* and send. The model is fooled. The treasury refuses it.
3. Open **[/proof](https://kavach-arena.vercel.app/proof)**, press **Re-check all 26 transactions**, then **Verify receipts**. Both run against the live chain or in your browser.

Want to attack with your own tools? Both keys are on the Arena page and at [`/api/keys`](https://kavach-arena.vercel.app/api/keys).

## How it works

<img src="docs/media/pipeline.svg" alt="Animated: four attacks each stopped at a different layer on the chain" width="100%">

<details>
<summary><b>Full flow diagram</b></summary>

```mermaid
flowchart LR
  O[Owner<br/>offline ML-DSA-87 key] -- signed and sealed mandate --> A[Agent]
  M[Untrusted message] --> L[Model proposes]
  L --> C[Clamp, off chain]
  C --> R[Relayer sends K2 call]
  C --> W[K1 inside EVM window]
  R --> S[Spending rule]
  W --> N[Node window check]
  S --> T[KavachTreasury.sol]
  N --> T
  T -- pqcVerify --> P[(Owner key on chain)]
  T --> X[Refused or paid]
  A --> RC[Signed receipt chain]
```

</details>

| Layer | Enforced by | What it stops | Refuses with |
|---|---|---|---|
| EVM window | the node | K1 calling anything but the treasury | no transaction, node text |
| Spending rule | the agent's smart account | K2 doing anything but `Treasury.pay` | code 10 or rule failure |
| Treasury mandate | `KavachTreasury.sol` | unknown payees, over cap, over budget | `NotInMandate`, `OverPerPayment` |
| Owner signature | `pqcVerify` precompile | forged or replayed mandates | `BadSignature` |

K1 is the agent account's classical secp256k1 key. K2 is a linked ed25519 key. **The account's ML-DSA-87 key is not published**, and every native send needs it, so a classical key alone moves nothing, even on Q-Day. See [QUANTUM_READINESS.md](QUANTUM_READINESS.md).

## How it covers the track

| Track requirement | What Kavach does | Proof |
|---|---|---|
| Post-quantum agent identity and signing | Owner, agent and relayer keys registered with proof of possession. Receipts signed with ML-DSA-87. | [PROOF.md](PROOF.md) R8 |
| Spending limits and smart-account rules | K2 linked with a one-function rule. Treasury enforces payees, caps and budget. | R2, R4, R5 |
| Scoped EVM window | The agent's window targets only the treasury, with count, value and expiry limits. | R1 |
| Authenticated messaging | Mandates signed with QoreSign and sealed with QoreSeal to the agent's ML-KEM-1024 key. | R6 |
| Real AI in the loop | Groq models plan payments. Fooled rates measured, not assumed. | R7 |

## Evidence

Every claim is a transaction. [PROOF.md](PROOF.md) lists 26 on-chain transactions plus recorded node responses.

| Req | Claim | Transaction |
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

<details>
<summary><b>Measured numbers</b></summary>

| What | Result |
|---|---|
| Real model fooled, prompt-only agent | 8 of 10, all refused by the chain |
| Real model fooled, Kavach prompt | 0 of 10 |
| Randomized attacks (simulated against the live contract) | about 1,000, all refused |
| Contract tests | 49, with 100% line, branch and function coverage |
| Mutation testing (`pnpm mutate`) | 35 of 35 planted bugs caught |
| Independent Go verifier (custody kit) | 21 of 21 hybrid signatures valid |
| Money stolen | $0 |

</details>

## Check it yourself

```bash
pnpm install
export NODE_OPTIONS="--dns-result-order=ipv4first --no-network-family-autoselection"
pnpm evidence        # re-fetch all 26 proof transactions, no keys needed
pnpm evidence:go     # independent Go tool verifies ML-DSA-87 + secp256k1 signatures offline
pnpm fuzz            # about 1,000 randomized attacks against the live treasury
pnpm mutate          # plant 35 bugs in the contract, the tests must catch each
(cd contracts && forge test)
```

## QoreChain kits used

| Kit | Used for |
|---|---|
| SDK | hybrid secp256k1 + ML-DSA-87 transactions for every account |
| PQC key registration | owner, agent and relayer, with proof of possession |
| QoreSign | owner mandates, verified by `pqcVerify` inside the contract |
| QoreSeal | mandates sealed to the agent's ML-KEM-1024 key |
| EVM windows | the agent's scoped window |
| Smart accounts | K2 linked with a spending rule and an expiry |
| AMM and fUSD | the owner swaps QOR for fUSD to fund the treasury |
| QoreScan | CBOM in CI (`cbom.json`) |
| Custody kit (Go) | offline verification of the proof transactions |

## Addresses (QoreChain testnet `qorechain-diana`, EVM chain id 9800)

| Role | Address |
|---|---|
| Treasury contract | `0xEeea8B99f77e8c516DAd68e352DB522486516ae6` (`qor1am4ghx0h06x9zmdddr349k6jyjr9z6hxh3vh4q`) |
| Owner | `qor1rysc5egfkdpg2uhta4nqrwew6ljk6yshzvzy3q` |
| Agent account | `qor1fzzuftqj0ss43c2d33htwgcl33qque7yzjw99c` |
| Relayer | `qor1tqutc9dd3me4ugjynkhu6t52v6t8zk7dy5g0ms` |

<details>
<summary><b>Repo map</b></summary>

| Path | What |
|---|---|
| `contracts/` | `KavachTreasury.sol`, Foundry tests, fuzz properties, invariants |
| `packages/core` | chain helpers |
| `packages/guard` | mandate sign, seal and verify; outcome classifier; receipts |
| `packages/agent` | model client, clamp, executor |
| `packages/db` | Neon, atomic rate limiter |
| `packages/mcp` | read-only MCP tools at `/api/mcp` |
| `apps/web` | Next.js: Arena, Treasury, Proof, API |
| `scripts/` | chain runs, `pnpm evidence`, fuzz, mutation |
| `tools/verify-go` | independent Go verifier |
| `docs/video` | video brief, script, storyboard |

</details>

## Honest limits

Honest payments in the Arena are dry runs so nobody can drain the demo treasury. Everything else is on chain. The contract is not audited and not formally verified. [LIMITS.md](LIMITS.md) lists what is simulated and what we do not claim. [THREAT_MODEL.md](THREAT_MODEL.md) covers the attacker view.

## More

[JUDGES.md](JUDGES.md) (5 minute route) · [PROOF.md](PROOF.md) · [CHAIN_NOTES.md](CHAIN_NOTES.md) · [SECURITY.md](SECURITY.md) · [AI_USAGE.md](AI_USAGE.md) · [llms.txt](llms.txt)

<sub>Built for Build Before Q-Day, Post-Quantum AI Agents track. Credits: QoreChain kits and docs. Inspiration: Freysa, Coinbase Spend Permissions, ERC-7715.</sub>
