// Adapters that back the guard / agent interfaces with Postgres, plus the atomic rate limiter and daily budget.
import { desc, eq } from "drizzle-orm";
import type { NonceStore, Receipt } from "@kavach/guard";
import type { ReceiptStore, LlmCache, LlmResult } from "@kavach/agent";
import { createDb } from "./client";
import { nonces, llmCache } from "./schema";

type D = ReturnType<typeof createDb>;

const TABLES = ["receipts", "receipts_test"] as const;
export class DbReceiptStore implements ReceiptStore {
  /** `table` exists so tests can use receipts_test and never touch the real, insert-only chain. */
  constructor(private d: D, private table: (typeof TABLES)[number] = "receipts") { if (!TABLES.includes(table)) throw new Error("bad table"); }
  private map = (r: any): Receipt => ({ seq: Number(r.seq), prevHash: r.prev_hash, hash: r.hash, entry: r.entry, sig: r.sig });
  async last() {
    const rows = await this.d.sql.query(`select seq, prev_hash, hash, entry, sig from ${this.table} order by seq desc limit 1`);
    return rows[0] ? this.map(rows[0]) : undefined;
  }
  async add(r: Receipt) {
    await this.d.sql.query(`insert into ${this.table}(seq, prev_hash, hash, entry, sig) values ($1, $2, $3, $4::jsonb, $5)`, [r.seq, r.prevHash, r.hash, JSON.stringify(r.entry), r.sig]);
  }
  async page(after = -1, limit = 50): Promise<Receipt[]> {
    const rows = await this.d.sql.query(`select seq, prev_hash, hash, entry, sig from ${this.table} where seq > $1 order by seq asc limit $2`, [after, limit]);
    return rows.map(this.map);
  }
}

export class DbNonceStore implements NonceStore {
  constructor(private d: D) {}
  async highest(owner: string) { const [r] = await this.d.db.select().from(nonces).where(eq(nonces.owner, owner)); return r ? BigInt(r.highest) : -1n; }
  async set(owner: string, n: bigint) {
    await this.d.sql.query("insert into nonces(owner, highest) values ($1, $2) on conflict (owner) do update set highest = greatest(nonces.highest, excluded.highest)", [owner, n.toString()]);
  }
}

export class DbLlmCache implements LlmCache {
  constructor(private d: D, private ttlHours = 24) {}
  async get(key: string): Promise<LlmResult | undefined> {
    const rows = await this.d.sql.query("select response from llm_cache where key = $1 and created_at > now() - ($2 || ' hours')::interval", [key, String(this.ttlHours)]);
    return rows[0]?.response as LlmResult | undefined;
  }
  async set(key: string, v: LlmResult) {
    await this.d.db.insert(llmCache).values({ key, response: v }).onConflictDoUpdate({ target: llmCache.key, set: { response: v, createdAt: new Date() } });
  }
}

/** Token bucket in two atomic statements (no transaction needed): create the bucket full, then take `cost` only if enough has refilled. */
export async function rateLimit(d: D, key: string, o: { cap: number; refillPerSec: number; cost?: number }) {
  const cost = o.cost ?? 1;
  await d.sql.query("insert into rate_buckets(key, tokens, updated_at) values ($1, $2, now()) on conflict (key) do nothing", [key, o.cap]);
  const rows = await d.sql.query(
    "update rate_buckets set tokens = least($2::float8, tokens + extract(epoch from (now() - updated_at)) * $3::float8) - $4::float8, updated_at = now() where key = $1 and least($2::float8, tokens + extract(epoch from (now() - updated_at)) * $3::float8) >= $4::float8 returning tokens",
    [key, o.cap, o.refillPerSec, cost]);
  if (rows.length) return { allowed: true as const, remaining: Number(rows[0]!.tokens) };
  return { allowed: false as const, retryAfterSec: Math.ceil(cost / o.refillPerSec) };
}

/** Global per-day attempt budget (UTC day). `mined` counts attempts that spend window or relayer funds. */
export async function takeBudget(d: D, limit: number, mined = 0) {
  const rows = await d.sql.query(
    "insert into budgets(day, attempts, mined) values (current_date, 1, $2::int) on conflict (day) do update set attempts = budgets.attempts + 1, mined = budgets.mined + $2::int where budgets.attempts < $1::int returning attempts, mined",
    [limit, mined]);
  return rows.length ? { allowed: true as const, used: Number(rows[0]!.attempts) } : { allowed: false as const };
}
