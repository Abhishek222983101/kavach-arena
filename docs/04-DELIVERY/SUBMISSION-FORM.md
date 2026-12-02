# Project page form: paste-ready (Kavach)

## Basics
- **Project name:** Kavach
- **Tagline:** An AI agent's treasury with public keys. Anyone can try to rob it, and the chain refuses every attempt.
- **Category / track:** Post-Quantum AI Agents
- **GitHub:** https://github.com/Abhishek222983101/kavach-arena
- **Demo / live site:** https://kavach-arena.vercel.app
- **Video:** (your YouTube link, Unlisted)
- **Featured image:** /home/arch-nitro/kavach-arena/assets/cover.png

## Testnet addresses (add all four)
- qor1rysc5egfkdpg2uhta4nqrwew6ljk6yshzvzy3q (owner)
- qor1fzzuftqj0ss43c2d33htwgcl33qque7yzjw99c (agent account)
- qor1tqutc9dd3me4ugjynkhu6t52v6t8zk7dy5g0ms (relayer)
- qor1am4ghx0h06x9zmdddr349k6jyjr9z6hxh3vh4q (treasury contract, EVM 0xEeea8B99f77e8c516DAd68e352DB522486516ae6)

## About
Kavach is a treasury for an AI agent that anyone can try to rob.

We published both of the agent's keys on purpose. Open the Arena, pick an attack and press the button. Each attempt is a real transaction on QoreChain testnet. The page shows which layer refused it, the code it returned and the transaction you can open.

The idea is simple. Assume the model gets fooled. Assume the keys get stolen. Then put every limit where neither of them can reach it.

The treasury only pays people the owner approved, within caps the owner set. Those limits come from a mandate signed with the owner's ML-DSA-87 key, and the contract checks that signature on chain with pqcVerify. The agent's second key can only call the treasury's pay function. Its first key only works inside a scoped EVM window that points at the treasury. The agent account's own post quantum key was never published, so a stolen classical key moves nothing, even on Q Day.

We also fooled a real model on purpose. With no rules in its prompt it agreed to an over the cap payment 8 times out of 10, and the treasury refused every one. With our prompt it was fooled 0 times out of 10.

How it covers the track
Post quantum identity and signing: the owner, agent and relayer keys are registered with proof of possession, and every decision the agent makes goes into a receipt chain signed with ML-DSA-87.
Spending limits and smart account rules: the agent's linked key has a spending rule that allows one function and 1 uqor per call. The treasury adds approved payees, a per payment cap, a daily cap and a budget.
Scoped EVM window: the agent's window has one target, the treasury, with a transaction count, a value cap and an expiry.
Authenticated messaging: mandates are signed with QoreSign and sealed to the agent's ML-KEM-1024 key with QoreSeal.

Check it yourself
The Proof page re-reads all 26 proof transactions from the chain with one button and verifies the receipt chain in your browser. In the repo, pnpm evidence does the same with no keys. A separate Go tool built on the QoreChain custody kit checks the hybrid signatures offline. JUDGES.md has a five minute route.

Honest limits
Honest payments in the Arena are dry runs so nobody can drain the demo treasury. Everything else is on chain. LIMITS.md lists what is simulated and what we do not claim.

## How it's made
Contract
KavachTreasury.sol is written in Solidity with Foundry. It has no owner address. Every owner action needs an ML-DSA-87 signature over the chain id, the contract, the action, a nonce and a deadline, and the pqcVerify precompile checks it. 49 tests cover every line and branch, and mutation testing catches all 35 bugs we planted in it.

Chain
We use the QoreChain SDK for hybrid transactions, key registration with proof of possession, scoped EVM windows and smart account linked keys with spending rules. The owner gets fUSD from the AMM and converts it with MsgConvertCoin before funding the treasury.

Agent
Real models on Groq plan payments through strict tool calls. A small clamp checks each plan off chain, but the chain is the real boundary. Every run writes a hash linked receipt signed with ML-DSA-87.

App
Next.js on Vercel with Neon Postgres. The Arena runs attacks through a relayer that pays the fees, with a rate limit per visitor and a daily budget. A read only MCP server at /api/mcp lets any agent check the treasury and the receipts.

Ops
GitHub Actions run CI, a sentinel, a treasurer that pays real invoices under the mandate and a job that renews the agent's window. Alerts go to Telegram.

What was hard
A refusal from a smart account comes back as a transaction with code 0, so we read the real revert from the transaction data. A window refusal never becomes a transaction at all, so we show the node's own words instead. Faucet fUSD arrives as a bank coin and has to be converted before a contract can spend it. CHAIN_NOTES.md lists everything we measured.

## Kits and features to tick
QoreChain SDK · Hybrid ML-DSA-87 transactions · PQC key registration with proof of possession · EVM windows · Smart accounts (spending rules, linked keys) · QoreSign · QoreSeal and the encryption key registry · AMM · Test tokens (fUSD) · MCP · QoreScan
Special awards: AI-Native (AI_USAGE.md is in the repo). Regional: India, only if the team is in India.
