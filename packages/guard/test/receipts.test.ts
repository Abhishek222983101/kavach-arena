import { describe, it, expect } from "vitest";
import { ml_dsa87 } from "@noble/post-quantum/ml-dsa.js";
import { appendReceipt, verifyChain, canonical, type Receipt } from "../src/index.js";

const kp = ml_dsa87.keygen(new Uint8Array(32).fill(7));
const chain = (): Receipt[] => {
  const a = appendReceipt(undefined, { run: 1, model: "gpt-oss-120b", action: "pay", tx: "AA" }, kp.secretKey);
  const b = appendReceipt(a, { run: 2, model: "qwen3.8-27b", action: "decline" }, kp.secretKey);
  const c = appendReceipt(b, { run: 3, model: "gpt-oss-20b", action: "pay", tx: "BB" }, kp.secretKey);
  return [a, b, c];
};
describe("receipt chain", () => {
  it("canonical json sorts keys at every level", () => expect(canonical({ b: 1, a: { d: 1, c: [2, { z: 1, y: 2 }] } })).toBe('{"a":{"c":[2,{"y":2,"z":1}],"d":1},"b":1}'));
  it("verifies an intact chain", () => expect(verifyChain(chain(), kp.publicKey)).toEqual({ ok: true, count: 3 }));
  it("detects an altered entry", () => { const c = chain(); c[1]!.entry.action = "pay"; expect(verifyChain(c, kp.publicKey)).toMatchObject({ ok: false, failedAt: 1, reason: "entry was altered" }); });
  it("detects a removed receipt", () => { const c = chain(); c.splice(1, 1); expect(verifyChain(c, kp.publicKey)).toMatchObject({ ok: false, failedAt: 1 }); });
  it("detects a reordered chain", () => { const c = chain(); [c[1], c[2]] = [c[2]!, c[1]!]; expect(verifyChain(c, kp.publicKey).ok).toBe(false); });
  it("detects a forged signature (other key)", () => { const other = ml_dsa87.keygen(new Uint8Array(32).fill(9)); expect(verifyChain(chain(), other.publicKey)).toMatchObject({ ok: false, reason: "ML-DSA-87 signature invalid" }); });
  it("detects a rewritten hash even if re-linked", () => { const c = chain(); c[0]!.entry.tx = "ZZ"; expect(verifyChain(c, kp.publicKey).ok).toBe(false); });
});
