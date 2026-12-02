// P1.2: fund the Kavach accounts from the Kavach funder (budget in docs/_local/LOCAL-NOTES.md). Prints hashes only.
import os from "node:os";
import path from "node:path";
import { loadAccount, loadAccountFromFile, balance, bankSend, qor, fmt, record } from "@kavach/core";

const FUNDER_FILE = process.env.FUNDER_MNEMONIC_FILE ?? path.join(os.homedir(), "kavach-vault/.secrets/funder.mnemonic");
const TARGETS: Record<string, number> = { owner: 150, agent: 60, relayer: 120 };

const funder = await loadAccountFromFile("funder", FUNDER_FILE);
console.log("funder", funder.address, fmt(await balance(funder.address)));
for (const [name, target] of Object.entries(TARGETS)) {
  const a = await loadAccount(name);
  const have = await balance(a.address);
  const need = qor(target) - have;
  if (need <= 0n) { console.log(name, "already funded", fmt(have)); continue; }
  const r = await bankSend(funder, a.address, need, { gas: 400000, feeUqor: 41000 });
  console.log(name, a.address, "sent", fmt(need), "code", r.deliverCode, r.hash);
  record("p1.json", `fund-${name}`, { to: a.address, uqor: need.toString(), hash: r.hash, code: r.deliverCode, proves: `funding of ${name}` });
}
console.log("funder after", fmt(await balance(funder.address)));
