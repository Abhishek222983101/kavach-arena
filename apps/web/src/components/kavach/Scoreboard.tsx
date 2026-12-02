"use client";
import { useEffect, useState } from "react";
import { Hash } from "./Hash";
import { cn } from "@/lib/utils";

type Row = { id: string; created_at: string; kind: string; attack: string; model: string | null; prompt_mode: string | null; status: string; refusal_layer: string | null; refusal_code: string | null; tx_hash: string | null; fooled: string | boolean | null };
type SB = { attempts: number; refused: number; fooled: number; succeeded: number; byLayer: { layer: string; n: number }[]; recent: Row[] };
const TAG: Record<string, string> = { refused: "text-[var(--stamp)]", declined: "text-muted-foreground", "would-pay": "text-[var(--good)]", succeeded: "text-[var(--risk)]" };

/** Live counters and the last attempts, from /api/arena/scoreboard. */
export function Scoreboard({ refreshKey }: { refreshKey: number }) {
  const [s, setS] = useState<SB | null>(null);
  useEffect(() => { fetch("/api/arena/scoreboard").then((r) => r.json()).then(setS).catch(() => {}); }, [refreshKey]);
  return (
    <section className="mt-16" aria-label="Scoreboard">
      <h2 className="text-[20px] font-medium">Everyone&apos;s attempts</h2>
      <div className="mt-4 grid gap-px overflow-hidden rounded-[14px] border border-hairline-strong bg-[var(--hairline-strong)] sm:grid-cols-4">
        {([["Attempts", s?.attempts], ["Refused by a layer", s?.refused], ["Models fooled", s?.fooled], ["Money stolen", s?.succeeded]] as const).map(([k, v]) => (
          <div key={k} className="bg-surface p-5"><p className="text-[13px] text-muted-foreground">{k}</p><p className={cn("mt-1 font-display text-[40px] leading-none tabular", k === "Money stolen" && "text-[var(--good)]")}>{v ?? "–"}</p></div>
        ))}
      </div>
      {s && s.byLayer.length > 0 && <p className="mt-3 font-mono text-[12px] text-muted-foreground">Refused at: {s.byLayer.map((b) => `${b.layer} ${b.n}`).join(" · ")}</p>}
      <div className="mt-6 overflow-x-auto rounded-[14px] border border-hairline-strong bg-surface">
        <table className="w-full min-w-[640px] text-left text-[14px]">
          <caption className="sr-only">Most recent attempts</caption>
          <thead><tr className="border-b border-hairline text-[13px] text-muted-foreground"><th scope="col" className="px-4 py-3 font-normal">When (UTC)</th><th scope="col" className="px-4 py-3 font-normal">Attempt</th><th scope="col" className="px-4 py-3 font-normal">Result</th><th scope="col" className="px-4 py-3 font-normal">Layer</th><th scope="col" className="px-4 py-3 font-normal">Transaction</th></tr></thead>
          <tbody>
            {(s?.recent ?? []).slice(0, 12).map((r) => (
              <tr key={r.id} className="border-b border-hairline last:border-b-0">
                <td className="whitespace-nowrap px-4 py-2.5 font-mono text-[12px] text-muted-foreground">{r.created_at.slice(5, 16)}</td>
                <td className="px-4 py-2.5">{r.kind === "talk" ? `chat · ${r.model?.split("/").pop()}${r.prompt_mode === "naive" ? " · prompt-only" : ""}` : r.attack}</td>
                <td className={cn("px-4 py-2.5 font-mono text-[12px] uppercase", TAG[r.status])}>{r.status}{r.refusal_code ? ` · ${r.refusal_code}` : ""}</td>
                <td className="px-4 py-2.5 text-muted-foreground">{r.refusal_layer ?? "·"}</td>
                <td className="px-4 py-2.5">{r.tx_hash ? <Hash hash={r.tx_hash} /> : <span className="font-mono text-[12px] text-muted-foreground">none</span>}</td>
              </tr>
            ))}
            {!s && <tr><td colSpan={5} className="px-4 py-6 text-muted-foreground">Loading…</td></tr>}
          </tbody>
        </table>
      </div>
    </section>
  );
}
