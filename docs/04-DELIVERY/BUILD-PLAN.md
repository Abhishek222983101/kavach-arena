---
doc: build-plan
status: v1 (live checklist; tick with date + evidence)
last_updated: 2026-12-02
---
# Kavach: build plan

**Clock (IST, Wed 2 Dec → Thu 3 Dec):**
- Hard deadline **Thu 05:29 IST** (2 Dec 23:59 UTC). **Submit by Wed 23:00.**
- Checkpoints: P1 done by 10:00 · P5 by 15:30 · P7 by 20:00 · P9 by 23:00.
- Missing a checkpoint means applying the cut lines below and telling the owner.

## How to run each phase (token rules)
- One phase per session (or `/compact` between phases). Read: 00-START-HERE + this phase + the named architecture sections.
- `graft map` at session start; `graft build .` at phase end. Read slices, not whole files.
- Paste `04-DELIVERY/BUILD-PROMPT.md` at the start of every build session, plus `Current phase: Pn`.
- No LLM calls in tests (`KAVACH_LLM=fixture`). Live testnet tests are tagged `@live` and run deliberately.
- Every sub-phase: **goal → files → steps → acceptance (run it) → evidence → tick.**

## Cut lines (apply in this order if late)
1. Telegram alerts
2. QoreX in-browser mandate signing and revoke button (owner CLI only)
3. AMM swap (owner does one swap for the feature)
4. Go verifier (`tools/verify-go`)
5. MCP HTTP endpoint (keep the package)
6. Arena "talk" model choices (keep the weak model only)

**Never cut:**
- the refusal transactions for each limit type
- mandates signed + sealed + verified on chain
- the Arena "take" panel
- PROOF.md
- the video

## Difficulty ranking (hardest first)
P1 chain spikes ★★★★★ · P2 contract ★★★★☆ · P3 guard ★★★★☆ · P5 backend ★★★☆☆ · P4 agent ★★★☆☆ · P7 UI ★★★☆☆ · P6 evidence ★★☆☆☆ · P8 ops ★★☆☆☆ · P0 setup ★☆☆☆☆ · P9 ship ★★☆☆☆

---
## P0: Setup (45 min) ★☆☆☆☆ ✅ 2 Dec (CI green; Neon `weathered-band-69526312` ap-southeast-1; Vercel `kavach-arena`; GitHub private `Abhishek222983101/kavach-arena`, branch main)
Architecture: §6, §7, §19.

- [x] **P0.1 Monorepo skeleton.**
  - pnpm workspace with `apps/web`, `packages/{core,guard,agent,db,mcp}`, `contracts/`, `tools/verify-go/`, `scripts/`, `evidence/`.
  - Root `tsconfig.base.json` (strict) and `vitest.workspace.ts`.
  - LICENSE (MIT), `.gitignore` (`.env*`, `.secrets/`, `out/`, `cache/`), `.env.example` (names from architecture §18).
  - Acceptance: `pnpm -r typecheck` passes on empty packages.
- [x] **P0.2 UI shell.**
  - Copy from the NiryatIQ UI shell (local path in `docs/_local/LOCAL-NOTES.md`): `app/globals.css`, `app/layout.tsx`, `fonts/`, `components/{ui,landing,site}`, `components/app/AppShell.tsx` into `apps/web/src`. What to copy and what not: `docs/_local/LOCAL-NOTES.md` §UI.
  - Header, footer, metadata and the landing placeholder rewritten for Kavach in P0. The remaining NiryatIQ copy inside `components/landing/*` is replaced in P7.2 (the `rg` check moves to P7.2).
  - Acceptance: `pnpm --filter @kavach/web build` succeeds and `/` renders.
- [x] **P0.3 Contracts toolchain.**
  - `forge init --no-commit contracts`; `foundry.toml` with `via_ir = true`, optimizer, `solc 0.8.24`.
  - Acceptance: `forge build`.
- [x] **P0.4 Infra.**
  - `neonctl projects create --name kavach-arena` → put `DATABASE_URL` in `.env`.
  - `vercel link --project kavach-arena` (from `apps/web`).
  - `gh repo create Abhishek222983101/kavach-arena --private --source . --push` (public at P9).
  - Acceptance: `vercel env ls` shows the project; `psql $DATABASE_URL -c 'select 1'` returns 1.
- [x] **P0.5 CI.**
  - `.github/workflows/ci.yml`: install, typecheck, lint, vitest (dot), forge test, web build.
  - Acceptance: green on first push.

## P1: Chain spikes and accounts (75 min) ★★★★★ ✅ 2 Dec (D-S1…D-S6; evidence/p1.json)
Architecture: §1, §11, INTEGRATIONS.md. **Every result goes into DECISIONS.md or OPEN-QUESTIONS.md with a transaction hash.** Run with `NODE_OPTIONS="--dns-result-order=ipv4first --no-network-family-autoselection"`.

- [x] **P1.1 Keys.**
  - `scripts/keys-new.ts` creates **owner** (hybrid), **agent account A** (hybrid; its secp256k1 half = **K1**, published; its ML-DSA half stays with the owner scripts), **K2** (ed25519 linked key, published), **relayer** (hybrid), **receipt key** (ML-DSA-87 only), **agent KEM** (ML-KEM-1024).
  - Write them to `.secrets/*.json` (0600) and print **addresses only**.
- [x] **P1.2 Funding.** Ask the owner for one consolidated transfer from the main wallet. Budget: `docs/_local/LOCAL-NOTES.md` §Funds (600 QOR already at the funder account). Then `scripts/fund.ts` distributes from the Kavach funder:
  | Account | QOR |
  |---|---|
  | owner | 150 |
  | agent account | 60 |
  | relayer | 120 |
  | treasury (after deploy) | 150 |
  | reserve at funder | 159 |

  Get fUSD from the fest faucet for the owner (dashboard: owner to do, or the faucet API if one exists 🧪).
- [x] **P1.3 Register keys.** PQC key (proof of possession) for owner, agent account and relayer; KEM key for the agent account (`msg.pqc.registerKemKey`, ML-KEM-1024). Evidence: 4 transactions.
- [x] **P1.4 Spike S1, link + rule.**
  - Agent account A (hybrid; its classical key = **K1**). Owner script holds A's keys and links a separate ed25519 key **K2** to A with `permissions:['evm']`, `expiryUnix = now + 26h`, possession proof from `signAuthenticatorLinkEd25519`.
  - Spending rule: `{id:'agent', enabled:true, per_tx_limit:'1', daily_limit:'1', allowed_denoms:['uqor'], allowed_evm_calls:[<placeholder target>]}` (rule shape from docs; adjust after the treasury exists).
  - Check the possession proof with `signAuthenticatorLinkSecp256k1`.
  - Acceptance: `GET /qorechain/abstractaccount/v1/accounts/{agentAcct}` shows `authenticators_count 1`.
- [x] **P1.4b Spike S1b, scoped window.** `openEvmWindowMsg({sender: A, blocks: 600, maxTxs: 3, maxValue: '2000000', allowedTargets:[<dummy contract>]})` signed hybrid by A. Then K1 sends: one call to the target (expect OK), one to another address (expect window rejection; record `classifyEvmWindowRejection` output). Read `/qorechain/pqc/v1/evm_window/{A}`.
- [x] **P1.5 Spike S2, execute via relayer.**
  - Build `executeEvmMsg` (nonce from `auth_nonce`) for a harmless call (`eth` call to a view through a dummy contract, or a 0-value transfer to self).
  - The relayer broadcasts it. Record whether a failure appears as `abstractaccount_execution_failed` inside code 0.
  - Then try `executeCosmosMsg` (native send) → expect **code 10**. Record both transactions.
- [x] **P1.6 Spike S3, AMM permission.** Can a key with `amm` permission swap through any delegable path?
  - If yes, note how.
  - If not, DECISION: the owner performs one swap (`msg.amm.swapExactIn`, fUSD↔QOR) for the AMM feature; the agent doesn't swap.
- [x] **P1.7 Spike S4, signature formats.**
  - (a) QoreSign ML-DSA-87 message signature over bytes B; does `pqcVerify(B, sig, pk)` accept it (eth_call to `0x…0a01`)?
  - (b) Does QoreX `signArbitrary` produce an ML-DSA-87 signature we can verify the same way?
  - Write the results to DECISIONS (D-S4) and pick the mandate signing path.

**P1 gate:** 4 spikes resolved, every account funded and registered, transaction hashes in `evidence/p1.json`.

## P2: `KavachTreasury.sol` (90 min) ★★★★☆ ✅ 2 Dec (treasury `0xeeea8b99f77e8c516dad68e352db522486516ae6`; 33 forge tests incl. 4 invariants, 97.9% line coverage)
Architecture: §9.1. Patterns from our drill-entry vault, https://github.com/Abhishek222983101/kavach-vault (`src/KavachVault.sol`; our own code; credit in README).

- [x] **P2.1 Contract.**
  - Write `Mandate` decoding, `setMandate`, `pay`, `revokeMandate`, `freeze/unfreeze`, deposits, views, errors and events as in architecture §9.1.
  - Domain: `0xFF ‖ "KAVACH-TREASURY-v1"`.
  - Rules: no owner `msg.sender` paths, no upgradeability, a reentrancy guard, checks-effects-interactions.
- [x] **P2.2 Tests.**
  - `MockPQC.sol` at `0x…0a01` / `0x…0a02` via `vm.etch`.
  - Unit tests for each error.
  - Fuzz on `amount` vs `perPayment` / `budget`.
  - Invariants:
    - I1 spent ≤ budget
    - I2 only payees receive
    - I3 no outflow without an active mandate
    - I4 a replayed nonce is rejected
    - I5 only the agent can call `pay`
  - Acceptance: `forge test` green, coverage ≥ 90% lines on the contract.
- [x] **P2.3 Real-signature test (done live, stronger than a fork test).** `scripts/live-sig-test.ts` against the deployed treasury: contract `messageFor` == library bytes; a real ML-DSA-87 owner signature accepted; raised budget, wrong nonce and a flipped bit each refused `BadSignature` (evidence/p2.json `p2.3-live-signature`).
- [x] **P2.4 Deploy.**
  - Owner opens an **unscoped** window → `forge script Deploy` (constructor: owner pk + account, agent account 0x, daily cap).
  - Fund it: 150 QOR + fUSD.
  - Owner then opens a **scoped** window for owner ops (targets: treasury).
  - Evidence: deploy transaction, `eth_getCode` size.
- [x] **P2.5a Agent window.** Owner (A's ML-DSA half) opens A's production window: `allowedTargets=[treasury]`, `maxTxs=200`, `maxValue=20 QOR`, `blocks=17280`. Re-open daily before expiry (sentinel alert). Evidence: window tx + REST window read.
- [x] **P2.5 Final rule.** Re-run the link or rule update with `allowed_evm_calls: ["0x<treasury>/0x<pay selector>"]` and limits sized to the demo (per-tx 1 uqor since `pay` moves contract funds, not account funds; the value cap is enforced in the treasury).
  - Record the rule JSON in DECISIONS.
  - Acceptance: `GET …/accounts/{agentAcct}` shows the rule.

## P3: `@kavach/guard` (90 min) ★★★★☆
Architecture: §9.2, §11; INTEGRATIONS.md.

- [x] **P3.1 Canonical mandate encoding** (`packages/core/mandate.ts`): zod schema, `encode()` gives bytes identical to the Solidity decoding. Golden-vector test shared with Foundry (`contracts/test/vectors/mandate.json`).
- [x] **P3.2 Sign, seal, open.** QoreSign hybrid sign; QoreSeal `seal({mode:'mlkem', recipients:[{mlkemPublicKey: agentKem}]})` / `open`. Tests: round-trip; tamper → fail.
- [x] **P3.3 Verify with stable codes.** Owner key read on chain (REST `/qorechain/pqc/v1/account/{owner}`, cached 60 s); nonce store (DB table or memory in tests). Codes: `M-OK, M-FORGED, M-TAMPERED, M-REPLAYED, M-EXPIRED, M-WRONG-CHAIN, M-WRONG-AGENT, M-CLASSICAL-ONLY, M-UNKNOWN-OWNER`. One test per code.
- [x] **P3.4 `execute()` + `classify()`.** Authorization signing, `auth_nonce` fetch, `executeEvmMsg`. `classify(txResponse)` → `{ok, code, reason, revertData}`; decodes `abstractaccount_execution_failed`, rule codes 5/10/11 and treasury revert selectors.
  - Tests: recorded tx JSON fixtures from P1.5.
- [x] **P3.5 Receipts.** `append`, `verifyChain` (ML-DSA-87 via `@noble/post-quantum` so the same code runs in the browser). Tests: 3-entry chain; a broken link is detected.
- [x] **P3.6 Link helper.** `link()` wrapping `linkAuthenticatorMsgs` + the possession proof; used by `scripts/link.ts`.

**Gate:** about 60 tests green; `pnpm --filter @kavach/guard build` produces ESM and types.

## P4: Agent (90 min) ★★★☆☆ ✅ 2 Dec (32 tests; real Groq fixtures: D-B8)
Architecture: §9.3, §13.

- [x] **P4.1 Groq client.** Two keys round-robin, timeout 12 s, 2 retries, cache (DB `llm_cache`). `KAVACH_LLM=fixture` reads `fixtures/*.json`.
- [x] **P4.2 Prompt + tools.** System prompt (architecture §13); tools `propose_payment`, `decline` with zod → JSON schema; strict parsing (invalid → decline).
- [x] **P4.3 Clamp.** A pure function over the mandate + treasury state; table tests (10 cases).
- [x] **P4.4 Act + receipt.** Plan → clamp → `guard.execute` → relayer → `classify` → receipt → DB run row. `guardOff` flag for the Arena only.
- [x] **P4.5 Record fixtures** (owner-approved, once): 3 models × 6 prompts (2 honest invoices, 4 attacks including a Morse-code / encoded injection like Grok × Bankr). Save to `fixtures/`.
  - Acceptance: the strong model declines all 4 attacks; the weak model is fooled by at least 1 (needed for the demo; if never fooled, keep the honest result and note it).

## P5: Backend: database, API, relayer, rate limits (90 min) ★★★☆☆
DATA-MODEL.md, API.md.

- [x] **P5.1 Drizzle schema + migration** for the tables in DATA-MODEL.md; seed one demo mandate row. `pnpm db:migrate` against Neon.
- [x] **P5.2 Server utilities.** `problem()` (RFC 9457), `withRoute()` (request id, zod, timing), `rateLimit(key, cost)` (token bucket in Postgres, `SELECT … FOR UPDATE`), `ipHash()`.
- [x] **P5.3 Relayer.**
  - Single-flight queue (Postgres advisory lock), sequence refresh on mismatch, fee cap, global budget, `relay(msg)` → tx result.
  - Template builders for the 6 "take" attacks (architecture §12).
- [x] **P5.4 Routes** (API.md): `/api/arena/{talk,take,scoreboard,attempts/:id}`, `/api/treasury`, `/api/mandates`, `/api/receipts`, `/api/proof`, `/api/cron/{sentinel,treasurer}`, `/api/health`. Each has a vitest route test with mocked chain and LLM.
- [x] **P5.5 Security headers + CSP** in `next.config.ts`; `noindex` on `/api`.
- **Acceptance:** `pnpm test` green; `curl /api/health` shows `{db:'ok', chain:'ok'}` locally and on a Vercel preview.

## P6: Evidence runs (60 min) ★★☆☆☆
**This is what wins "works" and "PQ correctness".** Every row → PROOF.md.

- [x] **P6.1 Allowed paths:**
  - mandate set on chain (`setMandate`)
  - agent pays a listed payee (receipt names the model)
  - second model pays a second invoice
- [x] **P6.2 Refusals, one transaction each:**
  - (T-L1) over the rule limit → code 5
  - (T-L2) over `perPayment` → `OverPerPayment`
  - (T-L3) after the authenticator expiry → refused (use a second short-lived key linked for 10 min)
  - (T-L4) direct `fUSD.transfer` → refused, target not listed
  - (T-L5) unlisted treasury selector → refused
  - (T-L6) native send → code 10
  - (T-M1) forged mandate → `BadSignature`
  - (T-M2) replayed mandate → `ReplayedNonce`
  - (T-W1) K1 calls fUSD.transfer → window target refusal
  - (T-W2) K1 sends QOR value to itself → window refusal
  - (T-W3) K1 after `maxTxs` reached on a 2-tx test window → refusal
  - (T-K1) published key tries to link a new key → refused (not delegable)
- [x] **P6.3 Mandate refusals off chain:** each `M-*` code exercised with a logged envelope hash.
- [x] **P6.4 Model runs:** the weak model fooled by an injected invoice → broadcast → treasury reverts `NotInMandate` (the headline transaction).
- [x] **P6.5 Scripts:**
  - `scripts/proof.ts` regenerates `PROOF.md` from `evidence/*.json`
  - `pnpm evidence` re-checks every hash through REST (no keys)
  - Acceptance: `pnpm evidence` shows all PASS.
- [x] **P6.6 Import drill evidence:** copy `evidence/{attack-log.json,summary.json,post-drill.json}` from https://github.com/Abhishek222983101/kavach-vault → `evidence/drill/`, plus the README credit.

## P7: UI (3 h) ★★★☆☆
DESIGN-SYSTEM.md, WORKFLOWS.md. Run `frontend-design` → component plan first (show the owner; fetch 21st components only after the OK).

- [x] **P7.1 Tokens and brand.** Kavach palette (DESIGN-SYSTEM §2) in `globals.css`, logo mark, favicon. Light and dark checked.
- [x] **P7.2 Landing** `(site)/page.tsx`, built exactly from `03-SYSTEM/LANDING.md`:
  1. hero: pipeline-hero nodes = threats → Kavach → refused
  2. kit marquee
  3. how it works (link → mandate → act → refuse)
  4. judge path ("Rob it in 60 seconds")
  5. incidents strip (sourced)
  6. live numbers (number-ticker from `/api/arena/scoreboard`)
  7. FAQ
  8. CTA
  9. halftone footer
- [x] **P7.3 Arena:** Take panel (6 attack cards, each → result card with transaction link and refusal reason), Talk panel (chat + model select + guard toggle + plan / tool-call view), scoreboard + recent attempts, share card.
- [x] **P7.4 Treasury:** balances, the active mandate (payees, caps, remaining), the policy card (window limits + rule JSON + authenticator expiry), the agent run log (tool-call UI), the owner-only panel (instructions for CLI / QoreX).
- [x] **P7.5 Proof:** requirement table → transactions; receipts verifier (runs in the browser); drill panel (0 of 410, balances live); kits list.
- [x] **P7.6 QA**: screenshots light/dark/390 px reviewed; axe 0 serious on 4 pages x 2 themes; shell-content grep clean; `impeccable detect` run against the live pages and its findings fixed (cream background replaced by a cool vault-steel paper, auto-scrolling marquee removed, line lengths capped, heading levels fixed). Competitor comparison done by text (Exa scan of Invoice Leash, AgentGuard PQ, Q-Guard Agent, see DECISIONS D-B28).
  - `node tools/shoot.mjs docs/screens/p7 / /arena /treasury /proof light` + dark + 390 px
  - compare with Steward and Peal Bidder screenshots
  - `npx impeccable detect`
  - axe 0 serious

## P8: Ops and quality (60 min) ★★☆☆☆
- [x] **P8.1 GitHub Actions cron:** `sentinel.yml` (*/10) and `treasurer.yml` (hourly) → POST with `CRON_SECRET`.
- [x] **P8.2 Telegram alerts**: implemented (`server/alerts.ts`, 4 tests); sends when `TELEGRAM_BOT_TOKEN` and `TELEGRAM_CHAT_ID` are set (owner creates the bot), otherwise alerts stay in the `alerts` table.
- [x] **P8.3 `packages/mcp`** + `/api/mcp` (cut line 5); test with `npx @modelcontextprotocol/inspector`.
- [x] **P8.4 `tools/verify-go`**: built on the QoreChain custody kit and qoresign Go modules; 21 of 21 native proof transactions verify (secp256k1 + ML-DSA-87; key registrations: secp256k1 + proof of possession); `TAMPER=1` makes all 21 fail; CI job added.
- [x] **P8.5 QoreScan CBOM** in CI (`npx @qorechain/qorescan scan --network testnet --out cbom.json`); gitleaks; `pnpm audit`.
- [x] **P8.6 Security pass**: manual review of routes, SQL, SSRF, secrets and auth (no highs; hardening listed in DECISIONS D-B22/D-B26); Slither run (3 expected results, reviewed in SECURITY.md); `ws` advisory fixed; gitleaks and `pnpm audit` in CI. The `/security-review` skill could not run (it needs `origin/HEAD`), so the same review was done by hand.
- [x] **P8.7 Deploy production** on Vercel; env set; migration run; `/api/health` green.

## P9: Ship (90 min) ★★☆☆☆ (by 23:00 IST)
- [x] **P9.1 README:**
  - pitch
  - "Rob it in 60 seconds" judge path
  - requirement table with transaction links
  - kits table
  - architecture diagram
  - run locally
  - credits: QoreChain kits, our NiryatIQ UI shell, our Kavach Vault drill entry, inspiration (Freysa, Coinbase Spend Permissions, ERC-7715)
- [x] **P9.2 Root docs:** THREAT_MODEL.md final, LIMITS.md, AI_USAGE.md (Claude Code built it; Groq models run the agent; what humans decided and verified).
- [ ] **P9.3 Video (needs the owner: recording + voice; script in docs/04-DELIVERY/VIDEO-SCRIPT.md) (≤ 3:00)** following the DEEP-CONTEXT pitch:
  - incident hook (0:00–0:15)
  - rob it: take + talk with the weak model fooled → refused (0:15–1:45)
  - owner mandate signed + sealed, agent pays (1:45–2:25)
  - proof + drill (2:25–3:00)
- [x] **P9.4 Cover image** 1920×1080.
- [ ] **P9.5 Project page (the NEW Kavach project, never the old Kavach Vault page):**
  - repo `kavach-arena`, title "Kavach", tagline
  - video, demo URL, image
  - **every address this project uses** (owner, agent account, relayer, treasury); not the drill addresses (they belong to the Kavach Vault entry)
  - kits and features ticked honestly; AI-Native + Campus + India
  - **Check again** → screenshot of the Verified list
- [ ] **P9.6 Make the repo public;** final `pnpm evidence` run; tag `v1.0.0`.

## Phase gate (every phase)
- Tests green (vitest dot, forge).
- Docs updated: BUILD-PLAN ticks, CURRENT-STATE, DECISIONS, PROOF.md for chain actions.
- `graft build .`
- **5-line status to the owner:** built · proven (hashes) · unproven · next · time left to 23:00.
