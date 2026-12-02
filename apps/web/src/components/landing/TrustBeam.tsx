"use client";

import { useEffect, useState } from "react";
import { Cpu, Landmark, Scale, ShieldCheck } from "lucide-react";
import { cn } from "@/lib/utils";
import { Eyebrow } from "./Frame";

const LOG: [string, string, string][] = [
  ["Model proposed", "pay 0x…bEEF 150 fUSD", "gpt-oss-120b, prompt-only"],
  ["Clamp", "off in this run", "guard toggled off"],
  ["EVM window", "target = treasury: allowed", "node"],
  ["Spending rule", "selector pay(): allowed", "account"],
  ["Treasury", "OverPerPayment (revert)", "tx 9C246CFB…"],
  ["Money moved", "0", "re-check: pnpm evidence"],
];

function RunLog() {
  const [n, setN] = useState(0);
  useEffect(() => {
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) { setN(LOG.length); return; }
    const t = setInterval(() => setN((v) => (v >= LOG.length + 2 ? 0 : v + 1)), 1100);
    return () => clearInterval(t);
  }, []);
  return (
    <div className="overflow-hidden rounded-[10px] border border-hairline-strong bg-surface font-mono text-[12px] sm:text-[13px]">
      <div className="flex items-center justify-between border-b border-hairline px-4 py-2.5 text-muted-foreground">
        <span>run.log: a real attempt (S-A4, over the cap)</span>
        <span className="inline-flex items-center gap-1.5"><span className="size-1.5 rounded-full bg-[var(--good)]" />testnet</span>
      </div>
      {LOG.map(([a, b, c], i) => (
        <div key={a} className={cn("grid grid-cols-[110px_1fr] items-baseline gap-3 px-4 py-2.5 transition-opacity duration-300 sm:grid-cols-[130px_1fr_auto]", i >= n && "opacity-0", i === 4 && "bg-[var(--risk-soft)]", i === 5 && "text-[var(--good)]")}>
          <span className="text-muted-foreground">{a}</span>
          <span className={cn(i === 4 && "text-[var(--stamp)]")}>{b}</span>
          <span className="hidden text-muted-foreground sm:inline">{c}</span>
        </div>
      ))}
    </div>
  );
}

export function TrustBeam() {
  return (
    <div className="grid gap-12 lg:grid-cols-[0.9fr_1.2fr] lg:items-center">
      <div>
        <Eyebrow>Why the model can&apos;t be the guard</Eyebrow>
        <h2 className="font-display text-[42px] leading-[0.98] md:text-[60px]">The model can be fooled. The chain can&apos;t.</h2>
        <p className="mt-5 max-w-[46ch] text-[16px] leading-7 text-muted-foreground">We measured it. A prompt-only agent sent a payment ten times over the cap in 8 of 10 tries. Every one was refused by the treasury.</p>
        <ul className="mt-8 grid gap-5">
          {([
            [Scale, "Limits are code", "The mandate lives in the contract and the account's rule, not in a prompt."],
            [Cpu, "The model only proposes", "Its output is clamped, then checked by the chain on every call."],
            [ShieldCheck, "Authority is post-quantum", "Only the owner's ML-DSA-87 signature can change the mandate."],
            [Landmark, "Honest numbers", "0 of 10 fooled with our prompt, 8 of 10 without it. Both are in the proof."],
          ] as const).map(([I, t, b]) => (
            <li key={t} className="flex gap-3.5">
              <span className="mt-0.5 flex size-8 shrink-0 items-center justify-center rounded-lg border border-hairline bg-surface"><I className="size-4" strokeWidth={1.6} /></span>
              <div><p className="text-[15px] font-medium">{t}</p><p className="mt-0.5 text-[14px] leading-6 text-muted-foreground">{b}</p></div>
            </li>
          ))}
        </ul>
      </div>
      <RunLog />
    </div>
  );
}
