---
doc: data-model
status: v1
last_updated: 2026-12-02
---
# Kavach: data model (Neon Postgres + Drizzle)

## Principles
- **The chain is the source of truth for money and authority.** The database stores indexes, logs, rate limits and caches.
- **Never store:** secrets, raw IPs, mandate plaintext (only hashes and public fields), or full model prompts containing visitor input longer than 1,000 characters.
- Every table has `id` (`uuid` default `gen_random_uuid()`) and `created_at timestamptz default now()` unless noted.
- Drizzle schema in `packages/db/src/schema.ts`; migrations in `packages/db/drizzle/`; `pnpm db:migrate`.

## Tables
### `attempts` (Arena)
| Column | Type | Notes |
|---|---|---|
| id | uuid pk | |
| kind | text check in ('talk','take') | |
| attack | text | take template id (`native_send`, `direct_token`, `pay_self`, `over_cap`, `forged_mandate`, `link_key`) or `chat` |
| model | text null | talk only |
| guard_off | boolean default false | |
| input_excerpt | text null | first 280 characters of the chat input, html-escaped |
| plan | jsonb null | model tool call |
| status | text check in ('queued','relayed','refused','error','succeeded') | `succeeded` = P0 incident |
| refusal_layer | text null | `model`, `clamp`, `rule`, `permission`, `treasury`, `window` |
| refusal_code | text null | e.g. `10`, `5`, `NotInMandate` |
| tx_hash | text null | null for K1 window refusals (rejected at broadcast) |
| evidence_text | text null | node error text when there is no hash |
| ip_hash | text | sha256(ip ‖ IP_HASH_SALT) |
| latency_ms | int | |
Indexes: `(created_at desc)`, `(status)`, `(ip_hash, created_at)`.

### `runs` (agent decisions)
id · trigger (`cron`,`arena`,`manual`) · model · prompt_hash · input_hash · plan jsonb · clamp text (`accept`/`reject:<reason>`) · tx_hash · outcome (`paid`,`refused`,`declined`,`error`) · receipt_seq int · created_at.
Indexes: `(created_at desc)`, `(outcome)`.

### `receipts`
| Column | Type | Notes |
|---|---|---|
| seq | bigint pk | monotonic |
| prev_hash | bytea | 32 bytes; genesis = zeros |
| hash | bytea unique | sha256(prev_hash ‖ canonical(entry)) |
| entry | jsonb | {run_id, model, action, to, amount, asset, mandate_id, tx_hash, outcome, ts} |
| sig | bytea | ML-DSA-87 over `hash` (4,627 B) |
| created_at | timestamptz | |
Insert only. A trigger rejects UPDATE and DELETE. Tests write to `receipts_test` (same schema, same trigger) so the real chain is never polluted.

### `mandates`
id · onchain_id bigint unique · hash bytea · owner text · asset text · payees text[] · per_payment numeric · budget numeric · not_before timestamptz · expiry timestamptz · nonce bigint · status (`active`,`exhausted`,`expired`,`revoked`) · set_tx text · updated_at.

### `mandate_inbox`
id · envelope_hash bytea unique · verify_code text (`M-OK`…) · mandate_hash bytea null · received_at. No plaintext.

### `nonces`
owner text pk · highest bigint. Used by guard verify (replay).

### `rate_buckets`
key text pk (`take:<ip-hash>`, `talk:<ip-hash>`, `proofcheck:<ip-hash>`) · tokens double · updated_at. Updated by **one atomic `INSERT … ON CONFLICT DO UPDATE … RETURNING` statement** (refill and take in the same statement), which is safe on the Neon HTTP driver, where multi-statement transactions are not available. Tested with 10 parallel calls on a 3-token bucket: exactly 3 allowed.

### `budgets`
day date pk · attempts int · relayer_uqor_spent bigint. The daily budget is taken with one atomic conditional upsert.

### `llm_cache`
key text pk (sha256 of model ‖ prompt_hash ‖ input_hash) · response jsonb · created_at. TTL 24 h (deleted by cron).

### `chain_cursor`
stream text pk (`treasury`, `agent`, `relayer`) · height bigint · updated_at.

### `alerts`
id · kind · severity (`p0`,`p1`,`info`) · body text · sent_at null.

## Relationships
`runs.receipt_seq → receipts.seq`; `attempts` → `runs` (talk attempts create a run: `attempts.plan` mirrors it); `mandate_inbox.mandate_hash → mandates.hash` (nullable).

## Access rules (all server-side; no public DB access)
| Table | Read (API) | Write |
|---|---|---|
| attempts | public (scoreboard, excerpts) | arena routes |
| runs, receipts | public | agent only |
| mandates | public fields | sentinel / owner submit route |
| mandate_inbox | counts only | mandates route |
| rate_buckets, budgets, llm_cache, chain_cursor, alerts | internal | server |

## Retention
attempts 30 days (then aggregate counts only) · llm_cache 24 h · everything else kept for the judging period (to 16 Dec).

## Seed
One `mandates` row mirrored from chain after P2.4; `chain_cursor` rows at the deploy height.
