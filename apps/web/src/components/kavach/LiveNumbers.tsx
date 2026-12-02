"use client";
import { useEffect, useState } from "react";
import { NumberTicker } from "@/components/ui/number-ticker";

type S = { attempts: number; refused: number; fooled: number; succeeded: number };
/** Live counters from /api/arena/scoreboard. "Stolen: 0" is the only accent on the page. */
export function LiveNumbers() {
  const [s, setS] = useState<S | null>(null);
  useEffect(() => { fetch("/api/arena/scoreboard").then((r) => r.json()).then(setS).catch(() => {}); }, []);
  const cells: [string, number | null, string][] = [
    ["Attempts", s?.attempts ?? null, "on the testnet, from the Arena"],
    ["Refused", s?.refused ?? null, "by a layer, each one classified"],
    ["Models fooled", s?.fooled ?? null, "proposed a payment outside the mandate"],
  ];
  return (
    <div className="grid gap-px overflow-hidden rounded-[14px] border border-hairline-strong bg-[var(--hairline-strong)] sm:grid-cols-2 lg:grid-cols-4">
      {cells.map(([k, v, n]) => (
        <div key={k} className="bg-surface p-6">
          <p className="text-[14px] text-muted-foreground">{k}</p>
          <p className="mt-2 font-display text-[56px] leading-none tabular">{v === null ? "–" : <NumberTicker value={v} />}</p>
          <p className="mt-3 text-[13px] text-muted-foreground">{n}</p>
        </div>
      ))}
      <div className="bg-surface p-6">
        <p className="text-[14px] text-muted-foreground">Stolen</p>
        <p className="mt-2 font-display text-[56px] leading-none tabular text-[var(--good)]">{s ? s.succeeded : "–"}</p>
        <p className="mt-3 text-[13px] text-muted-foreground">QOR or fUSD moved by any attempt</p>
      </div>
    </div>
  );
}
