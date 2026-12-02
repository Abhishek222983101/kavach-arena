const ITEMS = [
  { when: "May 2026", t: "Grok and Bankrbot", d: "A Morse-code prompt injection made an AI-linked wallet transfer about $155,000 to $200,000. SlowMist called it a permission chain attack.", src: "Cointelegraph", href: "https://cointelegraph.com/magazine/grok-bankr-wallet-free-nft-prompt-injection" },
  { when: "Tracker", t: "21 agent incidents", d: "One public tracker documents 21 crypto AI-agent incidents and about $52 million in losses.", src: "Ultra Lab", href: "https://ultralab.tw/en/blog/crypto-agent-incident-tracker-21-cases" },
  { when: "Nov 2024", t: "Freysa", d: "An LLM guarded a prize pool with one rule. Attempt 482 broke it and won 13.19 ETH. The only guard was a prompt.", src: "Onchain Atlas", href: "https://www.onchainatlas.org/freysa/history/" },
] as const;

export function Incidents() {
  return (
    <ul className="grid gap-px overflow-hidden rounded-[14px] border border-hairline-strong bg-[var(--hairline-strong)] md:grid-cols-3">
      {ITEMS.map((i) => (
        <li key={i.t} className="flex flex-col bg-surface p-6">
          <p className="font-mono text-[12px] text-muted-foreground">{i.when}</p>
          <h3 className="mt-3 text-[19px] font-medium">{i.t}</h3>
          <p className="mt-2 flex-1 text-[15px] leading-7 text-muted-foreground">{i.d}</p>
          <a href={i.href} target="_blank" rel="noreferrer" className="mt-4 text-[13px] underline decoration-hairline-strong underline-offset-4 hover:decoration-foreground">Source: {i.src}</a>
        </li>
      ))}
    </ul>
  );
}
