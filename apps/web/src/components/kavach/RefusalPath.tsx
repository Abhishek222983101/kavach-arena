"use client";
/* The signature moment: an attempt travels down the layers and stops at the one that refuses it, which gets stamped.
   Reduced motion shows the final state at once. */
import { useEffect, useState } from "react";
import { useReducedMotion } from "motion/react";
import { cn } from "@/lib/utils";

export type LayerId = "model" | "clamp" | "window" | "account" | "treasury" | "owner";
export const LAYERS: { id: LayerId; name: string; note: string }[] = [
  { id: "model", name: "The model", note: "reads the message, can be fooled" },
  { id: "clamp", name: "Clamp", note: "off-chain limits on the plan" },
  { id: "window", name: "EVM window", note: "targets, count, value, 24 h (node)" },
  { id: "account", name: "Account rule", note: "permission, per-call limit, one function" },
  { id: "treasury", name: "Treasury", note: "owner's mandate, checked in the contract" },
  { id: "owner", name: "Owner's key", note: "ML-DSA-87, offline, post-quantum" },
];

/** API layer names -> the layer that is stamped. */
export function layerOf(apiLayer?: string | null): LayerId | null {
  switch (apiLayer) {
    case "model": return "model";
    case "clamp": return "clamp";
    case "window": return "window";
    case "rule": case "permission": case "chain": case "nonce": return "account";
    case "treasury": return "treasury";
    default: return null;
  }
}

export function RefusalPath({ layer, code, running = false, moved = "0", className, compact = false }: { layer: LayerId | null; code?: string | null; running?: boolean; moved?: string; className?: string; compact?: boolean }) {
  const reduce = useReducedMotion();
  const stop = layer ? LAYERS.findIndex((l) => l.id === layer) : -1;
  const [at, setAt] = useState(-1);
  useEffect(() => {
    if (running) { setAt(0); return; }
    if (stop < 0) { setAt(-1); return; }
    if (reduce) { setAt(stop); return; }
    setAt(0);
    let i = 0;
    const t = setInterval(() => { i += 1; setAt(i); if (i >= stop) clearInterval(t); }, 260);
    return () => clearInterval(t);
  }, [stop, running, reduce, layer, code]);

  return (
    <ol className={cn("relative grid gap-0", className)} aria-label="Layers an attempt passes through">
      {LAYERS.map((l, i) => {
        const refused = !running && stop === i && at >= i;
        const passed = !running && stop >= 0 && at > i;
        const unreached = !running && stop >= 0 && i > stop;
        const live = running && i === Math.min(at, LAYERS.length - 1);
        return (
          <li key={l.id} className={cn("relative grid grid-cols-[20px_1fr_auto] items-center gap-3 border-b border-hairline py-3 last:border-b-0", unreached && "opacity-45")}>
            <span className="relative flex h-full justify-center" aria-hidden>
              <span className={cn("absolute bottom-[-13px] top-[-13px] w-px bg-hairline-strong", i === 0 && "top-1/2", i === LAYERS.length - 1 && "bottom-1/2")} />
              <span className={cn("relative z-10 size-2.5 self-center rounded-full border bg-surface transition-colors duration-300", passed && "border-[var(--good)] bg-[var(--good)]", refused && "border-[var(--stamp)] bg-[var(--stamp)]", live && "animate-pulse border-ink bg-ink", !passed && !refused && !live && "border-hairline-strong")} />
            </span>
            <div className="min-w-0">
              <p className={cn("text-[15px] font-medium leading-5", refused && "text-[var(--stamp)]")}>{l.name}</p>
              {!compact && <p className="text-[13px] leading-5 text-muted-foreground">{l.note}</p>}
            </div>
            <div className="min-h-8 text-right" aria-live="polite">
              {refused && (
                <span className="inline-flex origin-center -rotate-3 items-center gap-1.5 rounded-[4px] border-2 border-[var(--stamp)] px-2 py-0.5 font-mono text-[12px] font-semibold uppercase tracking-wide text-[var(--stamp)] [animation:stamp_320ms_var(--ease)_both]">
                  Refused{code ? ` · ${code}` : ""}
                </span>
              )}
              {passed && <span className="font-mono text-[12px] text-muted-foreground">passed</span>}
            </div>
          </li>
        );
      })}
      <li className="grid grid-cols-[20px_1fr_auto] items-center gap-3 pt-3">
        <span aria-hidden />
        <p className="text-[13px] text-muted-foreground">Money moved</p>
        <p className="font-mono text-[15px] tabular text-[var(--good)]">{running ? "…" : stop >= 0 ? moved : "·"}</p>
      </li>
    </ol>
  );
}
