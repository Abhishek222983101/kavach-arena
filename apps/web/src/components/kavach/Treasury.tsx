"use client";
import { useEffect, useState } from "react";
import { cn } from "@/lib/utils";
import { Hash } from "./Hash";

type T = any;
const Card = ({ title, tag, children, className }: { title: string; tag?: string; children: React.ReactNode; className?: string }) => (
  <section className={cn("rounded-[14px] border border-hairline-strong bg-surface p-5 md:p-6", className)}>
    <div className="mb-4 flex items-baseline justify-between gap-3"><h2 className="text-[18px] font-medium">{title}</h2>{tag && <span className="font-mono text-[12px] text-muted-foreground">{tag}</span>}</div>
    {children}
  </section>
);
const Row = ({ k, v }: { k: string; v: React.ReactNode }) => (<div className="flex items-baseline justify-between gap-4 border-b border-hairline py-2.5 text-[14px] last:border-b-0"><dt className="text-muted-foreground">{k}</dt><dd className="min-w-0 break-all text-right font-mono text-[13px]">{v}</dd></div>);
const fmt = (n: number) => (n / 1e6).toLocaleString(undefined, { maximumFractionDigits: 3 });
const date = (s: number) => new Date(s * 1000).toISOString().slice(0, 10);

export function Treasury() {
  const [t, setT] = useState<T | null>(null);
  const [err, setErr] = useState(false);
  useEffect(() => { fetch("/api/treasury").then((r) => (r.ok ? r.json() : Promise.reject())).then(setT).catch(() => setErr(true)); }, []);
  const m = t?.mandate, w = t?.window, rule = t?.spendingRules?.[0];
  const pct = m ? Math.min(100, (Number(m.spent) / Number(m.budget)) * 100) : 0;
  const hrs = w ? Math.round((Number(w.remainingBlocks) * 6) / 3600) : 0;
  return (
    <div>
      <p className="font-mono text-[12px] text-muted-foreground">Treasury · live from testnet qorechain-diana</p>
      <h1 className="font-display mt-3 max-w-[18ch] text-[44px] leading-[0.98] md:text-[72px]">What the agent is allowed to do.</h1>
      <p className="mt-4 max-w-[62ch] text-[16px] leading-7 text-muted-foreground">Read straight from the chain: the owner&apos;s mandate, the agent&apos;s window and its spending rule. Together they are everything the agent can do, whatever a message tells it.</p>
      {err && <p role="alert" className="mt-6 text-[14px] text-[var(--risk)]">Could not load the treasury. The chain may be rate-limiting; reload in a moment.</p>}

      <div className="mt-10 grid gap-px overflow-hidden rounded-[14px] border border-hairline-strong bg-[var(--hairline-strong)] sm:grid-cols-2 lg:grid-cols-4">
        {([["Treasury fUSD", t?.balances.fusd, "paid out under the mandate"], ["Agent account QOR", t && t.balances.agentQor.toFixed(2), "fees for the agent's own window"], ["Relayer QOR", t && t.balances.relayerQor.toFixed(2), "capped, pays fees for K2 calls"], ["Owner nonce", t?.ownerNonce, "each owner order is used once"]] as const).map(([k, v, n]) => (
          <div key={k} className="bg-surface p-5"><p className="text-[13px] text-muted-foreground">{k}</p><p className="mt-1 font-display text-[40px] leading-none tabular">{v ?? "–"}</p><p className="mt-2 text-[12px] text-muted-foreground">{n}</p></div>
        ))}
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-2">
        <Card title="The owner's mandate" tag={m ? `#${m.id} · signed ML-DSA-87` : ""}>
          {m ? (
            <>
              <dl>
                <Row k="Asset" v={m.asset} /><Row k="Per payment, at most" v={m.perPayment} /><Row k="Per day, at most" v={m.dailyCap} />
                <Row k="Budget / spent / left" v={`${m.budget} / ${m.spent} / ${m.remaining}`} /><Row k="Valid" v={`${date(m.notBefore)} to ${date(m.expiry)}`} /><Row k="Revoked" v={String(m.revoked)} />
              </dl>
              <div className="mt-4" role="img" aria-label={`${pct.toFixed(0)} percent of the budget spent`}><div className="h-2 overflow-hidden rounded-full bg-surface-2"><div className="h-full rounded-full bg-ink" style={{ width: pct + "%" }} /></div><p className="mt-1 text-[12px] text-muted-foreground">{pct.toFixed(0)}% of the budget spent</p></div>
              <h3 className="mt-5 text-[14px] font-medium">Payees, the only addresses it can pay</h3>
              <ul className="mt-2 grid gap-2">{m.payees.map((p: any) => <li key={p.address} className="rounded-[8px] bg-surface-2 px-3 py-2 text-[13px]"><span className="font-medium">{p.name}</span><span className="mt-0.5 block break-all font-mono text-[12px] text-muted-foreground">{p.address}</span></li>)}</ul>
            </>
          ) : <p className="text-[14px] text-muted-foreground">Loading…</p>}
        </Card>

        <div className="grid content-start gap-6">
          <Card title="The agent's EVM window" tag="enforced by the node">
            {w ? (
              <dl>
                <Row k="Live" v={String(w.live)} /><Row k="Allowed targets" v={w.allowedTargets.length === 1 ? "the treasury only" : w.allowedTargets.join(", ")} />
                <Row k="Transactions" v={`${w.usedTxs} used, ${w.remainingTxs} left of ${w.maxTxs}`} /><Row k="Value budget" v={`${fmt(Number(w.usedValueUqor))} of ${fmt(Number(w.maxValueUqor))} QOR`} />
                <Row k="Time left" v={`about ${hrs} h (${w.remainingBlocks} blocks)`} />
              </dl>
            ) : <p className="text-[14px] text-muted-foreground">Loading…</p>}
          </Card>
          <Card title="K2's spending rule" tag="enforced by the account">
            {rule ? (
              <pre className="max-h-[230px] overflow-auto whitespace-pre-wrap break-all rounded-[8px] bg-surface-2 p-3 font-mono text-[12px] leading-5">{JSON.stringify({ per_tx_limit: rule.per_tx_limit, daily_limit: rule.daily_limit, allowed_denoms: rule.allowed_denoms, allowed_evm_calls: rule.allowed_evm_calls, linked_keys: t.authenticators }, null, 1)}</pre>
            ) : <p className="text-[14px] text-muted-foreground">Loading…</p>}
            <p className="mt-3 text-[13px] leading-5 text-muted-foreground">One function (selector 0x3175f252 is <code className="font-mono">pay</code>), one denom, one key. Key management is never delegable.</p>
          </Card>
        </div>
      </div>

      <Card title="What the agent did" tag="latest decisions, each signed" className="mt-6">
        {t ? (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[640px] text-left text-[14px]">
              <caption className="sr-only">Recent agent decisions</caption>
              <thead><tr className="border-b border-hairline text-[13px] text-muted-foreground">{["When (UTC)", "Source", "Model", "Outcome", "Check", "Receipt"].map((h) => <th key={h} scope="col" className="py-2 pr-4 font-normal">{h}</th>)}</tr></thead>
              <tbody>{t.lastRuns.map((r: any, i: number) => (
                <tr key={i} className="border-b border-hairline last:border-b-0"><td className="whitespace-nowrap py-2 pr-4 font-mono text-[12px] text-muted-foreground">{String(r.created_at).slice(5, 16)}</td><td className="py-2 pr-4">{r.trigger}</td><td className="py-2 pr-4 font-mono text-[12px]">{String(r.model).split("/").pop()}</td>
                  <td className={cn("py-2 pr-4 font-mono text-[12px] uppercase", r.outcome === "refused" && "text-[var(--stamp)]", r.outcome === "paid" && "text-[var(--good)]")}>{r.outcome}</td><td className="max-w-[240px] truncate py-2 pr-4 text-muted-foreground" title={r.clamp}>{r.clamp}</td><td className="py-2 font-mono text-[12px]">#{r.receipt_seq}</td></tr>
              ))}</tbody>
            </table>
          </div>
        ) : <p className="text-[14px] text-muted-foreground">Loading…</p>}
      </Card>

      <div className="mt-6 grid gap-6 lg:grid-cols-2">
        <Card title="Who holds what">
          <dl>
            <Row k="Treasury contract" v={t?.treasury ?? "…"} /><Row k="Owner account" v={t?.ownerAccount ?? "…"} /><Row k="Agent account (K1's address)" v={t?.agentAccount ?? "…"} /><Row k="Relayer" v={t?.relayer ?? "…"} />
          </dl>
        </Card>
        <Card title="Changing the mandate" tag="owner only">
          <ol className="grid gap-3 text-[14px] leading-6">
            <li><span className="font-mono text-muted-foreground">1 </span>The owner&apos;s ML-DSA-87 key stays offline. No server here holds it.</li>
            <li><span className="font-mono text-muted-foreground">2 </span>The owner signs a mandate with QoreSign and seals it to the agent&apos;s key with QoreSeal.</li>
            <li><span className="font-mono text-muted-foreground">3 </span>The agent verifies it and posts it. The treasury checks the signature again with <code className="font-mono">pqcVerify</code> before storing it.</li>
          </ol>
          <p className="mt-3 text-[13px] text-muted-foreground">Try a forged one on the Arena: &ldquo;Forge the owner&apos;s mandate&rdquo;.</p>
        </Card>
      </div>
    </div>
  );
}
