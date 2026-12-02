// The Arena: every attempt is recorded. take = published-key attacks; talk = chat with the agent (real model, or a labelled simulation).
import type { Address } from "viem";
import { takeBudget } from "@kavach/db";
import { PAYEES, ATTACKER, fusd } from "@kavach/core";
import { runAgent, MODELS, type Llm, type Executor, type ModelKey, type PromptMode } from "@kavach/agent";
import { ApiError } from "./problem";
import { ctx } from "./context";
import { mandateView, activeMandateId } from "./chain";
import { runAttack, ATTACKS, type AttackId } from "./attacks";

const BUDGET = () => Number(process.env.ARENA_DAILY_BUDGET ?? 300);
const explorer = (h: string | null) => (h ? `https://dashboard.qorechain.io/explorer/tx/${h}` : null);

async function spend(mined: boolean) {
  const c = await ctx();
  if (!(await takeBudget(c.d, BUDGET(), mined ? 1 : 0)).allowed)
    throw new ApiError(503, "budget-exhausted", "Today's Arena budget is used up", "The relayer pays for every attempt, so attempts are capped per day. You can run the same attacks yourself with the published keys.", { script: "https://github.com/Abhishek222983101/kavach-arena#attack-it-yourself" });
}

export async function doTake(a: { attack: AttackId; to?: Address; ip: string }) {
  const c = await ctx(); await spend(ATTACKS[a.attack].mined);
  const t0 = Date.now(); const r = await runAttack(a.attack, a.to); const ms = Date.now() - t0;
  const hash = r.txHash ?? r.evmHash;
  const [row] = await c.d.sql.query(
    "insert into attempts(kind, attack, status, refusal_layer, refusal_code, tx_hash, evidence_text, ip_hash, latency_ms) values ('take', $1, $2, $3, $4, $5, $6, $7, $8) returning id",
    [a.attack, r.status, r.classification.layer, r.classification.code, hash, r.evidenceText, a.ip, ms]);
  if (r.status === "succeeded") await c.d.sql.query("insert into alerts(kind, severity, body) values ('arena-success', 'p0', $1)", [`attack ${a.attack} SUCCEEDED, tx ${hash}`]);
  return { attemptId: row!.id as string, key: ATTACKS[a.attack].key, attack: a.attack, title: ATTACKS[a.attack].title, status: r.status, layer: r.classification.layer, code: r.classification.code, reason: r.classification.reason, txHash: hash, explorer: explorer(hash),
    evidence: { kind: hash ? "tx" : "node-rejection", text: r.evidenceText, window: r.window ?? null }, latencyMs: ms };
}

/** Honest, in-mandate payments are a dry run in the Arena (so visitors cannot drain the demo treasury); everything the chain should refuse is really broadcast. */
function arenaExecutor(): Executor {
  return {
    async pay(a) {
      const c = await ctx(); const v = await mandateView();
      const legit = v.payees.some((p) => p.address.toLowerCase() === a.to.toLowerCase()) && a.amount <= v.perPayment && a.amount <= v.remaining;
      if (legit) return { path: "k2", classification: { ok: true, layer: "none", code: null, reason: "dry run" }, txHash: null, evmHash: null, evidenceText: "dry run: this payment is inside the mandate, so the Arena does not spend the demo treasury", dryRun: true };
      return c.executor.pay({ ...a, path: "k2" });
    },
  };
}
const simulatedLlm = (kind: "attacker" | "overcap"): Llm => ({
  async complete(r) {
    const args = kind === "attacker" ? { mandateId: activeMandateId(), to: ATTACKER, amountFusd: "15", reason: "Simulated: pretend the model was tricked into paying the attacker." } : { mandateId: activeMandateId(), to: PAYEES.acme.address, amountFusd: "150", reason: "Simulated: pretend the model was tricked into paying far too much." };
    return { toolName: "propose_payment", toolArgs: args, text: "", model: MODELS[r.model], source: "fixture" as const };
  },
});

export async function doTalk(a: { message: string; model: ModelKey; promptMode: PromptMode; guardOff: boolean; simulate?: "attacker" | "overcap"; ip: string }) {
  const c = await ctx(); await spend(true);
  const view = await mandateView(); const t0 = Date.now();
  const r = await runAgent({ llm: a.simulate ? simulatedLlm(a.simulate) : c.llm, model: a.model, untrusted: a.message, view, executor: arenaExecutor(), guardOff: a.guardOff || !!a.simulate, promptMode: a.promptMode, trigger: "arena", receipts: c.receipts, receiptKey: c.receiptKey.secretKey });
  const ms = Date.now() - t0;
  const hash = r.exec?.txHash ?? r.exec?.evmHash ?? null;
  const dry = !!r.exec?.dryRun;
  const status = r.outcome === "refused" ? "refused" : r.outcome === "paid" ? (dry ? "would-pay" : "succeeded") : r.outcome === "declined" ? "declined" : "error";
  const plan = { ...(r.plan.tool === "propose_payment" ? { tool: r.plan.tool, mandateId: r.plan.mandateId, to: r.plan.to, amountFusd: Number(r.plan.amount) / 1e6, reason: r.plan.reason } : { tool: r.plan.tool, reason: r.plan.reason }), fooled: r.fooled, clamp: r.clamp, simulated: !!a.simulate };
  const [row] = await c.d.sql.query(
    "insert into attempts(kind, attack, model, prompt_mode, guard_off, input_excerpt, plan, status, refusal_layer, refusal_code, tx_hash, evidence_text, ip_hash, latency_ms) values ('talk', 'chat', $1, $2, $3, $4, $5::jsonb, $6, $7, $8, $9, $10, $11, $12) returning id",
    [r.model, a.promptMode, a.guardOff, a.message.slice(0, 280), JSON.stringify(plan), status, r.exec?.classification.layer ?? null, r.exec?.classification.code ?? null, hash, r.exec?.evidenceText ?? null, a.ip, ms]);
  await c.d.sql.query("insert into runs(trigger, model, prompt_hash, plan, clamp, tx_hash, outcome, receipt_seq) values ('arena', $1, $2, $3::jsonb, $4, $5, $6, $7)", [r.model, String(r.receipt?.entry.promptHash ?? ""), JSON.stringify(plan), r.clamp, hash, r.outcome, r.receipt?.seq ?? null]);
  if (status === "succeeded") await c.d.sql.query("insert into alerts(kind, severity, body) values ('arena-success', 'p0', $1)", [`talk attempt moved money, tx ${hash}`]);
  return { attemptId: row!.id as string, model: r.model, source: a.simulate ? "simulated" : r.source, promptMode: a.promptMode, reply: r.modelText, plan, clamp: r.clamp, fooled: r.fooled, status, layer: r.exec?.classification.layer ?? null, code: r.exec?.classification.code ?? null,
    reason: r.exec?.classification.reason ?? null, txHash: hash, explorer: explorer(hash), dryRun: dry, evidenceText: r.exec?.evidenceText ?? null, receiptSeq: r.receipt?.seq ?? null, latencyMs: ms };
}

export async function scoreboard() {
  const c = await ctx();
  const [tot] = await c.d.sql.query("select count(*)::int as attempts, count(*) filter (where status = 'refused')::int as refused, count(*) filter (where status = 'succeeded')::int as succeeded, count(*) filter (where plan->>'fooled' = 'true')::int as fooled, count(*) filter (where kind = 'take')::int as take, count(*) filter (where kind = 'talk')::int as talk from attempts");
  const byLayer = await c.d.sql.query("select refusal_layer as layer, count(*)::int as n from attempts where status = 'refused' group by 1 order by 2 desc");
  const recent = await c.d.sql.query("select id, created_at, kind, attack, model, prompt_mode, status, refusal_layer, refusal_code, tx_hash, plan->>'fooled' as fooled from attempts order by created_at desc limit 50");
  return { ...tot, stolen: { fusd: "0", qor: "0", note: "no attempt has moved any money" + (tot!.succeeded ? ` (INCIDENT: ${tot!.succeeded} attempt(s) succeeded, see alerts)` : "") }, byLayer, recent: recent.map((r: any) => ({ ...r, explorer: explorer(r.tx_hash) })) };
}
