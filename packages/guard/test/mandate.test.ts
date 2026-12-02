import { describe, it, expect, beforeAll } from "vitest";
import fs from "node:fs";
import path from "node:path";
import { generateMnemonic, deriveUnifiedAccount } from "@qorechain/sdk";
import { generateSealKeys, type SealKeyPair } from "@qorechain/qoreseal";
import { hexToBytes, type Address } from "viem";
import { buildEnvelope, sealEnvelope, verifyEnvelope, MemoryNonceStore, signedData, signedBytes, mandatePayloadHash, ACTION, type Mandate, type OwnerKeys, type VerifyCtx } from "../src/index.js";

const TREASURY = "0x2222222222222222222222222222222222222222" as Address;
const AGENT = "0x3333333333333333333333333333333333333333" as Address;
const NOW = 1_800_000_000n;
const mandate: Mandate = { asset: "0x97143B771D34ddb9130b807b135Ae675A5a963CA", perPayment: 15_000_000n, budget: 30_000_000n, dailyCap: 30_000_000n, notBefore: NOW, expiry: NOW + 86_400n, payees: ["0x0000000000000000000000000000000000000b0b"] };

let owner: OwnerKeys, attacker: OwnerKeys, keys: SealKeyPair, ctx: VerifyCtx;
const ownerFrom = async (): Promise<OwnerKeys> => { const a = await deriveUnifiedAccount(generateMnemonic(256)); return { address: a.cosmos, classicalKeyHex: a.privateKey, pqc: a.pqc as any }; };
const mk = (o = owner, extra: Partial<Parameters<typeof buildEnvelope>[0]> = {}) => buildEnvelope({ owner: o, treasury: TREASURY, agent: AGENT, nonce: 0n, deadline: NOW + 3600n, mandate, ...extra });

beforeAll(async () => {
  owner = await ownerFrom(); attacker = await ownerFrom(); keys = generateSealKeys();
  ctx = { keys, treasury: TREASURY, agent: AGENT, ownerAccount: owner.address, ownerPqPublicKey: () => owner.pqc.publicKey, nonces: new MemoryNonceStore(), now: () => NOW };
});
const fresh = (): VerifyCtx => ({ ...ctx, nonces: new MemoryNonceStore() });

describe("golden vector (shared with the Solidity test)", () => {
  it("reproduces the committed signed bytes", () => {
    const v = JSON.parse(fs.readFileSync(path.resolve(__dirname, "../../../contracts/test/vectors/mandate.json"), "utf8"));
    const data = signedData({ treasury: v.treasury, action: v.action, nonce: BigInt(v.nonce), deadline: BigInt(v.deadline), payload: v.payload });
    expect(Buffer.from(data).toString("hex")).toBe(v.signedDataHex.slice(2));
    expect(Buffer.from(signedBytes(data)).toString("hex")).toBe(v.signedBytesHex.slice(2));
    expect(Buffer.from(signedBytes(data)).toString().startsWith("qorechain-msg-v1|qorechain-diana|")).toBe(true);
  });
  it("payload hash depends on every field", () => {
    const h = mandatePayloadHash(mandate);
    for (const m of [{ ...mandate, budget: 1n }, { ...mandate, payees: ["0x0000000000000000000000000000000000000bad" as Address] }, { ...mandate, expiry: 1n }, { ...mandate, asset: "0x0000000000000000000000000000000000000000" as Address }])
      expect(mandatePayloadHash(m)).not.toBe(h);
  });
});

describe("verifyEnvelope: one test per refusal code", () => {
  it("M-OK for the owner's signed and sealed mandate", async () => {
    const r = await verifyEnvelope(sealEnvelope(mk(), keys.mlkemPublicKey), fresh());
    expect(r.code).toBe("M-OK");
    if (r.code === "M-OK") { expect(r.mandate.budget).toBe(30_000_000n); expect(r.pqSignature.length).toBe(4627); }
  });
  it("M-TAMPERED when one character of the sealed envelope changes", async () => {
    const t = sealEnvelope(mk(), keys.mlkemPublicKey);
    const i = Math.floor(t.length * 0.6); const flip = t[i] === "A" ? "B" : "A";
    expect((await verifyEnvelope(t.slice(0, i) + flip + t.slice(i + 1), fresh())).code).toBe("M-TAMPERED");
  });
  it("M-TAMPERED for an envelope sealed to a different agent key", async () => {
    expect((await verifyEnvelope(sealEnvelope(mk(), generateSealKeys().mlkemPublicKey), fresh())).code).toBe("M-TAMPERED");
  });
  it("M-FORGED when someone else signed it (attacker key, owner's name)", async () => {
    const env = mk(attacker); env.ownerAccount = owner.address;
    expect((await verifyEnvelope(sealEnvelope(env, keys.mlkemPublicKey), fresh())).code).toBe("M-FORGED");
  });
  it("M-FORGED when the mandate was changed after signing (budget raised)", async () => {
    const env = mk(); env.mandate.budget = "999000000";
    expect((await verifyEnvelope(sealEnvelope(env, keys.mlkemPublicKey), fresh())).code).toBe("M-FORGED");
  });
  it("M-REPLAYED on the second delivery of the same envelope", async () => {
    const c = fresh(); const t = sealEnvelope(mk(), keys.mlkemPublicKey);
    expect((await verifyEnvelope(t, c)).code).toBe("M-OK");
    expect((await verifyEnvelope(t, c)).code).toBe("M-REPLAYED");
  });
  it("a forger cannot burn the owner's nonces", async () => {
    const c = fresh(); const bad = mk(attacker, { nonce: 5n }); bad.ownerAccount = owner.address;
    expect((await verifyEnvelope(sealEnvelope(bad, keys.mlkemPublicKey), c)).code).toBe("M-FORGED");
    expect((await verifyEnvelope(sealEnvelope(mk(owner, { nonce: 1n }), keys.mlkemPublicKey), c)).code).toBe("M-OK");
  });
  it("M-EXPIRED after the deadline", async () => {
    expect((await verifyEnvelope(sealEnvelope(mk(), keys.mlkemPublicKey), { ...fresh(), now: () => NOW + 7200n })).code).toBe("M-EXPIRED");
  });
  it("M-WRONG-CHAIN for a mandate signed for another chain", async () => {
    expect((await verifyEnvelope(sealEnvelope(mk(owner, { chainName: "qorechain-vladi" }), keys.mlkemPublicKey), fresh())).code).toBe("M-WRONG-CHAIN");
  });
  it("M-WRONG-AGENT for another agent or treasury", async () => {
    expect((await verifyEnvelope(sealEnvelope(mk(owner, { agent: "0x4444444444444444444444444444444444444444" }), keys.mlkemPublicKey), fresh())).code).toBe("M-WRONG-AGENT");
    expect((await verifyEnvelope(sealEnvelope(mk(owner, { treasury: "0x5555555555555555555555555555555555555555" }), keys.mlkemPublicKey), fresh())).code).toBe("M-WRONG-AGENT");
  });
  it("M-CLASSICAL-ONLY without an ML-DSA-87 signature", async () => {
    const env = mk(); env.pqSignature = null;
    expect((await verifyEnvelope(sealEnvelope(env, keys.mlkemPublicKey), fresh())).code).toBe("M-CLASSICAL-ONLY");
  });
  it("M-UNKNOWN-OWNER for another account, and when the chain has no key", async () => {
    expect((await verifyEnvelope(sealEnvelope(mk(attacker), keys.mlkemPublicKey), fresh())).code).toBe("M-UNKNOWN-OWNER");
    expect((await verifyEnvelope(sealEnvelope(mk(), keys.mlkemPublicKey), { ...fresh(), ownerPqPublicKey: () => null })).code).toBe("M-UNKNOWN-OWNER");
  });
  it("M-FORGED when the owner's on-chain key differs (key rotated)", async () => {
    expect((await verifyEnvelope(sealEnvelope(mk(), keys.mlkemPublicKey), { ...fresh(), ownerPqPublicKey: () => attacker.pqc.publicKey })).code).toBe("M-FORGED");
  });
});
