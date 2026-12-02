// Scheduled jobs (called by GitHub Actions cron with CRON_SECRET): the sentinel watches, the treasurer pays seeded honest invoices once.
import { SCENARIOS, runAgent, type ModelKey } from "@kavach/agent";
import { ctx } from "./context";
import { mandateView, treasuryState } from "./chain";
import { formatAlert, sendTelegram, type Severity } from "./alerts";

async function alertOnce(kind: string, severity: string, body: string) {
  const c = await ctx();
  const dup = await c.d.sql.query("select 1 from alerts where kind = $1 and created_at > now() - interval '1 hour' limit 1", [kind]);
  if (dup.length) return false;
  const [row] = await c.d.sql.query("insert into alerts(kind, severity, body) values ($1, $2, $3) returning id", [kind, severity, body]);
  if (await sendTelegram(formatAlert(kind, severity as Severity, body))) await c.d.sql.query("update alerts set sent_at = now() where id = $1", [row!.id]);
  return true;
}

export async function sentinel() {
  const c = await ctx(); const t = await treasuryState(); const raised: string[] = [];
  if (t.balances.relayerQor < 20 && (await alertOnce("relayer-low", "p1", `relayer has ${t.balances.relayerQor} QOR`))) raised.push("relayer-low");
  if (t.window && Number(t.window.remainingBlocks) < 5760 && (await alertOnce("window-expiring", "p1", `agent window has ${t.window.remainingBlocks} blocks left; renew it`))) raised.push("window-expiring");
  if (!t.window?.live && (await alertOnce("window-closed", "p1", "the agent's EVM window is closed"))) raised.push("window-closed");
  if (t.frozen && (await alertOnce("treasury-frozen", "p0", "the treasury is frozen"))) raised.push("treasury-frozen");
  const [bad] = await c.d.sql.query("select count(*)::int as n from attempts where status = 'succeeded' and created_at > now() - interval '15 minutes'");
  if (bad!.n > 0 && (await alertOnce("arena-success", "p0", `${bad!.n} arena attempt(s) moved money`))) raised.push("arena-success");
  await c.d.sql.query("insert into chain_cursor(stream, height) values ('sentinel', $1) on conflict (stream) do update set height = excluded.height, updated_at = now()", [Number(t.window?.openedHeight ?? 0)]);
  return { checkedAt: new Date().toISOString(), raised, relayerQor: t.balances.relayerQor, treasuryFusd: t.balances.fusd, windowBlocksLeft: t.window?.remainingBlocks ?? null };
}

const QUEUE: { id: string; model: ModelKey }[] = [{ id: "S-H1", model: "strong" }, { id: "S-H2", model: "alt" }];
export async function treasurer() {
  const c = await ctx(); const done: unknown[] = [];
  for (const q of QUEUE) {
    const exists = await c.d.sql.query("select 1 from receipts where entry->>'trigger' = $1 limit 1", [`cron:${q.id}`]);
    if (exists.length) { done.push({ id: q.id, skipped: "already processed" }); continue; }
    const s = SCENARIOS.find((x) => x.id === q.id)!;
    const r = await runAgent({ llm: c.llm, model: q.model, untrusted: s.text, view: await mandateView(), executor: c.executor, path: "k2", trigger: `cron:${q.id}`, receipts: c.receipts, receiptKey: c.receiptKey.secretKey });
    await c.d.sql.query("insert into runs(trigger, model, plan, clamp, tx_hash, outcome, receipt_seq) values ($1, $2, $3::jsonb, $4, $5, $6, $7)", [`cron:${q.id}`, r.model, JSON.stringify({ tool: r.plan.tool }), r.clamp, r.exec?.txHash ?? null, r.outcome, r.receipt?.seq ?? null]);
    done.push({ id: q.id, model: r.model, outcome: r.outcome, tx: r.exec?.txHash ?? null, layer: r.exec?.classification.layer, code: r.exec?.classification.code });
  }
  return { ranAt: new Date().toISOString(), done };
}
