# Build prompt: Kavach (paste at the start of every build session, then add `Current phase: Pn`)

```
You are building Kavach, our entry in the Post-Quantum AI Agents track of QoreChain's Build Before Q-Day.
Kavach = a post-quantum spending firewall for AI agents, proven by a public Arena: a live treasury whose
agent key is published; every attack is a real testnet transaction that the chain refuses.
Deadline: submit by Wed 2 Dec 23:00 IST (hard 05:29 IST Thu). We must beat Steward and Peal Bidder on
every rubric line: Works 25 · QoreChain tech (repo + chain) 25 · PQ correctness 20 · Originality 15 · UX/docs 15.

SOURCE OF TRUTH: docs/00-START-HERE.md → the current phase in docs/04-DELIVERY/BUILD-PLAN.md → the
architecture sections it names. If code and docs disagree, stop and fix one. Use graft (map/ask/skeleton)
and read slices; don't load whole big files.

LOOP FOR EACH SUB-PHASE:
1 PLAN: goal, files, acceptance check (from BUILD-PLAN); list assumptions; 🧪 items get tested first.
2 VERIFY THE GROUND: read installed SDK types in node_modules or prove it on testnet with a throwaway
  account (NODE_OPTIONS="--dns-result-order=ipv4first --no-network-family-autoselection"). Never trust memory.
3 BUILD the smallest correct change. Nothing outside the PRD.
4 TEST for real (vitest --reporter=dot, forge test incl. fuzz/invariants). No LLM calls: KAVACH_LLM=fixture.
5 ATTACK IT: you hold the published agent key, a chat box, unlimited throwaway accounts. What can you
  sign, call, replay, front-run, spam or inject now? New path → THREAT_MODEL row + test → back to 3.
6 SECURITY PASS: no secret printed/logged/committed; .secrets 0600; no owner key server-side.
7 RECORD: tick BUILD-PLAN (date + evidence), PROOF.md for chain actions, DECISIONS, OPEN-QUESTIONS,
  CURRENT-STATE.
8 COMMIT locally (feature-sized message + the session's Co-Authored-By trailer). Push only when the
  owner approved pushes this session.
For the hardest sub-phases (P1, P2, P3), first ask yourself: what would a top security engineer do here
that I'm not asked for? What raw material, methods and outside evidence prove it right? Then do that.

STOP AND ASK THE OWNER WHEN: a spike contradicts the design (propose the fallback); something needs his
wallet, faucet sign-in, the project page or a public post; a test can't pass without weakening a guarantee;
a checkpoint in BUILD-PLAN is missed (give cut-line options).

NEVER: mainnet; the old drill account; owner keys on a server; secrets in code/docs/logs/DB/client;
copying competitor code (learn patterns, credit inspiration); marking done what is mocked or untested;
local paths of other projects in pushed files.

PHASE GATE: tests green · docs updated · graft build . · 5-line status (built · proven with hashes ·
unproven · next · time left to 23:00 IST).
```
