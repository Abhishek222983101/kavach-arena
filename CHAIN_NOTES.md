# Notes for QoreChain builders

Things we measured on testnet `qorechain-diana` while building Kavach, each with the transaction or the source that shows it. Written so the next team does not pay for the same surprises. Hashes are in [PROOF.md](PROOF.md) unless stated.

| # | What we found | Evidence / how to reproduce |
|---|---|---|
| 1 | A hybrid (secp256k1 + ML-DSA-87) transaction needs about **400,000 gas**. At 200,000 it fails out of gas (code 11). We use gas 400,000 and a 41,000 uqor fee. | `scripts/spike-s1s2.ts`; `evidence/p1.json` |
| 2 | **A failed relayed call is a code-0 transaction.** `MsgExecuteEVM` through a linked key returns success at the Cosmos level; the failure is the `abstractaccount_execution_failed` event. Read the event, not the code. | tx `746EFD3D…`; `packages/guard/src/exec.ts` |
| 3 | The event's `reason` is only "execution reverted: evm transaction execution failed". **The real revert selector is in the transaction's `data`** (`MsgExecuteEVMResponse.ret`): `cba226dd` is `NotInMandate()`. | `parseExecuteEvmResponse`; fixture test on a real transaction |
| 4 | **Native sends from a linked key** fail with code 10, codespace `abstractaccount`: "linked key is not permitted to send". | tx `CD44119F…` |
| 5 | An **EVM window refusal happens at broadcast: no transaction exists**, so there is no hash. The node text says "does not list … as an allowed recipient". | `evidence/p6.json` attack-k1_*; node text recorded verbatim |
| 6 | The SDK's window classifier labels a **target refusal as "exhausted"**. We classify by the message text instead. | `classifyWindowText` |
| 7 | A **scoped window refuses contract creation**. Deploy with an unscoped window, then open the scoped one. | `scripts/deploy.ts` |
| 8 | The window's `maxValue` counts **fees as well as value**: a 100 uqor budget refuses a transaction that needs 15,300 uqor. The refusal text tells you remaining blocks, transactions and uqor. | `limit-window-value` |
| 9 | **`allowed_evm_calls` takes `0xTarget/0xSelector` pairs.** With only `Treasury.pay` listed, a direct fUSD `transfer` and another function on the treasury itself are both refused by the rule (the chain names the call as not allowed). The rule also caps value per call (`per-tx limit … exceeded`). Who gets paid is decided by the treasury contract, not by the rule. | txs `4B442619…`, `628C5087…`, `C2ED14C0…` |
| 10 | **Every account must register its ML-DSA-87 key first**, with a proof of possession, before it can send hybrid transactions. Registration itself is classically signed and carries the proof instead of a hybrid layer. | `tools/verify-go` (checks both) |
| 11 | **fUSD has two forms**: a bank coin (`erc20:0x97143B…`, what the AMM and faucet pay) and an ERC-20. Move between them with `MsgConvertCoin` (`/cosmos.evm.erc20.v1.MsgConvertCoin`), which is not in the SDK registry. A plain ERC-20 `transfer` from an account that holds only the bank coin reverts. | `packages/core/src/erc20.ts` |
| 12 | The agent's **ML-DSA-87 key is derived from the mnemonic and the address**, not from the classical private key. Publishing the classical key does not publish the post-quantum one, which is what makes "publish K1" safe. | SDK `derivePqcCanonical`; attack `k1_native_classical` |
| 13 | `pqcVerify` verifies the QoreSign message `"qorechain-msg-v1\|<chain>\|" ‖ data` when the contract rebuilds the same prefix; one signature verifies off chain and in the contract. | `contracts/src/KavachTreasury.sol`; shared test vector |
| 14 | The testnet REST has **no CORS** and rate-limits: browsers cannot call it, so re-checks go through a server route that only accepts known hashes. | `/api/proof/check` |
| 15 | Local Node needs `NODE_OPTIONS="--dns-result-order=ipv4first --no-network-family-autoselection"` to reach `qore.host`. | `README.md` |
| 16 | On Vercel, **bundle** the SDK's dependencies: `@cosmjs/crypto` `require()`s the ESM-only `@noble/hashes/argon2`, which the Lambda runtime refuses (`ERR_REQUIRE_ESM`). | D-B21 |
