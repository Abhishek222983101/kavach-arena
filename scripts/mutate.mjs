// Mutation testing for KavachTreasury: inject one bug at a time and check the test suite catches it.
// Usage: pnpm mutate   (needs forge). Restores the contract in all cases. Writes evidence/mutation.json.
import { readFileSync, writeFileSync, copyFileSync, mkdirSync, unlinkSync } from "node:fs";
import { spawnSync } from "node:child_process";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const file = join(root, "contracts/src/KavachTreasury.sol");
const backup = join(root, "contracts/.mutate-backup.sol");
const M = (name, find, replace, nth = 0) => ({ name, find, replace, nth });
const ALL = (name, find, replace) => ({ name, find, replace, all: true });

const mutants = [
  M("agent check removed", "msg.sender != AGENT", "false"),
  M("freeze check removed", "if (frozen) revert Frozen();", ""),
  M("unknown-mandate check removed (pay)", "if (!m.exists) revert UnknownMandate();", ""),
  M("revoked check removed", "if (m.revoked) revert NotActive();", ""),
  M("start time ignored", "block.timestamp < m.notBefore", "false"),
  M("expiry ignored", "block.timestamp > m.expiry", "false"),
  M("zero amount allowed (pay)", "if (amount == 0) revert ZeroAmount();", "", 1),
  M("zero amount allowed (deposit)", "if (amount == 0) revert ZeroAmount();", "", 0),
  M("payee list ignored", "!isPayee[id][to]", "false"),
  M("per-payment cap ignored", "amount > m.perPayment", "false"),
  M("per-payment cap off by one", "amount > m.perPayment", "amount >= m.perPayment"),
  M("budget ignored", "newSpent > m.budget", "false"),
  M("budget off by one", "newSpent > m.budget", "newSpent >= m.budget"),
  M("daily cap ignored", "d > m.dailyCap", "false"),
  M("daily cap not recorded", "spentOnDay[id][day] = d;", ""),
  M("spent not recorded", "m.spent = newSpent;", ""),
  M("owner key hash unchecked", "keccak256(pk) != OWNER_KEY_HASH", "false"),
  M("deadline ignored", "deadline < block.timestamp", "false"),
  M("length checks removed", "pk.length != PK_LEN || sig.length != SIG_LEN", "false"),
  M("signature not verified", "!PQC.pqcVerify(pk, sig, messageFor(action, nonce, deadline, payload))", "false"),
  M("on-chain key status ignored", "!(reg && algo == ALGO_MLDSA87 && pop && keccak256(onchain) == OWNER_KEY_HASH)", "false"),
  M("nonce not advanced (replay)", "ownerNonce = nonce + 1;", ""),
  ALL("chain id dropped from signed message", "abi.encode(DOMAIN, block.chainid,", "abi.encode(DOMAIN, uint256(1),"),
  ALL("contract address dropped from signed message", "address(this), action, nonce", "address(0), action, nonce"),
  M("reentrancy guard removed", "if (_lock != 1) revert Reentrancy();", ""),
  M("native transfer failure ignored", "if (!ok) revert TransferFailed();", ""),
  M("token false return ignored", "!ok || (ret.length != 0 && !abi.decode(ret, (bool)))", "!ok", 0),
  M("zero payee allowed", "payees[i] == address(0)", "false"),
  M("empty payee list allowed", "payees.length == 0 ||", ""),
  M("payee list not capped", "payees.length > MAX_PAYEES", "false"),
  M("budget below per-payment allowed", "budget < perPayment", "false"),
  M("expiry before start allowed", "expiry <= notBefore", "false"),
  M("revoke does nothing", "_mandates[id].revoked = true;", ""),
  M("freeze does nothing", "frozen = true;", "frozen = false;"),
  M("unfreeze does nothing", "frozen = false;\n        emit FrozenSet(false);", "emit FrozenSet(false);"),
];

const original = readFileSync(file, "utf8");
copyFileSync(file, backup);
const results = [];
const apply = (src, m) => {
  if (m.all) { if (!src.includes(m.find)) throw new Error(`pattern not found: ${m.name}`); return src.split(m.find).join(m.replace); }
  let idx = -1;
  for (let i = 0; i <= m.nth; i++) idx = src.indexOf(m.find, idx + 1);
  if (idx < 0) throw new Error(`pattern not found: ${m.name}`);
  return src.slice(0, idx) + m.replace + src.slice(idx + m.find.length);
};
try {
  const base = spawnSync("forge", ["test", "-q"], { cwd: join(root, "contracts"), encoding: "utf8" });
  if (base.status !== 0) throw new Error("the unmodified suite must pass first:\n" + base.stdout + base.stderr);
  for (const m of mutants.filter((x) => !process.env.ONLY || x.name.includes(process.env.ONLY))) {
    writeFileSync(file, apply(original, m));
    const r = spawnSync("forge", ["test", "-q", "--fail-fast"], { cwd: join(root, "contracts"), encoding: "utf8" });
    const compileError = /Compiler run failed|Error: /.test(r.stdout + r.stderr) && !/Failing tests|FAIL/.test(r.stdout + r.stderr);
    const caught = r.status !== 0 && !compileError;
    const by = (r.stdout.match(/\[FAIL[^\]]*\]\s+(\S+)/) || [])[1] ?? (compileError ? "compile error" : "");
    if (process.env.DEBUG) console.log(r.status, r.stdout.slice(-600), r.stderr.slice(-300));
    results.push({ mutant: m.name, caught, by });
    console.log(`${caught ? "caught  " : "SURVIVED"}  ${m.name}${by ? "  <- " + by : ""}`);
  }
} finally {
  copyFileSync(backup, file);
  unlinkSync(backup);
}
const caught = results.filter((r) => r.caught).length;
console.log(`\n${caught}/${results.length} injected bugs caught by the tests`);
mkdirSync(join(root, "evidence"), { recursive: true });
writeFileSync(join(root, "evidence/mutation.json"), JSON.stringify({ total: results.length, caught, results }, null, 2) + "\n");
if (caught !== results.length) process.exitCode = 1;
