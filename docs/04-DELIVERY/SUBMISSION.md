# Project page: paste-ready block (Kavach, the NEW project; never the old Kavach Vault page)

Edit the existing **Kavach** project on build.qorechain.io (My space → Kavach → Edit). Everything below is public.

| Field | Value |
|---|---|
| Title | Kavach |
| Tagline | A treasury anyone can try to rob: a post-quantum spending firewall for AI agents. |
| Category | Post-Quantum AI Agents |
| Repository | github.com/Abhishek222983101/kavach-arena (make it public first) |
| Demo URL | https://kavach-arena.vercel.app |
| Cover image | `assets/cover.png` (1920x1080) |
| Video | the 3-minute recording (script: `docs/04-DELIVERY/VIDEO-SCRIPT.md`) |

## Description
Kavach runs an AI agent's treasury behind limits the AI cannot change. The agent's two keys are published on the Arena page. Every attempt to rob it is a real QoreChain transaction and the chain refuses each one, with the layer, the code and the transaction shown. Authority is an ML-DSA-87 owner mandate, sealed with ML-KEM-1024 to the agent and verified on chain by `pqcVerify`. We measured honestly: with our prompt no model was fooled (0 of 10); a prompt-only agent was fooled 8 of 10 and the treasury refused every payment. Everything is re-checkable: `pnpm evidence` re-fetches 26 transactions with no keys.

## Addresses this project uses (add all four so Check again can find the activity)
| Role | Address |
|---|---|
| Owner (ML-DSA-87 key registered) | `qor1rysc5egfkdpg2uhta4nqrwew6ljk6yshzvzy3q` |
| Agent account (K1's address, scoped EVM window, linked K2) | `qor1fzzuftqj0ss43c2d33htwgcl33qque7yzjw99c` |
| Relayer | `qor1tqutc9dd3me4ugjynkhu6t52v6t8zk7dy5g0ms` |
| Treasury contract | `qor1am4ghx0h06x9zmdddr349k6jyjr9z6hxh3vh4q` (EVM `0xEeea8B99f77e8c516DAd68e352DB522486516ae6`) |

Do **not** add the earlier drill's addresses; they belong to the Kavach Vault entry.

## Kits and features to tick (only what is proven in PROOF.md)
Hybrid ML-DSA-87 transactions · PQC key registration with proof of possession · EVM window (including scoped) · QoreSeal and the encryption key registry · QoreSign (`pqcVerify` in the contract) · Smart accounts with a spending rule and an expiring linked key · AMM swap · Test tokens fUSD · MCP (`/api/mcp`) · QoreScan CBOM · AI-Native (`AI_USAGE.md` is in the repo).
Tick Campus and India only if they apply to the team.

After saving, press **Check again** and confirm the Verified list shows the addresses and the AI_USAGE.md warning is gone.
