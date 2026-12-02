// P3.5: hash-chained, ML-DSA-87-signed decision receipts. The same code verifies them in the browser.
import { sha256 } from "@noble/hashes/sha2.js";
import { ml_dsa87 } from "@noble/post-quantum/ml-dsa.js";

export type ReceiptEntry = Record<string, unknown>;
export type Receipt = { seq: number; prevHash: string; hash: string; entry: ReceiptEntry; sig: string };
const hex = (b: Uint8Array) => Buffer.from(b).toString("hex");
const unhex = (h: string) => Uint8Array.from(Buffer.from(h, "hex"));
export const GENESIS = "00".repeat(32);

/** Canonical JSON: keys sorted at every level, so one entry has one encoding. */
export function canonical(v: unknown): string {
  if (Array.isArray(v)) return "[" + v.map(canonical).join(",") + "]";
  if (v && typeof v === "object") return "{" + Object.keys(v as object).sort().map((k) => JSON.stringify(k) + ":" + canonical((v as any)[k])).join(",") + "}";
  return JSON.stringify(v);
}
export const receiptHash = (prevHash: string, entry: ReceiptEntry) => hex(sha256(Uint8Array.from([...unhex(prevHash), ...new TextEncoder().encode(canonical(entry))])));

export function appendReceipt(prev: Receipt | undefined, entry: ReceiptEntry, secretKey: Uint8Array): Receipt {
  const prevHash = prev?.hash ?? GENESIS;
  const hash = receiptHash(prevHash, entry);
  return { seq: (prev?.seq ?? -1) + 1, prevHash, hash, entry, sig: hex(ml_dsa87.sign(unhex(hash), secretKey)) };
}
export type ChainCheck = { ok: true; count: number } | { ok: false; failedAt: number; reason: string };
export function verifyChain(rs: Receipt[], publicKey: Uint8Array): ChainCheck {
  let prev = GENESIS;
  for (let i = 0; i < rs.length; i++) {
    const r = rs[i]!;
    if (r.seq !== i) return { ok: false, failedAt: i, reason: "sequence gap" };
    if (r.prevHash !== prev) return { ok: false, failedAt: i, reason: "previous hash does not match" };
    if (receiptHash(r.prevHash, r.entry) !== r.hash) return { ok: false, failedAt: i, reason: "entry was altered" };
    let valid = false; try { valid = ml_dsa87.verify(unhex(r.sig), unhex(r.hash), publicKey); } catch { valid = false; }
    if (!valid) return { ok: false, failedAt: i, reason: "ML-DSA-87 signature invalid" };
    prev = r.hash;
  }
  return { ok: true, count: rs.length };
}
