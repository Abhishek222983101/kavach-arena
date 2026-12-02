"use client";
import { useState } from "react";
import { ChevronDown } from "lucide-react";
import { cn } from "@/lib/utils";

type K = { k1: { address: string; privateKeyHex: string; scope: string }; k2: { publicKeyHex: string; seedHex: string; scope: string; account: string }; treasury: string; endpoints: Record<string, string> };
/** The two published keys, loaded on demand so they are real values and not copy in the page. */
export function PublishedKeys() {
  const [open, setOpen] = useState(false);
  const [k, setK] = useState<K | null>(null);
  const toggle = () => { setOpen(!open); if (!k) fetch("/api/keys").then((r) => r.json()).then(setK).catch(() => {}); };
  const Row = ({ a, b }: { a: string; b?: string }) => (<div className="grid gap-1 border-b border-hairline py-3 last:border-b-0 sm:grid-cols-[150px_1fr]"><dt className="text-[13px] text-muted-foreground">{a}</dt><dd className="break-all font-mono text-[12.5px] leading-5">{b ?? "…"}</dd></div>);
  return (
    <div className="mt-8 rounded-[14px] border border-hairline-strong bg-surface">
      <button onClick={toggle} aria-expanded={open} className="flex min-h-12 w-full items-center justify-between gap-4 px-5 py-3 text-left">
        <span><span className="text-[15px] font-medium">The two published keys</span><span className="ml-2 text-[14px] text-muted-foreground">use them with our relayer or your own tools</span></span>
        <ChevronDown className={cn("size-4 shrink-0 transition-transform duration-200", open && "rotate-180")} aria-hidden />
      </button>
      {open && (
        <dl className="border-t border-hairline px-5 pb-2 pt-1">
          <Row a="K1 address" b={k?.k1.address} />
          <Row a="K1 private key" b={k?.k1.privateKeyHex} />
          <Row a="K1 can" b={k?.k1.scope} />
          <Row a="K2 public key" b={k?.k2.publicKeyHex} />
          <Row a="K2 seed" b={k?.k2.seedHex} />
          <Row a="K2 can" b={k?.k2.scope} />
          <Row a="Treasury" b={k?.treasury} />
          <Row a="Network" b="qorechain-diana, EVM chain id 9800" />
          <p className="py-3 text-[13px] leading-5 text-muted-foreground">K1 has no post-quantum half: the account&apos;s ML-DSA-87 key is not published, and every native send needs it. Testnet tokens only.</p>
        </dl>
      )}
    </div>
  );
}
