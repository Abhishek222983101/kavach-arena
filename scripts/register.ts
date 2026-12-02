// P1.3: register ML-DSA-87 keys (proof of possession) for owner, agent and relayer, and the agent's ML-KEM-1024 key.
import fs from "node:fs";
import path from "node:path";
import { msg } from "@qorechain/sdk";
import { loadAccount, registerKey, sendMsgs, pqcRecord, fromHex, SECRETS_DIR, record } from "@kavach/core";

for (const name of ["owner", "agent", "relayer"]) {
  const a = await loadAccount(name);
  const r = await registerKey(a);
  const rec = await pqcRecord(a.address);
  console.log(name, a.address, r.alreadyRegistered ? "already registered" : `registered code ${(r as any).deliverCode} ${(r as any).hash}`, "found:", rec.found, "possession:", rec.account?.possession_proven);
  record("p1.json", `pqc-${name}`, { account: a.address, hash: (r as any).hash ?? null, code: (r as any).deliverCode ?? null, found: rec.found, possessionProven: rec.account?.possession_proven, proves: `ML-DSA-87 key of ${name} registered with proof of possession` });
}

const agent = await loadAccount("agent");
const kem = JSON.parse(fs.readFileSync(path.join(SECRETS_DIR, "agent-kem.json"), "utf8"));
const m = msg.pqc.registerKemKey({ sender: agent.address, algorithmId: 2, publicKey: fromHex(kem.publicKeyHex) });
const r = await sendMsgs(agent, [m], { gas: 800000, feeUqor: 81000 });
console.log("agent KEM", r.deliverCode, r.hash, r.log);
record("p1.json", "kem-agent", { account: agent.address, hash: r.hash, code: r.deliverCode, log: r.log, proves: "agent ML-KEM-1024 encryption key registered (owner orders are sealed to it)" });
