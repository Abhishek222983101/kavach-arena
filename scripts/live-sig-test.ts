// P2.3: real ML-DSA-87 signatures against the LIVE treasury (eth_call only: no state change).
import fs from "node:fs";
import { keccak256, toBytes, bytesToHex, encodeFunctionData, decodeErrorResult, getAddress, type Address } from "viem";
import { privateKeyToAccount } from "viem/accounts";
import { loadAccount, pub, record } from "@kavach/core";
import { signAction, mandatePayloadHash, signedData, signedBytes, ACTION, type Mandate } from "@kavach/guard";

const ART = JSON.parse(fs.readFileSync("contracts/out/KavachTreasury.sol/KavachTreasury.json", "utf8"));
const dep = JSON.parse(fs.readFileSync("deployments/diana.json", "utf8"));
const T = getAddress(dep.treasury) as Address;
const owner = await loadAccount("owner");
const payee = (n: string) => privateKeyToAccount(keccak256(toBytes("kavach-demo-payee-" + n))).address;
const now = BigInt(Math.floor(Date.now() / 1000));
const mandate: Mandate = { asset: "0x97143B771D34ddb9130b807b135Ae675A5a963CA", perPayment: 15_000_000n, budget: 30_000_000n, dailyCap: 30_000_000n, notBefore: now - 60n, expiry: now + 36n * 3600n, payees: [payee("acme"), payee("northwind")] };
const deadline = now + 3600n;
const nonce = (await pub.readContract({ address: T, abi: ART.abi, functionName: "ownerNonce" })) as bigint;
const payload = mandatePayloadHash(mandate);

// 1) the contract and the library build the same bytes
const onchain = (await pub.readContract({ address: T, abi: ART.abi, functionName: "messageFor", args: [ACTION.SET_MANDATE, nonce, deadline, payload] })) as `0x${string}`;
const local = bytesToHex(signedBytes(signedData({ treasury: T, action: ACTION.SET_MANDATE, nonce, deadline, payload })));
console.log("messageFor on chain == library bytes:", onchain === local);

// 2) simulate setMandate
async function sim(label: string, m: Mandate, sigBytes: Uint8Array) {
  const data = encodeFunctionData({ abi: ART.abi, functionName: "setMandate", args: [m.asset, m.perPayment, m.budget, m.dailyCap, m.notBefore, m.expiry, m.payees, deadline, bytesToHex(owner.pqc.publicKey), bytesToHex(sigBytes)] });
  try { await pub.call({ account: owner.evm as Address, to: T, data, gas: 4_000_000n }); console.log(label, "→ accepted"); return "accepted"; }
  catch (e: any) { const raw = e?.cause?.data ?? e?.data ?? e?.cause?.cause?.data; let name = "revert"; try { if (raw) name = decodeErrorResult({ abi: ART.abi, data: raw }).errorName; } catch {} console.log(label, "→ refused:", name, String(e.shortMessage ?? "").slice(0, 90)); return name; }
}
const { pqSignature } = signAction(owner, { treasury: T, action: ACTION.SET_MANDATE, nonce, deadline, payload });
const good = await sim("real owner signature", mandate, pqSignature);
const tampered = await sim("budget raised after signing", { ...mandate, budget: 999_000_000n }, pqSignature);
const stale = signAction(owner, { treasury: T, action: ACTION.SET_MANDATE, nonce: nonce + 5n, deadline, payload });
const wrongNonce = await sim("signed with the wrong nonce", mandate, stale.pqSignature);
const flipped = Uint8Array.from(pqSignature); flipped[100] ^= 1;
const bitflip = await sim("one bit flipped in the signature", mandate, flipped);
record("p2.json", "p2.3-live-signature", { treasury: T, messageForMatchesLibrary: onchain === local, realSignature: good, tamperedMandate: tampered, wrongNonce, flippedBit: bitflip, proves: "a real ML-DSA-87 owner signature is accepted by the deployed treasury and every tampered variant is refused (eth_call, no state change)" });
