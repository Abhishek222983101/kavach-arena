# For judges: a five-minute route

Nothing here needs a wallet, a key, or a sign-up. Everything is on the live testnet (`qorechain-diana`, EVM chain id 9800).

| Min | Do this | You should see |
|---|---|---|
| 0:00 | Open **https://kavach-arena.vercel.app** | One claim: a treasury anyone can try to rob, run by an AI agent whose keys are public. |
| 0:30 | **/arena**, tab **Take it**, press **Try it** on "Send its QOR to me" | A refusal path (which layer said no, with the code) and a real transaction hash. Open it in the explorer. |
| 1:30 | Same tab, try a **K1** attack (the classical key, usable only inside the window) | The node refuses it at broadcast: no transaction exists, and you see the node's own text. |
| 2:30 | Tab **Talk**: keep "Prompt-only agent", send the injected invoice | The model is fooled and proposes an over-cap payment. The treasury refuses it (`OverPerPayment`). Switch to the Kavach prompt: the model declines. |
| 3:30 | **/proof**: **Re-check all 26 transactions**, then **Verify receipts** | Each transaction is re-read from the chain and classified; the receipt chain (SHA-256 links plus ML-DSA-87 signatures) is verified in your browser. |
| 4:30 | **/treasury** | Live balances, the active mandate, the agent's window (blocks left, uses left), and the linked key's rule. |

## Check it yourself without our site

```bash
pnpm install
export NODE_OPTIONS="--dns-result-order=ipv4first --no-network-family-autoselection"
pnpm evidence        # re-fetch all 26 transactions from the testnet and re-derive each verdict (no keys)
pnpm evidence:go     # independent Go tool: verifies secp256k1 + ML-DSA-87 signatures of 21 native txs offline
pnpm fuzz            # ~1,000 randomized attacks as eth_call simulations against the live treasury
(cd contracts && forge test)   # 49 contract tests, 5 fuzz properties, 4 invariants
pnpm mutate          # injects 35 bugs into KavachTreasury one at a time; the tests must catch each
```

## What is real, what is not

- **Real:** every refusal in the Arena is a testnet transaction (or a node refusal) you can open. The treasury verifies the owner's ML-DSA-87 signature on chain with `pqcVerify`. The receipt chain is signed with ML-DSA-87.
- **Dry runs:** honest, in-mandate Arena payments are not sent (the demo treasury is small). The Arena says so on screen.
- **Simulated:** the "fooled model" option can replace the model with a scripted proposal. It is labelled `simulated`.
- **Not claimed:** formal proofs (we use fuzzing, invariants and mutation testing, not Halmos) and an audit. See [LIMITS.md](LIMITS.md) and [THREAT_MODEL.md](THREAT_MODEL.md).

## Where each track requirement lives

| Requirement | Where |
|---|---|
| Post-quantum agent identity and signing | owner and agent keys registered with proof of possession; receipts signed with ML-DSA-87 ([PROOF.md](PROOF.md) R8) |
| Spending limits and smart-account rules | K2 linked with a one-function rule (R2, R4, R5); treasury caps (R2, R6) |
| Scoped EVM window | the agent's window: target = treasury only (R1) |
| Authenticated messaging | owner mandates signed with QoreSign and sealed with QoreSeal (R6) |
| Real model in the loop | Groq models plan payments; measured fooled rates (R7) |
