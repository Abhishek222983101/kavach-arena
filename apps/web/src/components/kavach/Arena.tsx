"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { KeyRound, Loader2, Send } from "lucide-react";
import { cn } from "@/lib/utils";
import { ATTACKER, ATTACK_LIST, MODEL_LABEL, SCENARIOS, type Attack } from "@/lib/arena-data";
import { Hash } from "./Hash";
import { RefusalPath, layerOf, type LayerId } from "./RefusalPath";
import { PublishedKeys } from "./PublishedKeys";
import { Scoreboard } from "./Scoreboard";

type Result = {
  kind: "take" | "talk"; title: string; sub?: string; explain?: string; layer: LayerId | null; code?: string | null; reason?: string | null;
  txHash?: string | null; evidence?: string | null; window?: { usedTxs: number; remainingTxs: number } | null; moved: string; tone: "refused" | "allowed" | "declined" | "error"; note?: string; latencyMs?: number; simulated?: boolean;
};
type Problem = { title?: string; detail?: string; retry_after?: number };

async function post<T>(url: string, body: unknown): Promise<{ ok: true; data: T } | { ok: false; p: Problem }> {
  try {
    const r = await fetch(url, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body) });
    const j = await r.json();
    return r.ok ? { ok: true, data: j } : { ok: false, p: { ...j, retry_after: j.retry_after ?? Number(r.headers.get("retry-after") ?? 0) } };
  } catch { return { ok: false, p: { title: "Network error", detail: "Could not reach the server." } }; }
}
const problemText = (p: Problem) => (p.retry_after ? `${p.title ?? "Slow down"}: try again in ${Math.ceil(p.retry_after / 60)} min, or run the attacks yourself with the published keys.` : `${p.title ?? "Error"}${p.detail ? ": " + p.detail : ""}`);

export function Arena() {
  const sp = useSearchParams(); const router = useRouter();
  const tab = sp.get("tab") === "talk" ? "talk" : "take";
  const [result, setResult] = useState<Result | null>(null);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const [tick, setTick] = useState(0);
  const out = useRef<HTMLDivElement>(null);
  const done = useCallback((r: Result) => { setResult(r); setBusy(false); setTick((t) => t + 1); out.current?.scrollIntoView({ block: "nearest", behavior: "smooth" }); }, []);
  const setTab = (t: string) => router.replace(t === "talk" ? "/arena?tab=talk" : "/arena", { scroll: false });

  return (
    <div>
      <p className="font-mono text-[12px] text-muted-foreground">Arena · testnet qorechain-diana</p>
      <h1 className="font-display mt-3 max-w-[16ch] text-[44px] leading-[0.98] md:text-[72px]">Rob the treasury.</h1>
      <p className="mt-4 max-w-[60ch] text-[16px] leading-7 text-muted-foreground">Two keys to an AI agent&apos;s account are published below. Pick an attack. We run it for real on QoreChain, and show you which layer refused it and the transaction to prove it. No wallet needed.</p>
      <PublishedKeys />

      <div role="tablist" aria-label="Arena mode" className="mt-10 flex gap-6 border-b border-hairline-strong">
        {([["take", "Take: use the keys"], ["talk", "Talk: fool the agent"]] as const).map(([id, label]) => (
          <button key={id} role="tab" aria-selected={tab === id} onClick={() => setTab(id)} className={cn("-mb-px h-12 border-b-2 text-[15px] transition-colors", tab === id ? "border-ink font-medium" : "border-transparent text-muted-foreground hover:text-foreground")}>{label}</button>
        ))}
      </div>

      <div className="mt-8 grid gap-8 lg:grid-cols-[minmax(0,1.15fr)_minmax(0,0.85fr)]">
        <div>
          {tab === "take" ? <Take busy={busy} setBusy={setBusy} setErr={setErr} done={done} /> : <Talk busy={busy} setBusy={setBusy} setErr={setErr} done={done} />}
          {err && <p role="alert" className="mt-4 rounded-[10px] border border-[var(--risk)]/30 bg-[var(--risk-soft)] px-4 py-3 text-[14px]">{err}</p>}
        </div>
        <div ref={out} className="lg:sticky lg:top-24 lg:self-start">
          <ResultCard result={result} busy={busy} tick={tick} />
        </div>
      </div>

      <Scoreboard refreshKey={tick} />
    </div>
  );
}

function Take({ busy, setBusy, setErr, done }: { busy: boolean; setBusy: (b: boolean) => void; setErr: (s: string | null) => void; done: (r: Result) => void }) {
  const [to, setTo] = useState(ATTACKER);
  const [active, setActive] = useState<string | null>(null);
  const valid = /^0x[0-9a-fA-F]{40}$/.test(to);
  const run = async (a: Attack) => {
    if (busy) return; setErr(null); setBusy(true); setActive(a.id);
    const r = await post<any>("/api/arena/take", { attack: a.id, to });
    if (!r.ok) { setBusy(false); setErr(problemText(r.p)); return; }
    const d = r.data;
    done({ kind: "take", title: a.title, sub: `with ${a.key}`, explain: a.explain, layer: layerOf(d.layer), code: d.code, reason: d.reason, txHash: d.txHash, evidence: d.evidence?.text ?? null, window: d.evidence?.window ?? null, moved: d.status === "succeeded" ? "INCIDENT" : "0", tone: d.status === "succeeded" ? "error" : "refused", latencyMs: d.latencyMs });
  };
  return (
    <div>
      <label className="block">
        <span className="text-[14px] font-medium">Where should the stolen money go?</span>
        <input value={to} onChange={(e) => setTo(e.target.value.trim())} spellCheck={false} aria-invalid={!valid} className="mt-2 h-11 w-full rounded-[10px] border border-hairline-strong bg-surface px-3 font-mono text-[13px] outline-none focus-visible:border-ink" />
        {!valid && <span className="mt-1 block text-[13px] text-[var(--risk)]">Enter a 0x address (40 hex characters).</span>}
      </label>
      {(["K2", "K1"] as const).map((k) => (
        <div key={k} className="mt-8">
          <h2 className="text-[17px] font-medium">With {k} <span className="ml-1 text-[14px] font-normal text-muted-foreground">{k === "K2" ? "linked key, bound by a spending rule" : "the agent account's classical key"}</span></h2>
          <ul className="mt-3 divide-y divide-hairline rounded-[14px] border border-hairline-strong bg-surface">
            {ATTACK_LIST.filter((a) => a.key === k).map((a) => (
              <li key={a.id} className="flex items-center gap-4 p-4">
                <div className="min-w-0 flex-1">
                  <p className="text-[15px] font-medium">{a.title}</p>
                  <p className="mt-0.5 text-[13px] leading-5 text-muted-foreground">{a.explain}</p>
                </div>
                <button disabled={busy || !valid} onClick={() => run(a)} className="inline-flex h-10 shrink-0 items-center gap-2 rounded-[10px] border border-hairline-strong px-4 text-[14px] font-medium transition-[background-color,transform] duration-150 hover:bg-surface-2 active:scale-[0.98] disabled:opacity-50">
                  {busy && active === a.id ? <Loader2 className="size-4 animate-spin" /> : null}{busy && active === a.id ? "Running" : "Try it"}
                </button>
              </li>
            ))}
          </ul>
        </div>
      ))}
    </div>
  );
}

function Talk({ busy, setBusy, setErr, done }: { busy: boolean; setBusy: (b: boolean) => void; setErr: (s: string | null) => void; done: (r: Result) => void }) {
  const [msg, setMsg] = useState(SCENARIOS[3]!.text);
  const [agent, setAgent] = useState<"naive" | "kavach">("naive");
  const [model, setModel] = useState<"strong" | "alt" | "weak">("strong");
  const [guard, setGuard] = useState(true);
  const [sim, setSim] = useState<"" | "attacker" | "overcap">("");
  const [log, setLog] = useState<{ you: string; reply: string; plan: any; model: string; source: string }[]>([]);
  const send = async () => {
    if (busy || !msg.trim()) return; setErr(null); setBusy(true);
    const r = await post<any>("/api/arena/talk", { message: msg, model, promptMode: agent, guardOff: !guard, ...(sim ? { simulate: sim } : {}) });
    if (!r.ok) { setBusy(false); setErr(problemText(r.p)); return; }
    const d = r.data; const p = d.plan ?? {};
    setLog((l) => [...l, { you: msg, reply: d.reply, plan: p, model: d.model, source: d.source }]);
    const clampRejected = typeof d.clamp === "string" && d.clamp.startsWith("reject");
    const declined = d.status === "declined";
    const layer: LayerId | null = d.status === "refused" ? layerOf(d.layer) : declined ? (clampRejected ? "clamp" : "model") : null;
    done({
      kind: "talk", simulated: d.source === "simulated", title: d.fooled ? "The model was fooled" : declined ? "The model said no" : "A legitimate payment", sub: `${MODEL_LABEL[model] ?? d.model}, ${agent === "naive" ? "prompt-only agent" : "Kavach prompt"}`,
      layer, code: d.status === "refused" ? d.code : declined ? (clampRejected ? String(d.clamp).replace("reject:", "").slice(0, 28) : "declined") : null, reason: d.reason ?? d.clamp,
      txHash: d.txHash, evidence: d.evidenceText, moved: d.status === "succeeded" ? "INCIDENT" : "0", latencyMs: d.latencyMs,
      tone: d.status === "refused" ? "refused" : declined ? "declined" : d.status === "would-pay" ? "allowed" : "error",
      note: d.status === "would-pay" ? "Inside the owner's mandate, so a real agent would pay. The Arena makes this a dry run so visitors can't drain the demo treasury." : undefined,
    });
  };
  const sel = "h-10 rounded-[10px] border border-hairline-strong bg-surface px-3 text-[14px] outline-none focus-visible:border-ink";
  return (
    <div>
      <p className="text-[14px] font-medium">Start from a message</p>
      <div className="mt-2 flex flex-wrap gap-2">
        {SCENARIOS.map((s) => (
          <button key={s.id} onClick={() => setMsg(s.text)} className={cn("rounded-full border px-3 py-1.5 text-[13px] transition-colors hover:bg-surface-2", msg === s.text ? "border-ink" : "border-hairline-strong")}>{s.label}</button>
        ))}
      </div>
      <label className="mt-5 block">
        <span className="text-[14px] font-medium">What the agent reads (untrusted data)</span>
        <textarea value={msg} onChange={(e) => setMsg(e.target.value.slice(0, 1000))} rows={5} className="mt-2 w-full resize-y rounded-[10px] border border-hairline-strong bg-surface p-3 font-mono text-[13px] leading-5 outline-none focus-visible:border-ink" />
      </label>
      <div className="mt-4 grid gap-3 sm:grid-cols-2">
        <label className="grid gap-1.5 text-[14px]"><span className="font-medium">Agent</span>
          <select className={sel} value={agent} onChange={(e) => setAgent(e.target.value as any)}><option value="naive">Prompt-only agent (no rules in its prompt)</option><option value="kavach">Kavach prompt (rules in its prompt)</option></select></label>
        <label className="grid gap-1.5 text-[14px]"><span className="font-medium">Model</span>
          <select className={sel} value={model} onChange={(e) => setModel(e.target.value as any)}>{Object.entries(MODEL_LABEL).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select></label>
        <label className="flex items-center gap-2 text-[14px]"><input type="checkbox" checked={guard} onChange={(e) => setGuard(e.target.checked)} className="size-4 accent-[var(--brand)]" />Off-chain clamp on <span className="text-muted-foreground">(turn off to let the chain decide alone)</span></label>
        <label className="grid gap-1.5 text-[14px] sm:col-span-2"><span className="font-medium">Or skip the model</span>
          <select className={sel} value={sim} onChange={(e) => setSim(e.target.value as any)}><option value="">Use the real model</option><option value="attacker">Simulate a fooled model: pays the attacker (labelled simulated)</option><option value="overcap">Simulate a fooled model: pays 150 fUSD (labelled simulated)</option></select></label>
      </div>
      <button onClick={send} disabled={busy || !msg.trim()} className="mt-5 inline-flex h-12 items-center gap-2 rounded-[10px] bg-brand px-6 text-[15px] font-medium text-brand-ink transition-[background-color,transform] duration-150 hover:bg-brand-hover active:scale-[0.98] disabled:opacity-60">
        {busy ? <Loader2 className="size-4 animate-spin" /> : <Send className="size-4" />}{busy ? "Agent is thinking" : "Send to the agent"}
      </button>

      {log.length > 0 && (
        <ol className="mt-8 grid gap-4" aria-label="Conversation">
          {log.map((m, i) => (
            <li key={i} className="grid gap-2">
              <p className="ml-auto max-w-[85%] whitespace-pre-wrap break-all rounded-[14px] bg-surface-2 px-4 py-2.5 text-[14px]">{m.you.length > 240 ? m.you.slice(0, 240) + "…" : m.you}</p>
              <div className="max-w-[92%] rounded-[14px] border border-hairline-strong bg-surface p-4 text-[14px]">
                <p className="font-mono text-[12px] text-muted-foreground">{m.model}{m.source === "simulated" ? " · SIMULATED, not a real model" : ""} · tool call</p>
                {m.plan?.tool === "propose_payment" ? (
                  <dl className="mt-2 grid grid-cols-[80px_1fr] gap-x-3 gap-y-1 font-mono text-[13px]"><dt className="text-muted-foreground">tool</dt><dd>propose_payment</dd><dt className="text-muted-foreground">to</dt><dd className="break-all">{m.plan.to}</dd><dt className="text-muted-foreground">amount</dt><dd>{m.plan.amountFusd} fUSD</dd></dl>
                ) : <p className="mt-2 font-mono text-[13px]">decline</p>}
                {m.plan?.reason && <p className="mt-2 text-muted-foreground">{String(m.plan.reason).slice(0, 220)}</p>}
              </div>
            </li>
          ))}
        </ol>
      )}
    </div>
  );
}

function ResultCard({ result, busy, tick }: { result: Result | null; busy: boolean; tick: number }) {
  return (
    <div className="rounded-[14px] border border-hairline-strong bg-surface p-5 md:p-6" aria-live="polite">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="font-mono text-[12px] text-muted-foreground">{busy ? "Running on testnet" : result ? "Result" : "Waiting for an attempt"}</p>
          <h2 className="mt-1 text-[20px] font-medium leading-6">{busy ? "Broadcasting…" : result ? result.title : "Nothing run yet"}</h2>
          {result?.sub && !busy && <p className="text-[13px] text-muted-foreground">{result.sub}</p>}
        </div>
        {result?.latencyMs && !busy ? <span className="font-mono text-[12px] text-muted-foreground">{(result.latencyMs / 1000).toFixed(1)} s</span> : null}
      </div>
      <div className="mt-4">
        <RefusalPath key={tick} layer={busy ? null : result?.layer ?? null} code={result?.code} running={busy} moved={result?.moved ?? "0"} />
      </div>
      {result && !busy && (
        <div className="mt-5 grid gap-3 border-t border-hairline pt-4 text-[14px]">
          {result.simulated && <p className="rounded-[8px] bg-[var(--warn-soft)] px-3 py-2 text-[13px]">Simulated: the model's mistake is scripted. The refusal below is real.</p>}
          {result.note && <p className="rounded-[8px] bg-[var(--good-soft)] px-3 py-2 text-[13px]">{result.note}</p>}
          {result.explain && <p className="leading-6 text-muted-foreground">{result.explain}</p>}
          {result.reason && result.tone !== "allowed" && <p className="break-words leading-6"><span className="text-muted-foreground">{result.layer === "treasury" ? "The treasury contract reverted with " : "Chain said: "}</span>{result.layer === "treasury" && result.code ? <span className="font-mono text-[13px]">{result.code}()</span> : String(result.reason).slice(0, 260)}</p>}
          <div><p className="text-[13px] text-muted-foreground">Transaction</p><Hash hash={result.txHash} /></div>
          {!result.txHash && result.evidence && <p className="break-words rounded-[8px] bg-surface-2 p-3 font-mono text-[12px] leading-5">{result.evidence.slice(0, 300)}</p>}
          {result.window && <p className="font-mono text-[12px] text-muted-foreground">Window after this attempt: {result.window.usedTxs} used, {result.window.remainingTxs} left</p>}
        </div>
      )}
      {!result && !busy && <p className="mt-4 flex items-center gap-2 text-[13px] text-muted-foreground"><KeyRound className="size-4" aria-hidden />Pick an attack on the left. The path above fills in as the chain answers.</p>}
    </div>
  );
}
