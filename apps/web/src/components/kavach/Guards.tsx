import { AppWindow, FileSignature, Gauge, ShieldCheck } from "lucide-react";

const GUARDS = [
  { I: AppWindow, t: "EVM window", d: "The node admits the agent's classical key only for calls to the treasury: at most 200 transactions, 20 QOR of fees, about 24 hours.", p: "Refusal: no transaction exists" },
  { I: Gauge, t: "Spending rule", d: "The linked key may call exactly one function, Treasury.pay, and move at most 1 uqor per call. Native sends need a permission it doesn't have.", p: "Refusal: code 10, or rule failure" },
  { I: ShieldCheck, t: "Treasury mandate", d: "pay() only reaches payees in the owner's mandate, under a per-payment cap, a daily cap and a budget.", p: "Refusal: NotInMandate, OverPerPayment" },
  { I: FileSignature, t: "Signed and sealed orders", d: "A mandate changes only with the owner's ML-DSA-87 signature, verified on chain, with a nonce that can't be replayed.", p: "Refusal: BadSignature, ReplayedNonce" },
] as const;

export function Guards() {
  return (
    <ul className="grid gap-px overflow-hidden rounded-[14px] border border-hairline-strong bg-[var(--hairline-strong)] md:grid-cols-2">
      {GUARDS.map(({ I, t, d, p }) => (
        <li key={t} className="bg-surface p-6 md:p-8">
          <I className="size-5 text-muted-foreground" strokeWidth={1.5} aria-hidden />
          <h3 className="mt-4 text-[20px] font-medium tracking-[-0.01em]">{t}</h3>
          <p className="mt-2 max-w-[46ch] text-[15px] leading-7 text-muted-foreground">{d}</p>
          <p className="mt-4 font-mono text-[12px] text-muted-foreground">{p}</p>
        </li>
      ))}
    </ul>
  );
}
