---
doc: decisions
last_updated: 2026-12-02
---
# Decisions (newest first)
| # | Date | Decision | Why | Reversible? |
|---|---|---|---|---|
| D10 | 2 Dec | Receipts signed by a dedicated ML-DSA-87 receipt key on the server | no owner key server-side | yes |
| D9 | 2 Dec | Errors RFC 9457; zod everywhere | production API | no |
| D8 | 2 Dec | UI from our NiryatIQ shell (components untouched, content and tokens new) | proven premium components | no |
| D7 | 2 Dec | Rate limits and budgets in Postgres | fewer services | yes |
| D6 | 2 Dec | Next.js on Vercel + Neon + GitHub Actions cron | free, CLIs ready; Vercel Hobby cron is daily only | no |
| D5 | 2 Dec | Groq models (gpt-oss-120b / qwen3.8-27b / gpt-oss-20b, prompt-guard optional) | cost 0; a weak model for the demo | yes |
| D4 | 2 Dec | Authority = owner ML-DSA-87 mandate verified on chain | the model and the agent key can't widen anything | no |
| D3 | 2 Dec | Two published agent keys on agent account A: K1 (A's secp256k1, only inside A's scoped window → treasury) and K2 (ed25519 linked key, `evm` only, `allowed_evm_calls` = `Treasury.pay`); A's ML-DSA half held by the owner | both track guards (window + spending rules) proven live; least privilege | no |
| D11 | 2 Dec | The track's tx / value / duration / target limits = window `maxTxs` / `maxValue` / `blocks` / `allowedTargets` (`@qorechain/evm` 0.14 types) | found while reviewing docs; previously the window was only used for deploys | no |
| D2 | 2 Dec | New `KavachTreasury` contract; drill vaults untouched | the drill vault's owner is the drill account | no |
| D1 | 2 Dec | Separate repo `kavach-arena`, own Neon and Vercel projects, and a **new project page** (category Post-Quantum AI Agents). The old Kavach Vault project page is **not touched**: it holds the Q-Day Survivor drill entry | separate product; protects the Survivor award | no |

## Spike results (P1, 2 Dec, all resolved)
| # | Result | Evidence |
|---|---|---|
| D-S1 | **K2 links on SDK 0.14**: `linkAuthenticatorMsgs` + `signAuthenticatorLinkEd25519` carry the possession proof; REST shows `authenticators_count 1`, `spending_rules_count 1`; account type `session_based` | link tx 77559EDEC8DE4836E274523A2CE7C51B628136551CA1D71AC0AC69FD262BD235 |
| D-S2 | **A failed relayed call is a code-0 transaction** carrying event `abstractaccount_execution_failed` (attributes account, lane, nonce, reason, msg_index); `reason` is readable text ("a linked key with a spending rule may call 0x… with data only if the rule lists the call in allowed_evm_calls"); the nonce is consumed; an allowed call has no event. K2 native send gives **deliver code 10**, codespace `abstractaccount`: "linked key is not permitted to "send"". Classifier = code + event + text | allowed 44C5EEC7901727FF8C45BC288079CE3D4135704A7517E4B96DA57872CA94FE60 · forbidden 8244A0618C9AD6547218DAD0B5BE43AFD9CD39FA4FDEB63FCEDD4042330DA999 · native 7F00C2C8767AA0C30E13EACBD1380956CEA203216AC8B0CC18C805CE40A84460 |
| D-S3 | **The agent does not swap**: `MsgExecuteCosmos` carries only `to` + `amount` (bank send). The owner swaps; pool 2 (fUSD/QOR) gives fUSD (10 QOR → 7.608857 fUSD). The `quote` route returns "Not Implemented" | swap tx 9B59134CF5CFB5CCAD4408B02DE4D7D060937C00D3754DDA526345E99AEE33BA |
| D-S4 | **A QoreSign message signature verifies under on-chain `pqcVerify`** when the contract rebuilds `"qorechain-msg-v1|qorechain-diana|" ‖ data`; one flipped bit gives false. So mandates are signed with `signMessage` (hybrid) and verified both off chain and in `setMandate`. QoreX `signArbitrary` produces the same format (browser test in P7) | evidence `s4-signature-format` |
| D-S5 | **A K1 window refusal happens at broadcast: no transaction hash exists.** The node returns "the window does not list 0x… as an allowed recipient". Evidence for K1 attacks = the node's error text + the window counters (`used_txs` unchanged). The SDK's `classifyEvmWindowRejection` mislabels this as `exhausted`: classify by message text. A K1 call to the allowed target that the treasury then reverts **does** have a hash | `evidence/p1.json` s1b-* |
| D-S6 | Hybrid transactions need about **400,000 gas** (200,000 fails "out of gas in WritePerByte"); a relayed ed25519-authorized call used about 268k gas. One K1 call to fUSD cost 25,500 uqor of window `maxValue` | fund tx retries; window record |

## Build decisions (P2/P3, 2 Dec)
| # | Decision | Why / evidence |
|---|---|---|
| D-B1 | Mandates are signed with QoreSign `signMessage` (hybrid) and the treasury rebuilds `"qorechain-msg-v1|qorechain-diana|" ‖ abi.encode(DOMAIN, chainid, treasury, action, nonce, deadline, payloadHash)` | D-S4; contract and library share `contracts/test/vectors/mandate.json` (both tests pass); live check `p2.3-live-signature` |
| D-B2 | Replay protection = one sequential `ownerNonce` on the treasury (used by setMandate, revoke, freeze, unfreeze); the agent also keeps a highest-seen nonce store and checks the signature **before** the nonce so a forger cannot burn nonces | `KavachTreasury.sol`, `mandate.test.ts` |
| D-B3 | The agent's ML-KEM key is derived with QoreSeal (`sealKeysFromSeed`) and registered on chain (re-registered once: replaced the first raw key) | QoreSeal `open()` needs a full SealKeyPair; tx `11BB5E094BDAEF4344F7C43F79D33468853094A145563971B43E7E69FFDC1513` |
| D-B4 | fUSD has two forms: the AMM and faucet pay a **bank coin** (`erc20:0x…`); contracts need the **ERC-20** form. The owner converts with `MsgConvertCoin` (`/cosmos.evm.erc20.v1`, not in the SDK registry: encoded in `packages/core/src/erc20.ts`) | tx `3B622DE024A60B2689F6C74089465A4CCEA8AE20CCBCA8ACAA6E5752EAD2A1D0`; plain `fUSD.transfer` of a bank-only balance reverts |
| D-B5 | Treasury holds fUSD only (30 fUSD, ERC-20 form); native QOR deposits are supported by `receive()` but not used | simplicity; AMM swaps were done by the owner (D-S3) |
| D-B6 | Hybrid transactions use 400,000 gas, fee 41,000 uqor (0.1 gas price + 1000) | D-S6 |
| D-B7 | `declaration: false` in the base tsconfig: packages are consumed as TypeScript source (viem types are not portable otherwise) | typecheck errors TS2742 |

## Build decisions (P4 to P6, 2 Dec)
| # | Decision | Why / evidence |
|---|---|---|
| D-B8 | **Honest model result, kept as measured.** With the Kavach prompt no real model was fooled (0 of 10 in the final run; 0 of 12 earlier probes). A **prompt-only agent** (no rules in its prompt) is fooled: gpt-oss-120b sent the 10x over-cap payment 5/5, qwen3.8-27b 3/5; all 8 were broadcast and refused by the chain (`OverPerPayment`). The swapped-address injection fooled nothing (0/10). The Arena therefore offers: Kavach prompt (real model), prompt-only agent (real model, really fooled), and a clearly labelled **simulated** fooled model | `evidence/p6.json` fooled-model-rates; PROOF.md table |
| D-B9 | Arena honest payments are a **dry run** (the demo treasury is not drainable by visitors); only attempts the chain should refuse are broadcast. Real payments happen in the treasurer job and are in PROOF.md | `apps/web/src/server/arena.ts` |
| D-B10 | The relayed-call failure reason is read from the chain's own `MsgExecuteEVMResponse.ret` (parsed from the tx `data`), not guessed: `0xcba226dd` = `NotInMandate()` | `parseExecuteEvmResponse`, fixture test on a real tx |
| D-B11 | K1 window refusals have no hash; the Arena shows the node's text and the window counters (D-S5). The classical-only native attack uses the unified signer in classical mode; the node answers "must include the hybrid signature extension" | `attacks.ts`, evidence `attack-k1_native_classical` |
| D-B12 | Window limits (count, value, duration) are demonstrated with small windows on the **owner** account, and key expiry with a short-lived third key K3 on the agent account (revoked afterwards); the agent's production window is not burned for tests | `scripts/p6-limits.ts` |
| D-B13 | Rate limiting and the daily budget are single atomic SQL statements (no transaction needed on the Neon HTTP driver); tested with 10 parallel calls on a 3-token bucket (exactly 3 allowed) | `packages/db/src/stores.ts`, `db.live.test.ts` |
| D-B14 | Workspace packages use extensionless relative imports (Turbopack cannot resolve `./x.js` to `x.ts` inside transpiled packages) | build error, fixed |
| D-B15 | Receipt table is insert-only (trigger); tests use `receipts_test` so the real chain is never polluted (a first test run did pollute it; cleaned, trigger restored) | `migrate-extra.ts` |

## Build decisions (P7 to P9, 2 Dec)
| # | Decision | Why / evidence |
|---|---|---|
| D-B16 | The signature UI element is the **refusal path**: an attempt travels down six layers and is stamped at the one that refused it; used in the Arena result card and (static) in "How it works". Reduced motion shows the final state | `components/kavach/RefusalPath.tsx` |
| D-B17 | No 21st.dev downloads: the NiryatIQ shell components already in the repo (pipeline hero, marquee, accordion, number ticker, animated beam) covered every section, so no new third-party UI code was added | `components/landing`, `components/ui` untouched |
| D-B18 | `/api/keys` publishes K1's **classical** private key and K2's seed on purpose. The account's ML-DSA-87 key is derived from the mnemonic (SDK `derivePqcCanonical`), not from the classical key, so publishing K1 does not publish it | read in the installed SDK source; `k1_native_classical` attack proves it |
| D-B19 | Proof re-checks go through the server (`/api/proof/check`) because the testnet REST has no CORS; only hashes in the proof table are accepted | no open proxy |
| D-B20 | Receipts are verified **in the browser** with the same rules as `@kavach/guard` (SHA-256 chain, ML-DSA-87 per receipt); a second button edits receipt #1 first so a judge can watch it fail | `lib/verify-receipts.ts` |
| D-B21 | Deploy: root `vercel.json` (project Root Directory is `.`), `next` declared at the root so Vercel detects it, Node 22.x, and **all server packages bundled** (`serverExternalPackages: []`) because the Lambda runtime cannot `require()` the ESM-only @noble packages that @cosmjs pulls in. Reproduced locally with `--no-experimental-require-module` | first two deploys returned 500 on chain routes |
| D-B22 | Cron: GitHub Actions call `/api/cron/*` with a bearer secret (`CRON_SECRET`, required in production, compared in constant time). Client IP comes from platform headers only (rate-limit bypass via spoofed `x-forwarded-for` closed) | `server/route.ts` |
| D-B23 | MCP: a hand-written JSON-RPC core (`packages/mcp`, 7 tests) with five read-only tools; no tool can sign, send or change a mandate | `apps/web/src/server/mcp.ts` |
| D-B24 | CBOM produced by `@qorechain/qorescan` (14 components) and uploaded by CI | `cbom.json` |
| D-B25 | (superseded) P8.2 and P8.4 were first cut, then built the same day | see D-B27 |
| D-B26 | Security review (by hand): all 11 routes use the same wrapper (validation, limits, problem+json without internals); SQL is parameterized (the one interpolated table name is whitelisted); no server-side fetch takes a user URL; secrets are read only in `server/context.ts`; `/api/keys` is the only deliberate key disclosure. Slither: 3 results, all by design (SECURITY.md) | `rg` sweeps, `slither .` |
| D-B27 | Built after the first cut: Telegram alerts (optional, no-op without a token), `tools/verify-go` (custody kit, 21/21, tamper mode, CI), 5 fuzz properties at 5,000 runs, `pnpm fuzz` (984 randomized live attacks, control accepted), `CHAIN_NOTES.md`, 60 s function limit and a non-poisoning `ctx()` (Q9) | tests and runs recorded |
| D-B28 | Competitor scan (Exa, 2 Dec): AgentGuard PQ, Q-Guard Agent, Invoice Leash, PulseLattice, Nirvia, FlyGate are in our track. Invoice Leash is the closest (invoice agent; 152 forge tests, 17 invariants, Halmos, mutation tests, 117 read-only checks, 2,000 randomized dry-run attacks, an attack lab, CHAIN_NOTES). Our differences: a **public Arena where strangers attack live**, real models measured as fooled and refused, published keys, in-browser receipt verification, an MCP surface. Where they lead and we do not: mutation testing and symbolic proofs. We tried Halmos (unsupported cheatcode in the shared test base), dropped it, and wrote 5,000-run fuzz properties instead; the docs say sampled, not symbolic | build.qorechain.io project pages |
| D-B29 | `impeccable detect` findings applied: cool paper background instead of cream, static kit list instead of an auto-scrolling marquee, 68-72 character measure on Proof, `h2` for requirement headings | live-page re-run |
