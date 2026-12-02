# Security

Testnet project; no real funds. If you find a way to move the treasury's money outside the owner's mandate, that is the most valuable bug we could receive: open an issue on this repository, or run it in the Arena and the attempt is recorded.

## What was reviewed (2 Dec 2026)
- **Routes:** every API route uses one wrapper (input validation with zod, per-address limits, problem+json that never includes internals). Cron routes need a bearer secret that is required in production and compared in constant time. The client address comes from platform headers only.
- **SQL:** parameterized; the one interpolated table name is checked against a whitelist.
- **SSRF:** no server-side fetch takes a user-supplied URL. `/api/proof/check` accepts only hashes already in the proof table.
- **Secrets:** read only in `apps/web/src/server/context.ts` from environment variables. The only deliberate disclosure is `/api/keys` (K1's classical key and K2's seed, published on purpose; the account's ML-DSA-87 key is not derivable from them).
- **Dependencies:** `pnpm audit --prod --audit-level=high` is clean (a `ws` advisory was fixed with an override); gitleaks runs in CI.

## Slither on `KavachTreasury.sol` (3 results, all by design)
| Finding | Why it is acceptable |
|---|---|
| `arbitrary-send-eth` in `_pay` | `to` is a payee from the owner's signed mandate, checked before the call; the call is guarded by a reentrancy lock; the amount is capped by the mandate |
| `timestamp` in `pay` (two comparisons) | mandate start and expiry are in whole seconds and days; a validator's few seconds of drift cannot move money outside the mandate |
| `timestamp` in `_auth` | the owner's signature deadline is an hour-scale value; same reasoning |

The deployed contract was **not** edited to silence these (it would break the "deployed bytecode matches this source" check).

## One deliberate trade-off
The agent account's mnemonic (including its ML-DSA-87 key) is a GitHub Actions secret used by `renew-window.yml`, so the account's EVM window can be renewed every day of judging without a human. It is not on the web server. The account holds only its own fee balance (about 59 testnet QOR); the treasury's funds are protected by the mandate, not by this account. See T21 in THREAT_MODEL.md.

## Not done
Formal verification and mutation testing (see LIMITS.md). No third-party audit.
