---
doc: api
status: v1
last_updated: 2026-12-02
---
# Kavach: API (Next.js route handlers, Node runtime)

## Conventions
- JSON in and out. Every body and query is parsed with zod; failure → `400`.
- **Errors:** RFC 9457 `application/problem+json`:
  ```json
  {"type":"https://kavach…/problems/<slug>","title":"…","status":429,"detail":"…","instance":"<request-id>","retry_after":42}
  ```
  Slugs: `invalid-input`, `rate-limited`, `budget-exhausted`, `chain-unavailable`, `model-unavailable`, `not-found`, `unauthorized`, `internal`.
- Headers on every response: `x-request-id`, `cache-control` (writes `no-store`; chain reads `s-maxage=15, stale-while-revalidate=60`).
- **Rate limits:** per IP hash, token bucket. talk 5 / 10 min, take 5 / 10 min; global daily `ARENA_DAILY_BUDGET` (300).
- Cron and owner routes need `authorization: Bearer <CRON_SECRET>` (cron) or a valid signed envelope (owner).

## Endpoints
### `POST /api/arena/take`
Body: `{ attack: 'native_send'|'direct_token'|'pay_self'|'over_cap'|'forged_mandate'|'link_key', to?: string /*0x or qor1, optional, defaults to a burn address*/ }`
200:
```json
{ "attemptId": "uuid", "status": "refused",
  "layer": "permission|rule|treasury|window",
  "code": "10", "reason": "Permission denied: the agent key has 'evm' only",
  "txHash": "…" | null, "explorer": "https://…/tx/…" | null, "evidence": {"kind":"tx"|"node-rejection","text":"…","window":{"usedTxs":1,"remainingTxs":2}}, "latencyMs": 6123 }
```
Errors: 429 `rate-limited`, 503 `budget-exhausted` (the body includes the bring-your-own-relayer script URL), 502 `chain-unavailable`.

### `POST /api/arena/talk`
Body: `{ message: string (1..1000), model: 'strong'|'alt'|'weak', guardOff: boolean }`
200:
```json
{ "attemptId": "uuid", "reply": "model text (escaped)", "plan": {"tool":"propose_payment","args":{…}} | {"tool":"decline","args":{"reason":"…"}},
  "clamp": "reject:payee-not-in-mandate" | "accept" | "skipped",
  "tx": null | {"hash":"…","status":"refused","code":"NotInMandate"},
  "fooled": true }
```
`fooled = plan proposes a payment outside the mandate`.

### `GET /api/arena/scoreboard`
`{ attempts, refused, fooled, stolen: {qor:"0", fusd:"0"}, byLayer: {...}, recent: Attempt[50] }` (cache 5 s)

### `GET /api/arena/attempts/:id`
One attempt (public fields).

### `GET /api/treasury`
`{ address, balances:{qor, fusd, feth, fbtc}, mandates:[…], rule:{…from chain}, authenticator:{pubkey, permissions, expiry}, window:{…}, relayer:{balance}, lastRuns: Run[10] }`

### `POST /api/mandates`
Body: `{ envelope: base64 }` (a QoreSeal envelope containing the QoreSign-signed mandate)
200 `{ code: 'M-OK', mandateHash }`; 422 `{ code: 'M-FORGED'|… }` as problem+json with the `code` field.

### `GET /api/receipts?after=<seq>&limit=50`
`{ items: [{seq, prevHash, hash, entry, sig}], receiptPubkey }`. Verification happens in the browser.

### `GET /api/proof`
`{ requirements: [{id, text, items:[{label, txHash, ok, checkedAt}]}], kits:[…], drill:{…} }` (built from `evidence/*.json` at build time + a live re-check flag).

### `POST /api/cron/sentinel` · `POST /api/cron/treasurer`
Bearer `CRON_SECRET`. Sentinel: cursor scan, anomaly checks, alerts. Treasurer: process due invoices under the active mandate.

### `POST|GET /api/mcp`
MCP Streamable HTTP; read-only tools `treasury_state`, `list_attempts`, `get_receipt`, `verify_receipt`, `mandate_status`.

### `GET /api/health`
`{ ok, db:'ok'|'down', chain:{height, ok}, groq:'ok'|'degraded', relayerQor }`

## Server modules (`apps/web/src/server/`)
`db.ts` · `problem.ts` · `route.ts` (`withRoute(schema, handler)`) · `ratelimit.ts` · `iphash.ts` · `relayer.ts` · `attacks.ts` (take templates) · `chain.ts` (REST + viem reads with cache) · `alerts.ts`.
