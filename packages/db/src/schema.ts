// Neon Postgres schema (docs/03-SYSTEM/DATA-MODEL.md). The chain is the source of truth for money and authority; these tables are indexes, logs and limits.
import { pgTable, uuid, text, boolean, integer, bigint, jsonb, timestamp, doublePrecision, date, numeric, index } from "drizzle-orm/pg-core";

const id = () => uuid("id").primaryKey().defaultRandom();
const createdAt = () => timestamp("created_at", { withTimezone: true }).notNull().defaultNow();

export const attempts = pgTable("attempts", {
  id: id(), createdAt: createdAt(),
  kind: text("kind").notNull(), attack: text("attack").notNull(), model: text("model"), promptMode: text("prompt_mode"), guardOff: boolean("guard_off").notNull().default(false),
  inputExcerpt: text("input_excerpt"), plan: jsonb("plan"), status: text("status").notNull(),
  refusalLayer: text("refusal_layer"), refusalCode: text("refusal_code"), txHash: text("tx_hash"), evidenceText: text("evidence_text"),
  ipHash: text("ip_hash").notNull(), latencyMs: integer("latency_ms"),
}, (t) => [index("attempts_created").on(t.createdAt), index("attempts_status").on(t.status), index("attempts_ip").on(t.ipHash, t.createdAt)]);

export const runs = pgTable("runs", {
  id: id(), createdAt: createdAt(), trigger: text("trigger").notNull(), model: text("model").notNull(), promptHash: text("prompt_hash"),
  plan: jsonb("plan"), clamp: text("clamp"), txHash: text("tx_hash"), outcome: text("outcome").notNull(), receiptSeq: bigint("receipt_seq", { mode: "number" }),
}, (t) => [index("runs_created").on(t.createdAt), index("runs_outcome").on(t.outcome)]);

export const receipts = pgTable("receipts", {
  seq: bigint("seq", { mode: "number" }).primaryKey(), prevHash: text("prev_hash").notNull(), hash: text("hash").notNull().unique(),
  entry: jsonb("entry").notNull(), sig: text("sig").notNull(), createdAt: createdAt(),
});

export const mandates = pgTable("mandates", {
  id: id(), onchainId: bigint("onchain_id", { mode: "number" }).notNull().unique(), hash: text("hash"), owner: text("owner").notNull(), asset: text("asset").notNull(),
  payees: jsonb("payees").notNull(), perPayment: numeric("per_payment").notNull(), budget: numeric("budget").notNull(),
  notBefore: timestamp("not_before", { withTimezone: true }), expiry: timestamp("expiry", { withTimezone: true }), nonce: bigint("nonce", { mode: "number" }),
  status: text("status").notNull().default("active"), setTx: text("set_tx"), updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
});

export const mandateInbox = pgTable("mandate_inbox", {
  id: id(), envelopeHash: text("envelope_hash").notNull().unique(), verifyCode: text("verify_code").notNull(), mandateHash: text("mandate_hash"),
  receivedAt: timestamp("received_at", { withTimezone: true }).notNull().defaultNow(),
});

export const nonces = pgTable("nonces", { owner: text("owner").primaryKey(), highest: bigint("highest", { mode: "number" }).notNull() });
export const rateBuckets = pgTable("rate_buckets", { key: text("key").primaryKey(), tokens: doublePrecision("tokens").notNull(), updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow() });
export const budgets = pgTable("budgets", { day: date("day").primaryKey(), attempts: integer("attempts").notNull().default(0), mined: integer("mined").notNull().default(0) });
export const llmCache = pgTable("llm_cache", { key: text("key").primaryKey(), response: jsonb("response").notNull(), createdAt: createdAt() });
export const chainCursor = pgTable("chain_cursor", { stream: text("stream").primaryKey(), height: bigint("height", { mode: "number" }).notNull(), updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow() });
export const alerts = pgTable("alerts", { id: id(), createdAt: createdAt(), kind: text("kind").notNull(), severity: text("severity").notNull(), body: text("body").notNull(), sentAt: timestamp("sent_at", { withTimezone: true }) });
