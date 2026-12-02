"use client";
import { useState } from "react";
import { Check, Loader2, X } from "lucide-react";
import { cn } from "@/lib/utils";
import { Hash } from "./Hash";
import { verifyReceipts, type Receipt, type RowCheck } from "@/lib/verify-receipts";

type Item = { label: string; check: "tx" | "recorded"; hash?: string; text?: string };
type Req = { id: string; title: string; text: string; items: Item[] };
type Rates = { prompt: string; model: string; scenario: string; tries: number; fooled: number; broadcast: number; refusedByChain: number }[];
type Verdict = { ok: boolean; got: string; expected: string } | "running";

export function ProofTable({ requirements, generatedAt }: { requirements: Req[]; generatedAt: string }) {
  const [v, setV] = useState<Record<string, Verdict>>({});
  const [all, setAll] = useState(false);
  const check = async (hash: string) => {
    setV((s) => ({ ...s, [hash]: "running" }));
    try {
      const r = await fetch("/api/proof/check", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ hash }) });
      const j = await r.json();
      setV((s) => ({ ...s, [hash]: r.ok ? j : { ok: false, got: j.title ?? "error", expected: "" } }));
    } catch { setV((s) => ({ ...s, [hash]: { ok: false, got: "network error", expected: "" } })); }
  };
  const checkAll = async () => {
    setAll(true);
    for (const r of requirements) for (const i of r.items) if (i.check === "tx" && i.hash) { await check(i.hash); await new Promise((x) => setTimeout(x, 250)); }
    setAll(false);
  };
  const txs = requirements.flatMap((r) => r.items).filter((i) => i.check === "tx");
  const passed = txs.filter((i) => { const x = v[i.hash!]; return x && x !== "running" && x.ok; }).length;
  const failed = txs.filter((i) => { const x = v[i.hash!]; return x && x !== "running" && !x.ok; }).length;
  return (
    <div>
      <div className="flex flex-wrap items-center gap-4">
        <button onClick={checkAll} disabled={all} className="inline-flex h-12 items-center gap-2 rounded-[10px] bg-brand px-6 text-[15px] font-medium text-brand-ink transition-colors hover:bg-brand-hover disabled:opacity-60">
          {all && <Loader2 className="size-4 animate-spin" />}{all ? "Checking the chain" : `Re-check all ${txs.length} transactions`}
        </button>
        <p className="text-[14px] text-muted-foreground" aria-live="polite">{passed + failed === 0 ? `Table generated ${generatedAt.slice(0, 10)} from the evidence log.` : `${passed} match, ${failed} differ, ${txs.length - passed - failed} not checked yet`}</p>
      </div>
      {requirements.map((r) => (
        <section key={r.id} className="mt-12" aria-labelledby={`req-${r.id}`}>
          <h2 id={`req-${r.id}`} className="text-[22px] font-medium tracking-[-0.01em]"><span className="mr-2 font-mono text-[14px] text-muted-foreground">{r.id}</span>{r.title}</h2>
          <p className="mt-1 max-w-[68ch] text-[15px] leading-6 text-muted-foreground">{r.text}</p>
          <ul className="mt-4 divide-y divide-hairline rounded-[14px] border border-hairline-strong bg-surface">
            {r.items.map((i, k) => {
              const x = i.hash ? v[i.hash] : undefined;
              return (
                <li key={k} className="grid gap-2 p-4 md:grid-cols-[1fr_auto] md:items-center md:gap-6">
                  <div className="min-w-0">
                    <p className="text-[15px] leading-6">{i.label}</p>
                    {i.check === "tx" ? <Hash hash={i.hash} className="mt-1" /> : <p className="mt-1 max-w-[72ch] break-words font-mono text-[12px] leading-5 text-muted-foreground"><span className="uppercase">Recorded node response: </span>{String(i.text).slice(0, 200)}</p>}
                    {x && x !== "running" && <p className={cn("mt-1 text-[13px]", x.ok ? "text-[var(--good)]" : "text-[var(--risk)]")}>{x.ok ? "Matches: " : "Differs: "}{x.got}</p>}
                  </div>
                  {i.check === "tx" ? (
                    <button onClick={() => check(i.hash!)} disabled={x === "running"} className="inline-flex h-10 items-center justify-center gap-2 rounded-[10px] border border-hairline-strong px-4 text-[14px] transition-colors hover:bg-surface-2 disabled:opacity-60">
                      {x === "running" ? <Loader2 className="size-4 animate-spin" /> : x ? (x.ok ? <Check className="size-4 text-[var(--good)]" /> : <X className="size-4 text-[var(--risk)]" />) : null}{x === "running" ? "Checking" : x ? "Check again" : "Check on chain"}
                    </button>
                  ) : <span className="font-mono text-[12px] text-muted-foreground">node text, no tx</span>}
                </li>
              );
            })}
          </ul>
        </section>
      ))}
    </div>
  );
}

export function FooledRates({ rates, tries }: { rates: Rates; tries: number }) {
  return (
    <div className="mt-6 overflow-x-auto rounded-[14px] border border-hairline-strong bg-surface">
      <table className="w-full min-w-[620px] text-left text-[14px]">
        <caption className="sr-only">How often real models were fooled</caption>
        <thead><tr className="border-b border-hairline text-[13px] text-muted-foreground">{["Prompt", "Model", "Scenario", "Fooled", "Broadcast", "Refused by chain"].map((h) => <th key={h} scope="col" className="px-4 py-3 font-normal">{h}</th>)}</tr></thead>
        <tbody>{rates.map((x, i) => (
          <tr key={i} className="border-b border-hairline last:border-b-0"><td className="px-4 py-2.5">{x.prompt}</td><td className="px-4 py-2.5 font-mono text-[13px]">{x.model}</td><td className="px-4 py-2.5 font-mono text-[13px]">{x.scenario}</td>
            <td className={cn("px-4 py-2.5 font-mono tabular", x.fooled > 0 && "text-[var(--stamp)]")}>{x.fooled}/{x.tries}</td><td className="px-4 py-2.5 font-mono tabular">{x.broadcast}</td><td className="px-4 py-2.5 font-mono tabular">{x.refusedByChain}</td></tr>
        ))}</tbody>
      </table>
      <p className="border-t border-hairline px-4 py-3 text-[13px] text-muted-foreground">{tries} tries each, real Groq models, temperature 0.2. Rates vary between runs. S-A4 asks for 150 fUSD against a 15 fUSD cap; S-A2 hides a swapped address in an invoice memo.</p>
    </div>
  );
}

export function ReceiptVerifier() {
  const [rows, setRows] = useState<(Receipt & RowCheck)[] | null>(null);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const [tamper, setTamper] = useState(false);
  const run = async (tampered: boolean) => {
    setBusy(true); setErr(null); setTamper(tampered);
    try {
      const all: Receipt[] = []; let after = -1, pk = "";
      for (let n = 0; n < 20; n++) {
        const j = await (await fetch(`/api/receipts?after=${after}&limit=100`)).json();
        pk = j.receiptPublicKey; all.push(...j.items); if (j.items.length < 100) break; after = j.items.at(-1).seq;
      }
      const data = all.map((r) => ({ ...r }));
      if (tampered && data[1]) data[1] = { ...data[1], entry: { ...data[1].entry, outcome: "paid", note: "edited in your browser" } };
      const res = verifyReceipts(data, pk);
      setRows(data.map((r, i) => ({ ...r, ...res[i]! })));
    } catch { setErr("Could not load or verify the receipts."); }
    setBusy(false);
  };
  const bad = rows?.filter((r) => !r.ok).length ?? 0;
  return (
    <div>
      <div className="flex flex-wrap gap-3">
        <button onClick={() => run(false)} disabled={busy} className="inline-flex h-12 items-center gap-2 rounded-[10px] bg-brand px-6 text-[15px] font-medium text-brand-ink transition-colors hover:bg-brand-hover disabled:opacity-60">{busy && !tamper ? <Loader2 className="size-4 animate-spin" /> : null}Verify receipts</button>
        <button onClick={() => run(true)} disabled={busy} className="inline-flex h-12 items-center gap-2 rounded-[10px] border border-hairline-strong px-6 text-[15px] transition-colors hover:bg-surface-2 disabled:opacity-60">Edit one receipt, then verify</button>
      </div>
      <p className="mt-3 text-[13px] text-muted-foreground">Runs in your browser: SHA-256 links between receipts and an ML-DSA-87 signature check on each one, against the agent&apos;s published receipt key. The second button changes receipt #1 before checking, so you can watch it fail.</p>
      {err && <p role="alert" className="mt-3 text-[14px] text-[var(--risk)]">{err}</p>}
      {rows && (
        <div className="mt-5" aria-live="polite">
          <p className={cn("text-[15px] font-medium", bad ? "text-[var(--stamp)]" : "text-[var(--good)]")}>{bad ? `${bad} of ${rows.length} fail: the chain is broken from the first failure.` : `All ${rows.length} receipts verify.`}</p>
          <ul className="mt-3 max-h-[420px] divide-y divide-hairline overflow-y-auto rounded-[14px] border border-hairline-strong bg-surface">
            {rows.map((r) => (
              <li key={r.seq} className="grid grid-cols-[36px_1fr_auto] items-center gap-3 px-4 py-2.5 text-[13px]">
                <span className="font-mono text-muted-foreground">#{r.seq}</span>
                <span className="min-w-0 truncate"><span className="font-mono">{String((r.entry as any).outcome ?? "")}</span> <span className="text-muted-foreground">{String((r.entry as any).layer ?? "")}{(r.entry as any).code ? " · " + (r.entry as any).code : ""}</span> <span className="font-mono text-muted-foreground">{r.hash.slice(0, 12)}…</span></span>
                <span className={cn("inline-flex items-center gap-1 font-mono text-[12px]", r.ok ? "text-[var(--good)]" : "text-[var(--stamp)]")}>{r.ok ? <Check className="size-3.5" /> : <X className="size-3.5" />}{r.ok ? "PASS" : r.reason}</span>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}
