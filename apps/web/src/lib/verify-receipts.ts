/** Verifies the receipt chain in the browser: sequence, previous-hash links, sha256(prev || canonical(entry)), and the ML-DSA-87 signature over each hash. Same rules as @kavach/guard. */
import { sha256 } from "@noble/hashes/sha2.js";
import { ml_dsa87 } from "@noble/post-quantum/ml-dsa.js";

export type Receipt = { seq: number; prevHash: string; hash: string; entry: Record<string, unknown>; sig: string };
const unhex = (h: string) => { const o = new Uint8Array(h.length / 2); for (let i = 0; i < o.length; i++) o[i] = parseInt(h.slice(i * 2, i * 2 + 2), 16); return o; };
const hex = (b: Uint8Array) => Array.from(b, (x) => x.toString(16).padStart(2, "0")).join("");
export function canonical(v: unknown): string {
  if (Array.isArray(v)) return "[" + v.map(canonical).join(",") + "]";
  if (v && typeof v === "object") return "{" + Object.keys(v as object).sort().map((k) => JSON.stringify(k) + ":" + canonical((v as any)[k])).join(",") + "}";
  return JSON.stringify(v);
}
export type RowCheck = { seq: number; ok: boolean; reason?: string };
export function verifyReceipts(rs: Receipt[], publicKeyHex: string): RowCheck[] {
  const pk = unhex(publicKeyHex); let prev = "00".repeat(32); const out: RowCheck[] = [];
  rs.forEach((r, i) => {
    let reason: string | undefined;
    if (r.seq !== i) reason = "sequence gap";
    else if (r.prevHash !== prev) reason = "previous hash does not match";
    else if (hex(sha256(Uint8Array.from([...unhex(r.prevHash), ...new TextEncoder().encode(canonical(r.entry))]))) !== r.hash) reason = "entry was altered";
    else { let v = false; try { v = ml_dsa87.verify(unhex(r.sig), unhex(r.hash), pk); } catch { v = false; } if (!v) reason = "ML-DSA-87 signature invalid"; }
    out.push({ seq: r.seq, ok: !reason, reason }); prev = r.hash;
  });
  return out;
}
