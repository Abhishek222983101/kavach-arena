// Runs against the real Neon database when DATABASE_URL is set (skipped otherwise, e.g. in CI).
import { describe, it, expect, beforeAll } from "vitest";
import { ml_dsa87 } from "@noble/post-quantum/ml-dsa.js";
import { appendReceipt, verifyChain } from "@kavach/guard";
import { createDb, rateLimit, takeBudget, DbReceiptStore, DbNonceStore, DbLlmCache } from "../src/index";

const live = !!process.env.DATABASE_URL;
describe.skipIf(!live)("Neon (live)", () => {
  let d: ReturnType<typeof createDb>;
  beforeAll(() => { d = createDb(); });
  const uid = () => "t-" + Math.random().toString(36).slice(2);

  it("rate limiter: 10 parallel calls on a 3-token bucket allow exactly 3", async () => {
    const key = uid();
    const rs = await Promise.all(Array.from({ length: 10 }, () => rateLimit(d, key, { cap: 3, refillPerSec: 0.0001 })));
    expect(rs.filter((r) => r.allowed).length).toBe(3);
    expect(rs.find((r) => !r.allowed)).toMatchObject({ allowed: false });
  });
  it("rate limiter refills over time", async () => {
    const key = uid();
    const o = { cap: 2, refillPerSec: 0.5 }; // one token per 2 s, slower than the network round trips
    for (let i = 0; i < 2; i++) await rateLimit(d, key, o);
    expect((await rateLimit(d, key, o)).allowed).toBe(false);
    await new Promise((r) => setTimeout(r, 2300));
    expect((await rateLimit(d, key, o)).allowed).toBe(true);
  });
  it("budget caps attempts per day", async () => {
    await d.sql.query("delete from budgets where day = current_date");
    const rs = await Promise.all(Array.from({ length: 6 }, () => takeBudget(d, 4)));
    expect(rs.filter((r) => r.allowed).length).toBe(4);
    await d.sql.query("delete from budgets where day = current_date");
  });
  it("nonce store keeps the highest value", async () => {
    const s = new DbNonceStore(d), o = uid();
    expect(await s.highest(o)).toBe(-1n); await s.set(o, 5n); await s.set(o, 3n);
    expect(await s.highest(o)).toBe(5n);
    await d.sql.query("delete from nonces where owner = $1", [o]);
  });
  it("llm cache round-trips", async () => {
    const c = new DbLlmCache(d), k = uid();
    expect(await c.get(k)).toBeUndefined();
    await c.set(k, { toolName: "decline", toolArgs: { reason: "x" }, text: "", model: "m", source: "live" });
    expect(await c.get(k)).toMatchObject({ toolName: "decline" });
    await d.sql.query("delete from llm_cache where key = $1", [k]);
  });
  it("receipts are insert-only and form a verifiable chain (test table only; the real chain is never touched)", async () => {
    const store = new DbReceiptStore(d, "receipts_test"); const kp = ml_dsa87.keygen(new Uint8Array(32).fill(1));
    const first = appendReceipt(undefined, { n: Math.random() }, kp.secretKey);
    const base = ((await store.last())?.seq ?? -1) + 1; // receipts_test is append-only too, so continue after whatever is there
    expect(base).toBeGreaterThanOrEqual(0);
    await d.sql.query("insert into receipts_test(seq, prev_hash, hash, entry, sig) values ($1, $2, $3, $4::jsonb, $5)", [base + 1000000, first.prevHash, first.hash, JSON.stringify(first.entry), first.sig]);
    await expect(d.sql.query("update receipts_test set entry = '{}'::jsonb where hash = $1", [first.hash])).rejects.toThrow(/insert-only/);
    await expect(d.sql.query("delete from receipts_test where hash = $1", [first.hash])).rejects.toThrow(/insert-only/);
    const got = (await store.page(base + 999999, 1))[0]!;
    expect(got.hash).toBe(first.hash);
    expect(verifyChain([{ ...got, seq: 0 }], kp.publicKey).ok).toBe(true);
  });
});
