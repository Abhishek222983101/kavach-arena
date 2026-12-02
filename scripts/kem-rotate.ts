// Derive the agent's ML-KEM-1024 key from a QoreSeal seed (so open() works) and (re)register it on chain.
import fs from "node:fs";
import path from "node:path";
import { randomBytes } from "node:crypto";
import { msg } from "@qorechain/sdk";
import { sealKeysFromSeed } from "@qorechain/qoreseal";
import { loadAccount, sendMsgs, SECRETS_DIR, toHex, record } from "@kavach/core";

const file = path.join(SECRETS_DIR, "agent-seal.json");
if (!fs.existsSync(file)) fs.writeFileSync(file, JSON.stringify({ seedHex: toHex(randomBytes(32)) }) + "\n", { mode: 0o600, flag: "wx" });
const seed = Uint8Array.from(Buffer.from(JSON.parse(fs.readFileSync(file, "utf8")).seedHex, "hex"));
const keys = sealKeysFromSeed(seed);
const agent = await loadAccount("agent");
const r = await sendMsgs(agent, [msg.pqc.registerKemKey({ sender: agent.address, algorithmId: 2, publicKey: keys.mlkemPublicKey })], { gas: 800000, feeUqor: 81000 });
console.log("agent KEM (QoreSeal-derived) registered", r.deliverCode, r.hash, r.log);
record("p1.json", "kem-agent-sealkeys", { account: agent.address, hash: r.hash, code: r.deliverCode, proves: "agent's ML-KEM-1024 key (derived with QoreSeal) registered; replaces the earlier key" });
const rest = await fetch("https://api-testnet.qore.host/qorechain/pqc/v1/kem/" + agent.address).then((x) => x.json());
console.log("on chain key matches derived:", JSON.stringify(rest).includes(Buffer.from(keys.mlkemPublicKey).toString("base64").slice(0, 24)));
