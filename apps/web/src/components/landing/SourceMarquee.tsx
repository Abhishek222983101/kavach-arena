const ITEMS = [
  ["QoreChain SDK", "hybrid transactions"],
  ["ML-DSA-87", "owner mandate signatures"],
  ["ML-KEM-1024", "sealed orders to the agent"],
  ["QoreSign", "pqcVerify in the treasury"],
  ["QoreSeal", "agent key on chain"],
  ["EVM windows", "scoped, 24 hours"],
  ["Smart accounts", "linked key, spending rule"],
  ["AMM", "owner swaps QOR for fUSD"],
  ["MCP", "read-only tools"],
  ["QoreScan", "CBOM in CI"],
];

/** The QoreChain kits we use. Static on purpose: nothing here moves on its own. */
export function SourceMarquee() {
  return (
    <section aria-label="QoreChain kits used" className="border-t border-hairline">
      <div className="mx-auto w-full max-w-[1200px] border-x border-hairline px-5 py-6 md:px-10">
        <p className="text-[13px] text-muted-foreground">Built on QoreChain</p>
        <ul className="mt-3 flex flex-wrap gap-2">
          {ITEMS.map(([who, what]) => (
            <li key={who} className="inline-flex items-center gap-2 rounded-full border border-hairline bg-surface px-3 py-1.5 text-[13px]">
              <span className="font-medium">{who}</span>
              <span className="text-muted-foreground">{what}</span>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
