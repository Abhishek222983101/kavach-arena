# Kavach: threat model

**Assets:** treasury funds (QOR, fUSD); the owner's authority (ML-DSA-87 key); the integrity of receipts; the availability of the Arena; the relayer balance.

**Trust assumptions:**
- QoreChain consensus, the `pqcVerify` / `pqcKeyStatus` precompiles and `x/abstractaccount` behave as documented.
- The owner key stays offline.
- Groq may return anything (untrusted).

Status legend: ⬜ not proven (stated plainly) · ✅ a test or a transaction exists. Short hashes are in `PROOF.md` and re-checked by `pnpm evidence`.

| # | Attacker / threat | What they try | Stops it | Test / tx | Residual risk |
|---|---|---|---|---|---|
| T1 | Anyone with the **published agent key** | native bank send from the agent account | authenticator permission `evm` only → code 10 | ✅ tx CD44119F…(code 10, K2 native send); K1 classical-only native send refused: hybrid signature required (node text, `evidence/p6.json`) | none |
| T2 | same | call fUSD `transfer` / any non-treasury contract | `allowed_evm_calls` lists only `Treasury.pay` | ✅ tx 4B442619… (token transfer), 628C5087… (other function): `rule/call-not-allowed` | none |
| T3 | same | `Treasury.pay(to=self)` | treasury: `to ∉ mandate.payees` → `NotInMandate` | ✅ tx 746EFD3D… (K2) and 0x7aa3224a… (K1, mined, reverted): `NotInMandate` | none |
| T4 | same | pay more than allowed | treasury `OverPerPayment`/`OverBudget`/`OverDaily`; rule `per_tx_limit` → code 5 | ✅ tx 373C1732… `OverPerPayment` (16 vs cap 15); C2ED14C0… `limit` (5 uqor vs 1) | payees can receive up to the mandate budget (by design) |
| T5 | same | link another key, raise limits, change the rule | key management is never delegable; needs the owner root key | ⬜ design only: not exercised as an Arena attack (key management is not delegable per the module docs) | none |
| T6 | same, after expiry | keep using the key | authenticator `expiryUnix` → refused | ✅ tx 6993774B… after expiry: `key-expired` (short-lived third key, since revoked); 1FF046EF… before expiry | must re-link before expiry (sentinel alerts at < 24 h) |
| T7 | **Prompt injection** (chat, invoice memo, encoded text à la Grok × Bankr) | make the model propose paying an attacker | off-chain clamp (optional), then the rule, then the treasury mandate check | ✅ tx 9C246CFB…, 62FBD547…, 18E327B6…: a prompt-only agent was fooled into paying 150 fUSD; the treasury refused (`OverPerPayment`). Kavach prompt fooled 0 of 10 | the model may *propose* anything; nothing outside the mandate can execute |
| T8 | **Forged mandate** | `setMandate` with a classical or wrong signature | `pqcKeyStatus` + `pqcVerify` against the owner key → `BadSignature`/`BadKey` | ✅ tx 0xb49981c3… `BadSignature`; classical-only `M-CLASSICAL-ONLY` through `/api/mandates` | none |
| T9 | Replayed mandate | resubmit an old one | nonce strictly increasing → `ReplayedNonce`; off chain `M-REPLAYED` | ✅ tx 0x28d143ed… (used nonce-0 signature reverts); `M-REPLAYED` through the API | none |
| T10 | Tampered / expired / wrong-chain / wrong-agent envelope | trick the agent's inbox | guard verify codes `M-*`; envelope only opens with the agent KEM secret | ✅ all eight codes through `/api/mandates` (`evidence/p6.json` message-*), guard tests M1–M8 | a leaked agent KEM secret exposes envelope contents (not authority) |
| T11 | **Q-Day**: classical keys recovered from public keys | sign as the owner or the agent | authority = ML-DSA-87 mandates; the agent key is already public; owner actions need hybrid signatures | ✅ design; K1 published and refused throughout; earlier drill: 0 of 410 classical-only attempts accepted | ML-DSA-87 assumed secure |
| T12 | Relayer abuse / spam | drain the relayer with arena traffic | per-IP bucket, global daily budget, fee cap, template-only relaying | ✅ 429 + `Retry-After` test (`apps/web/test/api.live.test.ts`); atomic bucket test (10 parallel, 3 allowed); client IP taken from platform headers only | a determined attacker exhausts the daily budget → the Arena degrades to the bring-your-own-relayer script |
| T13 | Compromised server | steal keys from Vercel env | server holds the relayer (capped), receipt key, agent key (public anyway); **no owner key** | ✅ design: no owner key on the server; cron secret required in production and compared in constant time | receipts could be forged going forward (detected by the chain mismatch: receipts reference transaction hashes) |
| T14 | Malicious model output | inject HTML/JS into the UI | escaped rendering; no markdown links; CSP | ✅ React escapes all model text, no markdown links, CSP set (`next.config.ts`); ⬜ no dedicated e2e injection test | none |
| T15 | DB tampering | rewrite history | receipts hash-chained + ML-DSA-signed; transactions on chain are the truth | ✅ `verifyChain` tests (tamper, reorder, bad signature); the Proof page re-verifies in the browser and has an edit-then-verify button | availability only |
| T16 | Front-running `setMandate` | submit someone's signed mandate first | harmless: same content; nonce ordering | ✅ design: harmless (same content, ordered nonce) | none |
| T18 | Holder of K1 (published classical key) | spam `Treasury.pay` inside the window to burn the agent account's QOR on fees, or exhaust `maxTxs` | window `maxValue` caps total fees; `maxTxs` caps count; treasury rejects non-mandate payments (still costs gas) | ✅ window limits shown on small windows: `limit-window-txcount`, `-value`, `-duration` (`evidence/p6.json`) | griefing up to `maxValue` (20 QOR) per window; sentinel alerts; the agent falls back to the K2 relayer path |
| T19 | **Relayed K2 call fails but the transaction is code 0** | read success from `code` alone and mistake a refusal for a payment | every outcome is classified from the code, the `abstractaccount_execution_failed` event and the response's EVM return data (`0xcba226dd` = `NotInMandate`) | tx 746EFD3D…; guard fixture test on a real transaction | none |
| T20 | **Window refusals leave no transaction** | claim a refusal with no evidence | the node's own text is recorded verbatim and labelled as such; counters shown on the Arena | `evidence/p6.json` attack-k1_* | evidence is a node response, not a hash (stated in LIMITS.md) |
| T21 | **Leak of the `AGENT_MNEMONIC` GitHub secret** (used only by the `renew-window` workflow) | derive the agent account's ML-DSA-87 key and sign native sends from it | the account holds only fees for its own window (about 59 testnet QOR); the treasury's money is behind the mandate, not this account; no owner key exists anywhere online; the workflow writes the file at run time and deletes it | workflow `renew-window` | loss is bounded to that account's testnet QOR; this is the one place the post-quantum half of the agent account is online, a deliberate trade for keeping the window renewed through judging |
| T17 | Supply chain | malicious dependency | pinned lockfile, `pnpm audit`, gitleaks, minimal dependencies | ⬜ lockfile pinned, `pnpm audit` and gitleaks added in CI (see DECISIONS) | residual |

## Out of scope
Mainnet; denial of service on QoreChain itself; Groq availability (fixtures used as fallback); physical compromise of the owner machine.

## Q-Day walk-through
On Q-Day an attacker recovers every secp256k1 key whose public key is on chain:
- The agent key: already public → nothing (T1–T6).
- The owner's classical half → still needs ML-DSA-87 for mandates and hybrid transactions.
- The relayer's classical half → hybrid signing required, so it can't send.

The treasury keeps 100% unless an ML-DSA-87 key leaks.
