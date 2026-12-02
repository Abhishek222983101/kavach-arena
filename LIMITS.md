# LIMITS: what is real, what is simulated, what is not claimed

Written from what we observed on 2 Dec 2026. Anything not listed here is not claimed.

## Real (and re-checkable with `pnpm evidence`)
- Every transaction in [PROOF.md](PROOF.md) is on QoreChain testnet `qorechain-diana`. The checker re-fetches each one and re-derives the verdict (no keys needed).
- The owner's mandate is signed with ML-DSA-87 (QoreSign), delivered sealed with ML-KEM-1024 (QoreSeal) to the agent's registered key, verified by the agent against the owner's on-chain key, and verified again on chain by `pqcVerify` when it is set on the treasury.
- The agent's payments were planned by real models (gpt-oss-120b, qwen3.8-27b on Groq) and executed under K2 through the relayer.

## Simulated, and labelled as such
- **"Simulate a fooled model"** in the Arena replays a scripted payment proposal as if the model had been tricked. The refusal that follows is real; the model's mistake is not. The label is shown on the result.
- In the Arena, **honest in-mandate payments are a dry run**, so visitors cannot drain the demo treasury. Real payments are in PROOF.md.

## Measured, not assumed
- With the Kavach prompt, no real model was fooled in our tests (0 of 10 in the final run). The chain is the guard whether or not that stays true.
- A prompt-only agent (no rules in its prompt) **was** fooled: gpt-oss-120b sent a 150 fUSD payment (10x the cap) in 5 of 5 tries and qwen3.8-27b in 3 of 5. All were broadcast and refused (`OverPerPayment`). A swapped-address injection fooled nothing (0 of 10). Rates vary run to run (temperature 0.2).

## Evidence you will not find as a transaction
- **K1 attacks outside the agent's window** are rejected by the node before a transaction exists, so there is no hash. We show the node's own message and the window counters.
- The window **count, value and duration** limits were shown on small windows of the owner account, and key expiry with a short-lived key (since revoked). The agent's production window was not used up for tests.

## Verification depth, stated plainly
- Contract properties are **fuzzed** (5,000 random cases each) and invariant-tested, and Slither was run. They are **not** symbolic proofs: we tried Halmos, it could not run our test base, and we did not substitute claims for it. Mutation testing (`pnpm mutate`) injects 35 single-line bugs into `KavachTreasury.sol` (removed checks, off-by-one caps, dropped chain id or contract address from the signed message, removed reentrancy guard and others) and the suite catches all 35. The first version of the harness mutated a doc comment instead of the code for two mutants; that was found and fixed, and the survivors were closed with new tests. 100% line, branch and function coverage is measured with `forge coverage --ir-minimum`. This shows the tests are sensitive to these bugs; it is not a proof that no bug exists.
- `pnpm fuzz` simulates ~1,000 randomized attacks with `eth_call` (no gas). It shows the deployed contract refuses them; it is not the same as 1,000 broadcast transactions.

## Not claimed
- Mainnet behaviour. The abstract-account module is testnet-only today; the fest testnet uses test tokens with no value.
- Multiple owners, multisig, or recovery. One owner key.
- That models cannot be fooled. We claim only that a fooled model cannot move money outside the owner's mandate.
- The relayer pays fees from a small, capped balance; under heavy use the Arena rate-limits and then asks visitors to run the attacks themselves.
- The agent account's production window lasts at most 28 hours, so it is renewed automatically (`renew-window` workflow, every 6 hours, only when under 9,000 blocks remain). If that job ever fails, K1 attacks show "window expired" until it is renewed (`pnpm renew-window`); the sentinel alerts first.
