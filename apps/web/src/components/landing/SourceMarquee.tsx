import { Marquee } from "@/components/ui/marquee";

const ITEMS = [
  ["QoreChain SDK", "hybrid transactions"],
  ["ML-DSA-87", "owner mandate signatures"],
  ["ML-KEM-1024", "sealed orders to the agent"],
  ["QoreSign", "pqcVerify in the treasury"],
  ["QoreSeal", "agent encryption key on chain"],
  ["EVM windows", "scoped, 24 hours"],
  ["Smart accounts", "linked key, spending rule"],
  ["AMM", "owner swaps QOR for fUSD"],
  ["MCP", "read-only tools for agents"],
  ["QoreScan", "CBOM in CI"],
  ["QoreX", "owner wallet"],
];

export function SourceMarquee() {
  return (
    <section aria-label="QoreChain kits used" className="border-t border-hairline">
      <div className="mx-auto flex w-full max-w-[1200px] items-center gap-6 border-x border-hairline py-5 pl-5 md:pl-10">
        <p className="hidden shrink-0 text-[13px] text-muted-foreground md:block">Built on</p>
        <div className="relative min-w-0 flex-1 overflow-hidden [mask-image:linear-gradient(to_right,transparent,black_8%,black_92%,transparent)]">
          <Marquee pauseOnHover className="[--duration:48s] [--gap:0.75rem] p-0">
            {ITEMS.map(([who, what]) => (
              <span key={who} className="inline-flex items-center gap-2 rounded-full border border-hairline bg-surface px-3 py-1.5 text-[13px] whitespace-nowrap">
                <span className="font-medium">{who}</span>
                <span className="text-muted-foreground">{what}</span>
              </span>
            ))}
          </Marquee>
        </div>
      </div>
    </section>
  );
}
