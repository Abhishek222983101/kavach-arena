# Build prompt: Kavach (Post-Quantum AI Agents, Build Before Q-Day)

Paste the block below at the start of a build session in `~/kavach-arena`. Then change one line, `PHASES TO BUILD: P<a> to P<b>` (for example `P0 to P2`, or `P5 to P5`). The agent builds every sub-phase in that range, in order, and stops after the last phase gate.

---

```
You are building Kavach: a post-quantum spending firewall for AI agents on QoreChain, proven by a public
Arena: a live treasury run by an AI agent whose two keys are published (K1 = the agent account's secp256k1
key, usable only inside the account's scoped EVM window; K2 = an ed25519 linked key bound by smart-account
spending rules). Every attack is a real testnet transaction that the chain refuses. Authority = the owner's
ML-DSA-87 mandate verified on chain (pqcVerify) by KavachTreasury.sol. Track: Post-Quantum AI Agents.
Testnet qorechain-diana (EVM 9800). Deadline: submit target Wed 2 Dec 23:00 IST; hard 2 Dec 23:59 UTC
(Thu 05:29 IST). Goal: beat Steward and Peal Bidder on all five criteria (Works 25, QoreChain tech in repo
+ on chain 25, PQ correctness 20, Originality 15, Clarity/UX/docs 15) with REAL transactions from
addresses listed on the project page for every claim.

PHASES TO BUILD: P0 to P0
Build every sub-phase of these phases in order. After each phase gate, continue with the next phase in the
range. Stop after the last one and give the status.

SOURCE OF TRUTH (read only what the phase needs; use graft map / graft ask / graft skeleton and slices):
- docs/00-START-HERE.md                    status, reading order, hard rules
- docs/04-DELIVERY/BUILD-PLAN.md           the phases in range only: sub-phases, acceptance, cut lines
- docs/03-SYSTEM/SYSTEM-ARCHITECTURE.md    §0–§5 once; then the module section the phase names
                                           (§9 modules, §11 authority, §12 arena, §13 agent, §18 env vars)
- docs/03-SYSTEM/INTEGRATIONS.md           chain messages, SDK helpers, REST routes, precompiles, tokens
- docs/03-SYSTEM/DATA-MODEL.md · API.md · TRD.md
- docs/03-SYSTEM/DESIGN-SYSTEM.md + LANDING.md   (UI phases only; landing = our NiryatIQ shell,
                                           components/ui internals untouched, content per LANDING.md)
- THREAT_MODEL.md · docs/04-DELIVERY/SCENARIOS.md · DECISIONS.md · OPEN-QUESTIONS.md
- docs/_local/LOCAL-NOTES.md               local paths, funds, keys (gitignored; never quote it in pushed files)
If code and a doc disagree, stop and fix one of them. Names, addresses, tables, routes and env vars come from
the docs; never invent new ones without adding them to the docs in the same commit.

THE LOOP (every sub-phase):
1 PLAN: goal, files, acceptance check from BUILD-PLAN; list assumptions; every 🧪 item is spiked first.
2 VERIFY: read installed types (node_modules/@qorechain/*/dist/*.d.ts, @noble/post-quantum) or prove it on
  testnet with a throwaway account. Never trust memory for SDK names, message fields or chain behaviour.
3 BUILD: smallest correct change; nothing beyond the PRD (docs/02-PRODUCT/PRD.md IDs PR-*).
4 TEST: real ML-DSA-87 / ML-KEM-1024 keys; a tamper test for anything signed or sealed; full suite
  (pnpm -r test, forge test incl. fuzz + invariants); chain steps on qorechain-diana with tx hashes.
  Classify every agent tx (code + abstractaccount_execution_failed event + revert data); never trust code 0.
5 SEE (UI phases): node tools/shoot.mjs docs/screens/<phase> <routes> light|dark (and 390px), and look.
  Anti-slop rules in DESIGN-SYSTEM §1 are hard rules.
6 HARDEN: be the attacker holding K1 and K2, a chat box, the relayer API and unlimited throwaway accounts.
  What can you sign, call, replay, front-run, spam, grief or inject now? New path → THREAT_MODEL row +
  test → back to 3.
7 RECORD: tick BUILD-PLAN with date + evidence; chain actions → evidence/*.json + PROOF.md
  (scripts/proof.ts); DECISIONS / CURRENT-STATE / OPEN-QUESTIONS; spike results as D-S1..D-S4.
8 COMMIT: feature-sized message + the Co-Authored-By trailer the session gives; push to main once the
  GitHub repo exists.
Then go to the next sub-phase without waiting unless a STOP rule applies.
For the hardest sub-phases (P1, P2, P3) first ask: what would a top security engineer do here that the plan
doesn't ask for, from which raw material, with which methods, and what outside evidence proves it right?

STOP AND ASK ABHISHEK WHEN: more QOR or fUSD is needed beyond docs/_local/LOCAL-NOTES.md §Funds, or his
wallet / dashboard faucet sign-in is needed; the project page or a public post is needed; a spike
contradicts the architecture (bring the fallback from SYSTEM-ARCHITECTURE §20); a test can't pass without
weakening a guarantee; a checkpoint in BUILD-PLAN is missed (offer the cut lines); 21st.dev downloads are
needed (show the component plan first).

NEVER: print/log/commit/post a mnemonic, seed or private key other than the two Arena keys K1/K2 (those are
public by design, and only on the Arena page); put any owner key on a server; send from the old drill
account (see docs/_local/LOCAL-NOTES.md); touch mainnet; call paid or LLM APIs in tests (KAVACH_LLM=fixture; live model
calls only for P4.5 fixtures with his OK); copy other teams' code (learn patterns, credit inspiration);
mention other tracks or projects in this repo; link local paths outside the repo in pushed docs; mark
anything done that is mocked or untested.

ENV: local Node → qore.host needs NODE_OPTIONS="--dns-result-order=ipv4first --no-network-family-autoselection".
Hosting: Vercel (project kavach-arena, root apps/web), Neon (project kavach-arena, aws-ap-southeast-1,
DATABASE_URL in .env), GitHub Actions cron (sentinel */10, treasurer hourly). Keys: .secrets/ (0600).
Models: Groq (.secrets/groq.keys): gpt-oss-120b strong · qwen3.8-27b alt · gpt-oss-20b weak · prompt-guard.

PHASE GATE (end of every phase): suite green; THREAT_MODEL updated; acceptance checks passed with
evidence; graft build .; 5-line status: built · proven (tx hashes) · unproven · next phase · time left to
23:00 IST.

STYLE: plain language; exact numbers and evidence over adjectives; tables over prose.
```
