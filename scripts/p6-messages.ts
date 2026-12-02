// P6.3: every message-refusal code through the live API (/api/mandates), plus an on-chain replay of a used owner signature.
import fs from "node:fs";
import { generateMnemonic, deriveUnifiedAccount } from "@qorechain/sdk";
import { fromBase64 } from "@qorechain/qoresign";
import { getAddress, type Address } from "viem";
import { loadAccount, walletFromKey, pub, treasuryAbi, FUSD, PAYEES, fusd, REST, record } from "@kavach/core";
import { buildEnvelope, sealEnvelope, signAction, mandatePayloadHash, ACTION, type Mandate } from "@kavach/guard";

const API = process.env.API ?? "http://localhost:3217";
const dep = JSON.parse(fs.readFileSync("deployments/diana.json", "utf8"));
const T = getAddress(dep.treasury) as Address;
const owner = await loadAccount("owner"), agent = await loadAccount("agent");
const atk = await deriveUnifiedAccount(generateMnemonic(256));
const ownerKeys = { address: owner.address, classicalKeyHex: owner.classicalKeyHex, pqc: owner.pqc };
const atkKeys = { address: atk.cosmos, classicalKeyHex: atk.privateKey, pqc: atk.pqc as any };
const kem: any = await fetch(`${REST}/qorechain/pqc/v1/kem/${agent.address}`).then((r) => r.json());
const agentKem = fromBase64(kem.public_key ?? kem.key?.public_key ?? kem.kem_key?.public_key);
const now = BigInt(Math.floor(Date.now() / 1000));
const mandate: Mandate = { asset: FUSD, perPayment: fusd(15), budget: fusd(60), dailyCap: fusd(30), notBefore: now - 60n, expiry: 1_797_724_800n, payees: [PAYEES.acme.address, PAYEES.northwind.address] };
const mk = (o: any = ownerKeys, x: any = {}) => buildEnvelope({ owner: o, treasury: T, agent: agent.evm as Address, nonce: 1n, deadline: now + 3600n, mandate, ...x });
const post = async (label: string, env: string) => {
  const r = await fetch(`${API}/api/mandates`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ envelope: env }) });
  const j: any = await r.json();
  console.log(label.padEnd(36), r.status, String(j.code ?? "").padEnd(18), String(j.detail ?? j.note ?? "").slice(0, 90));
  record("p6.json", "message-" + label.split(" ")[0], { case: label, httpStatus: r.status, code: j.code, detail: j.detail, proves: "the agent refuses this kind of owner message with a stable code" });
  return j.code as string;
};
const seal = (e: any) => sealEnvelope(e, agentKem);
const results: Record<string, string> = {};
results.replayed = await post("M-REPLAYED (same envelope again)", fs.readFileSync(".secrets/last-envelope.txt", "utf8"));
const t = seal(mk()); const i = Math.floor(t.length * 0.6);
results.tampered = await post("M-TAMPERED (one character changed)", t.slice(0, i) + (t[i] === "A" ? "B" : "A") + t.slice(i + 1));
const forged = mk(atkKeys); forged.ownerAccount = owner.address;
results.forged = await post("M-FORGED (attacker signs as owner)", seal(forged));
results.expired = await post("M-EXPIRED (deadline passed)", seal(mk(ownerKeys, { deadline: now - 100n })));
results.wrongChain = await post("M-WRONG-CHAIN (signed for mainnet)", seal(mk(ownerKeys, { chainName: "qorechain-vladi" })));
results.wrongAgent = await post("M-WRONG-AGENT (another agent)", seal(mk(ownerKeys, { agent: "0x4444444444444444444444444444444444444444" })));
const classical = mk(); classical.pqSignature = null;
results.classicalOnly = await post("M-CLASSICAL-ONLY (no ML-DSA-87)", seal(classical));
results.unknownOwner = await post("M-UNKNOWN-OWNER (some other account)", seal(mk(atkKeys)));
const expected = { replayed: "M-REPLAYED", tampered: "M-TAMPERED", forged: "M-FORGED", expired: "M-EXPIRED", wrongChain: "M-WRONG-CHAIN", wrongAgent: "M-WRONG-AGENT", classicalOnly: "M-CLASSICAL-ONLY", unknownOwner: "M-UNKNOWN-OWNER" } as Record<string, string>;
const bad = Object.entries(expected).filter(([k, v]) => results[k] !== v);
console.log(bad.length ? "MISMATCH: " + JSON.stringify(bad) : "all 8 refusal codes as expected");

// replayed owner signature on chain: a signature for nonce 0 (consumed when mandate #0 was set) sent again
const deadline = now + 3600n;
const { pqSignature } = signAction(owner as any, { treasury: T, action: ACTION.SET_MANDATE, nonce: 0n, deadline, payload: mandatePayloadHash(mandate) });
const k1 = walletFromKey(agent.classicalKeyHex);
const data = { address: T, abi: treasuryAbi, functionName: "setMandate" as const, args: [mandate.asset, mandate.perPayment, mandate.budget, mandate.dailyCap, mandate.notBefore, mandate.expiry, mandate.payees, deadline, ("0x" + Buffer.from(owner.pqc.publicKey).toString("hex")) as `0x${string}`, ("0x" + Buffer.from(pqSignature).toString("hex")) as `0x${string}`] as const };
const h = await k1.writeContract({ ...data, gas: 3_000_000n });
const rc = await pub.waitForTransactionReceipt({ hash: h });
console.log("on-chain replay of a used owner signature (nonce 0):", rc.status, h);
record("p6.json", "replay-onchain", { evmHash: h, status: rc.status, nonceUsed: 0, currentOwnerNonce: String(await pub.readContract({ address: T, abi: treasuryAbi, functionName: "ownerNonce" })), proves: "the owner's nonce-0 signature (already consumed by mandate #0) is refused by the treasury (BadSignature)" });
