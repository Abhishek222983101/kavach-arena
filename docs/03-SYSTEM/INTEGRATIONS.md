---
doc: integrations
status: v1 (🧪 = verify in P1 before use)
last_updated: 2026-12-02
---
# Kavach: integrations

## 1. QoreChain testnet
| What | Value |
|---|---|
| Chain id | `qorechain-diana`; EVM chain id 9800 |
| REST | https://api-testnet.qore.host (no CORS; rate limited, about 1 req/s) |
| EVM RPC | https://evm-testnet.qore.host |
| RPC | https://rpc-testnet.qore.host |
| Explorer | https://dashboard.qorechain.io/explorer/tx/<hash> |
| Local Node quirk | `NODE_OPTIONS="--dns-result-order=ipv4first --no-network-family-autoselection"` |
| Docs index | https://docs.qorechain.io/llms.txt (append `.md` to any page) |

### Messages and SDK helpers we use (`@qorechain/sdk` 0.14.0; checked in `dist/index.d.ts`)
| Purpose | Helper / message | Notes |
|---|---|---|
| Register PQC key | `msg.pqc.registerPqcKey` (proof of possession) | first message of every account |
| Register KEM key | `msg.pqc.registerKemKey` (ML-KEM-1024) | agent account |
| Link the agent key + rule | `linkAuthenticatorMsgs({owner, account, chainId, scheme:'secp256k1', pubkey, permissions:['evm'], expiryUnix, label, possessionProof, spendingRule})` → `[MsgUpdateSpendingRules, MsgRegisterAuthenticator]` | proof from `signAuthenticatorLinkSecp256k1({chainId, account, …})`; rules replace the account's rules wholesale 🧪 that 0.14 carries the proof |
| Spending rule | `{id, enabled, perTxLimit, dailyLimit, allowedDenoms, denomLimits?, allowedEvmCalls:['0x<treasury>/0x<selector>']}` | ERC-20 denom spelling `erc20/<EIP-55>` |
| Agent EVM call | `executeEvmMsg({relayer, account, scheme, pubkey, signature, to, value, data, gasLimit, nonce})` | authorization = `sha256("qorechain-evm-auth-v1" ‖ chainId ‖ account ‖ pubkey ‖ to ‖ value ‖ data ‖ nonce)` (docs); nonce from `GET /qorechain/abstractaccount/v1/auth_nonce/{address}/{pubkey_hex}` |
| Agent native send (attack demo) | `executeCosmosMsg({relayer, account, scheme, pubkey, signature, to, amount:'100uqor', nonce})` | expect code 10 |
| Revoke | `revokeAuthenticatorMsg` | owner root key only |
| Windows | `openEvmWindowMsg({sender, blocks ≤17280, maxTxs ≤1000, maxValue (uqor incl. fees), nativeOnly?, allowedTargets? ≤16} & {validators?, stakingValidators?, ibcReceivers?})`; `classifyEvmWindowRejection` from `@qorechain/evm/window` | `allowedTargets` refuses contract creation: deploy from the owner with an unscoped window first |
| AMM | `msg.amm.swapExactIn` | owner swap fUSD↔QOR (P1.6 decides) |
| Classify (D-S2/D-S5/D-S6) | code 10 `abstractaccount` · event `abstractaccount_execution_failed` (read `reason`) · window text "does not list … as an allowed recipient" (SDK classifier mislabels it) · treasury revert selector. Hybrid tx gas ≈ 400k | spikes |
| Execution result | event `abstractaccount_execution_failed` (attr `account`) or response `success=false` inside a code-0 transaction | always classify; never trust code 0 alone |

### REST reads
`/qorechain/abstractaccount/v1/accounts/{addr}` · `…/authenticators` · `…/permission_schema` · `…/auth_nonce/{addr}/{pubkey_hex}` · `/qorechain/pqc/v1/account/{addr}` · `/qorechain/pqc/v1/evm_window/{addr}` · `/cosmos/bank/v1beta1/balances/{addr}` · `/cosmos/tx/v1beta1/txs/{hash}` · `/cosmos/tx/v1beta1/txs?query=…`

### Precompiles (EVM)
`pqcVerify` `0x0000000000000000000000000000000000000a01`; `pqcKeyStatus` `0x0000000000000000000000000000000000000a02`. ML-DSA-87: pk 2,592 B, sig 4,627 B. About 1.75M gas per verify. Local anvil has no precompiles: mock with `vm.etch` or fork the testnet.

### Test tokens
fUSD `0x97143B771D34ddb9130b807b135Ae675A5a963CA` (6) · fETH `0x02292293c13880a26242690eb70a0e42B8E91c28` (18) · fBTC `0x4604e7E45b2ecdbfbDc157103f5B2b62cb16451A` (8). Bank denom `erc20:<addr>`.

## 2. QoreChain kits (dependency file → Verified)
| Package | Version | Used for |
|---|---|---|
| `@qorechain/sdk` | 0.14.x | all messages, signing |
| `@qorechain/evm` + `viem` | 0.14.x | EVM reads/writes, precompile calls |
| `@qorechain/pqc` | 0.2.3 | ML-DSA-87 sign (owner CLI), ML-KEM |
| `@qorechain/qoresign` | 0.2.x | mandate hybrid signatures; 🧪 QoreX message format |
| `@qorechain/qoreseal` | 0.1.x | mandate envelopes |
| `@qorechain/qorex-types` | 0.1.x | owner console (QoreX detection/signing) |
| `@qorechain/mcp` | 0.1.x | chain reads in our MCP server |
| `@qorechain/qorescan` (dev) | 0.1.x | CBOM in CI |
| custody kit (Go) | `github.com/qorechain/qorechain-custody-kit/code/go@v0.1.1` | `tools/verify-go` |
| `github.com/qorechain/qoresign/go` | v0.1.x | `tools/verify-go` |

## 3. Groq (models)
- Base URL `https://api.groq.com/openai/v1`; `POST /chat/completions` with `tools`, `tool_choice:"auto"`, temperature 0.2, `max_tokens` 400.
- Keys: `GROQ_API_KEYS` (two, round-robin).
- Models (2 Dec): `openai/gpt-oss-120b` (strong), `qwen/qwen3.8-27b` (alt), `openai/gpt-oss-20b` (weak), `meta-llama/llama-prompt-guard-2-86m` (pre-filter).
- **Limits:** free-tier rate limits apply 🧪 (read the response headers `x-ratelimit-*`; back off on 429).
- **Tests:** `KAVACH_LLM=fixture`.

## 4. Neon
`neonctl projects create --name kavach-arena`; pooled connection string → `DATABASE_URL`; driver `@neondatabase/serverless` (HTTP) for route handlers; migrations with Drizzle Kit.

## 5. Vercel
Project `kavach-arena`, root `apps/web`, Node runtime for `app/api/*`, env from §18 of the architecture. No Vercel Cron (Hobby = daily); GitHub Actions calls the cron routes.

## 6. Telegram (optional)
`sendMessage` to `TELEGRAM_CHAT_ID` (owner only). Messages: P0 outflow, relayer low, authenticator expiring, error spikes.

## 7. GitHub Actions
`ci.yml` (push/PR) · `sentinel.yml` (`*/10 * * * *`) · `treasurer.yml` (`0 * * * *`) · `cbom.yml` (daily). Secrets: `APP_URL`, `CRON_SECRET`.
