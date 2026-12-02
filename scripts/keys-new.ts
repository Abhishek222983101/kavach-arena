// P1.1: create the Kavach accounts and keys. Secrets go to .secrets/ (0600); only addresses and PUBLIC keys are printed.
import fs from "node:fs";
import path from "node:path";
import { randomBytes } from "node:crypto";
import { generateMnemonic } from "@qorechain/sdk";
import { ed25519 } from "@noble/curves/ed25519.js";
import { ml_dsa87 } from "@noble/post-quantum/ml-dsa.js";
import { ml_kem1024 } from "@noble/post-quantum/ml-kem.js";
import { loadAccount, SECRETS_DIR, toHex } from "@kavach/core";

fs.mkdirSync(SECRETS_DIR, { recursive: true, mode: 0o700 });
const put = (file: string, data: string) => {
  const p = path.join(SECRETS_DIR, file);
  if (fs.existsSync(p)) return false;
  fs.writeFileSync(p, data, { mode: 0o600, flag: "wx" });
  return true;
};

// Hybrid accounts: owner (offline authority), agent account A (K1 = its classical key), relayer (pays fees).
for (const name of ["owner", "agent", "relayer"]) put(`${name}.mnemonic`, generateMnemonic(256) + "\n");

// K2: ed25519 linked key (published by design in the Arena).
if (!fs.existsSync(path.join(SECRETS_DIR, "k2.json"))) {
  const seed = randomBytes(32);
  put("k2.json", JSON.stringify({ seedHex: toHex(seed), pubkeyHex: toHex(ed25519.getPublicKey(seed)) }) + "\n");
}
// Receipt key: ML-DSA-87 (signs the receipt chain, server side).
if (!fs.existsSync(path.join(SECRETS_DIR, "receipt.json"))) {
  const seed = randomBytes(32);
  put("receipt.json", JSON.stringify({ seedHex: toHex(seed), publicKeyHex: toHex(ml_dsa87.keygen(seed).publicKey) }) + "\n");
}
// Agent KEM key: ML-KEM-1024 (owner orders are sealed to it).
if (!fs.existsSync(path.join(SECRETS_DIR, "agent-kem.json"))) {
  const k = ml_kem1024.keygen();
  put("agent-kem.json", JSON.stringify({ secretKeyHex: toHex(k.secretKey), publicKeyHex: toHex(k.publicKey) }) + "\n");
}

const out: Record<string, unknown> = {};
for (const name of ["owner", "agent", "relayer"]) {
  const a = await loadAccount(name);
  out[name] = { native: a.address, evm: a.evm };
}
out.k2PublicKeyHex = JSON.parse(fs.readFileSync(path.join(SECRETS_DIR, "k2.json"), "utf8")).pubkeyHex;
out.receiptPublicKeyHex = JSON.parse(fs.readFileSync(path.join(SECRETS_DIR, "receipt.json"), "utf8")).publicKeyHex.slice(0, 16) + "…";
out.agentKemPublicKeyHex = JSON.parse(fs.readFileSync(path.join(SECRETS_DIR, "agent-kem.json"), "utf8")).publicKeyHex.slice(0, 16) + "…";
console.log(JSON.stringify(out, null, 2));
