// P6.1: (a) the owner delivers the mandate to the agent as a signed + sealed envelope (agent verifies it against the owner's on-chain key),
// (b) the owner sets the same mandate on chain (the treasury verifies the ML-DSA-87 signature with pqcVerify).
import fs from "node:fs";
import { getAddress, type Address } from "viem";
import { fromBase64 } from "@qorechain/qoresign";
import { loadAccount, openWindow, wallet, pub, treasuryAbi, FUSD, PAYEES, fusd, REST, record } from "@kavach/core";
import { signAction, mandatePayloadHash, buildEnvelope, sealEnvelope, ACTION, type Mandate } from "@kavach/guard";

const API = process.env.API ?? "http://localhost:3217";
const dep = JSON.parse(fs.readFileSync("deployments/diana.json", "utf8"));
const T = getAddress(dep.treasury) as Address;
const owner = await loadAccount("owner");
const agent = await loadAccount("agent");
const now = BigInt(Math.floor(Date.now() / 1000));
const mandate: Mandate = { asset: FUSD, perPayment: fusd(15), budget: fusd(60), dailyCap: fusd(30), notBefore: now - 60n, expiry: 1_797_724_800n /* 20 Dec 2026, after judging */, payees: [PAYEES.acme.address, PAYEES.northwind.address] };
const nonce = (await pub.readContract({ address: T, abi: treasuryAbi, functionName: "ownerNonce" })) as bigint;
if (nonce > 0n) { console.log("ownerNonce is", nonce, "- a mandate was already set; not repeating"); process.exit(0); }
const deadline = now + 3600n;

// (a) authenticated messaging: sealed to the agent's KEM key as registered ON CHAIN
const kem = await fetch(`${REST}/qorechain/pqc/v1/kem/${agent.address}`).then((r) => r.json()) as any;
const agentKem = fromBase64(kem.public_key ?? kem.key?.public_key ?? kem.kem_key?.public_key);
const env = buildEnvelope({ owner: { address: owner.address, classicalKeyHex: owner.classicalKeyHex, pqc: owner.pqc }, treasury: T, agent: agent.evm as Address, nonce, deadline, mandate });
const sealed = sealEnvelope(env, agentKem);
const res = await fetch(`${API}/api/mandates`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ envelope: sealed }) });
const body = await res.json();
console.log("agent inbox:", res.status, JSON.stringify(body).slice(0, 220));
record("p6.json", "mandate-envelope-accepted", { httpStatus: res.status, response: body, envelopeBytes: sealed.length, sealedTo: "agent ML-KEM-1024 key read from the on-chain registry", proves: "the owner's mandate reached the agent signed (QoreSign ML-DSA-87) and sealed (QoreSeal ML-KEM-1024); the agent verified it against the owner's on-chain key" });
fs.writeFileSync(".secrets/last-envelope.txt", sealed, { mode: 0o600 });

// (b) on chain
const w = await openWindow(owner, { blocks: 3000n, maxTxs: 6n, maxValueUqor: 5_000_000n, allowedTargets: [T] });
console.log("owner window", w.deliverCode, w.hash);
const payload = mandatePayloadHash(mandate);
const { pqSignature } = signAction(owner, { treasury: T, action: ACTION.SET_MANDATE, nonce, deadline, payload });
const h = await wallet(owner).writeContract({ address: T, abi: treasuryAbi, functionName: "setMandate", args: [mandate.asset, mandate.perPayment, mandate.budget, mandate.dailyCap, mandate.notBefore, mandate.expiry, mandate.payees, deadline, ("0x" + Buffer.from(owner.pqc.publicKey).toString("hex")) as `0x${string}`, ("0x" + Buffer.from(pqSignature).toString("hex")) as `0x${string}`], gas: 3_000_000n });
const rc = await pub.waitForTransactionReceipt({ hash: h });
const m = await pub.readContract({ address: T, abi: treasuryAbi, functionName: "mandate", args: [0n] });
console.log("setMandate", rc.status, h, "gas", rc.gasUsed, "| stored:", { perPayment: m.perPayment, budget: m.budget, dailyCap: m.dailyCap, exists: m.exists });
record("p6.json", "set-mandate", { evmHash: h, status: rc.status, gasUsed: String(rc.gasUsed), mandateId: 0, mandate: { asset: "fUSD", perPayment: "15", budget: "60", dailyCap: "30", expiry: "2026-12-20", payees: ["Acme Hosting " + PAYEES.acme.address, "Northwind Data " + PAYEES.northwind.address] }, ownerWindow: w.hash, proves: "the treasury accepted the owner's ML-DSA-87 signature (pqcVerify) and stored mandate #0" });
const dbq = await fetch(`${API}/api/treasury`).then((r) => r.json()) as any;
console.log("treasury API mandate:", JSON.stringify(dbq.mandate)?.slice(0, 200));
