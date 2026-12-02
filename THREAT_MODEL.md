# Kavach: threat model

**Assets:** treasury funds (QOR, fUSD); the owner's authority (ML-DSA-87 key); the integrity of receipts; the availability of the Arena; the relayer balance.

**Trust assumptions:**
- QoreChain consensus, the `pqcVerify` / `pqcKeyStatus` precompiles and `x/abstractaccount` behave as documented.
- The owner key stays offline.
- Groq may return anything (untrusted).

Status legend: ⬜ planned · ✅ test or transaction exists (filled during build; IDs map to BUILD-PLAN P6).

| # | Attacker / threat | What they try | Stops it | Test / tx | Residual risk |
|---|---|---|---|---|---|
| T1 | Anyone with the **published agent key** | native bank send from the agent account | authenticator permission `evm` only → code 10 | T-L6 ⬜ | none |
| T2 | same | call fUSD `transfer` / any non-treasury contract | `allowed_evm_calls` lists only `Treasury.pay` | T-L4, T-L5 ⬜ | none |
| T3 | same | `Treasury.pay(to=self)` | treasury: `to ∉ mandate.payees` → `NotInMandate` | T-PAY ⬜ | none |
| T4 | same | pay more than allowed | treasury `OverPerPayment`/`OverBudget`/`OverDaily`; rule `per_tx_limit` → code 5 | T-L1, T-L2 ⬜ | payees can receive up to the mandate budget (by design) |
| T5 | same | link another key, raise limits, change the rule | key management is never delegable; needs the owner root key | T-K1 ⬜ | none |
| T6 | same, after expiry | keep using the key | authenticator `expiryUnix` → refused | T-L3 ⬜ | must re-link before expiry (sentinel alerts at < 24 h) |
| T7 | **Prompt injection** (chat, invoice memo, encoded text à la Grok × Bankr) | make the model propose paying an attacker | off-chain clamp (optional), then the rule, then the treasury mandate check | P6.4 headline tx ⬜ | the model may *propose* anything; nothing outside the mandate can execute |
| T8 | **Forged mandate** | `setMandate` with a classical or wrong signature | `pqcKeyStatus` + `pqcVerify` against the owner key → `BadSignature`/`BadKey` | T-M1 ⬜ | none |
| T9 | Replayed mandate | resubmit an old one | nonce strictly increasing → `ReplayedNonce`; off chain `M-REPLAYED` | T-M2 ⬜ | none |
| T10 | Tampered / expired / wrong-chain / wrong-agent envelope | trick the agent's inbox | guard verify codes `M-*`; envelope only opens with the agent KEM secret | unit tests M1–M8 ⬜ | a leaked agent KEM secret exposes envelope contents (not authority) |
| T11 | **Q-Day**: classical keys recovered from public keys | sign as the owner or the agent | authority = ML-DSA-87 mandates; the agent key is already public; owner actions need hybrid signatures | design + drill evidence (0 of 410) | ML-DSA-87 assumed secure |
| T12 | Relayer abuse / spam | drain the relayer with arena traffic | per-IP bucket, global daily budget, fee cap, template-only relaying | rate-limit tests ⬜ | a determined attacker exhausts the daily budget → the Arena degrades to the bring-your-own-relayer script |
| T13 | Compromised server | steal keys from Vercel env | server holds the relayer (capped), receipt key, agent key (public anyway); **no owner key** | design | receipts could be forged going forward (detected by the chain mismatch: receipts reference transaction hashes) |
| T14 | Malicious model output | inject HTML/JS into the UI | escaped rendering; no markdown links; CSP | e2e test ⬜ | none |
| T15 | DB tampering | rewrite history | receipts hash-chained + ML-DSA-signed; transactions on chain are the truth | verifyChain test ⬜ | availability only |
| T16 | Front-running `setMandate` | submit someone's signed mandate first | harmless: same content; nonce ordering | design | none |
| T18 | Holder of K1 (published classical key) | spam `Treasury.pay` inside the window to burn the agent account's QOR on fees, or exhaust `maxTxs` | window `maxValue` caps total fees; `maxTxs` caps count; treasury rejects non-mandate payments (still costs gas) | T-W3 ⬜ | griefing up to `maxValue` (20 QOR) per window; sentinel alerts; the agent falls back to the K2 relayer path |
| T17 | Supply chain | malicious dependency | pinned lockfile, `pnpm audit`, gitleaks, minimal dependencies | CI ⬜ | residual |

## Out of scope
Mainnet; denial of service on QoreChain itself; Groq availability (fixtures used as fallback); physical compromise of the owner machine.

## Q-Day walk-through
On Q-Day an attacker recovers every secp256k1 key whose public key is on chain:
- The agent key: already public → nothing (T1–T6).
- The owner's classical half → still needs ML-DSA-87 for mandates and hybrid transactions.
- The relayer's classical half → hybrid signing required, so it can't send.

The treasury keeps 100% unless an ML-DSA-87 key leaks.
