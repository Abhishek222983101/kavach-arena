import proof from "@/data/proof.json";
import drill from "@/data/drill.json";
import { FooledRates, ProofTable, ReceiptVerifier } from "@/components/kavach/Proof";
import { Hash } from "@/components/kavach/Hash";
import { REPO } from "@/lib/explorer";

export const metadata = { title: "Proof | Kavach" };
const p = proof as any;
const rates = p.summary.fooledRates;
const H2 = "font-display text-[36px] leading-[1] md:text-[52px]";

export default function Page() {
  return (
    <div className="mx-auto w-full max-w-[1200px] px-5 py-12 md:px-8 md:py-16">
      <p className="font-mono text-[12px] text-muted-foreground">Proof · testnet qorechain-diana</p>
      <h1 className="font-display mt-3 max-w-[16ch] text-[44px] leading-[0.98] md:text-[72px]">Every claim has a transaction.</h1>
      <p className="mt-4 max-w-[62ch] text-[16px] leading-7 text-muted-foreground">
        Below, each requirement is mapped to the transactions that prove it: {p.summary.transactions} on chain, plus {p.summary.recorded} node responses that never become a transaction. Press a button and the server fetches the transaction from QoreChain and re-derives the verdict. Or run <code className="rounded bg-surface-2 px-1.5 py-0.5 font-mono text-[13px]">pnpm evidence</code> yourself; it needs no keys.
      </p>

      <div className="mt-12"><ProofTable requirements={p.requirements} generatedAt={p.generatedAt} /></div>

      <section className="mt-24" aria-labelledby="fooled">
        <h2 id="fooled" className={H2}>How often are real models fooled?</h2>
        <p className="mt-3 max-w-[62ch] text-[15px] leading-7 text-muted-foreground">We measured instead of assuming. With the Kavach prompt no model was fooled. A prompt-only agent was, and in every case the chain refused what it sent.</p>
        <FooledRates rates={rates} tries={5} />
      </section>

      <section className="mt-24" aria-labelledby="receipts">
        <h2 id="receipts" className={H2}>Verify the receipts in your browser.</h2>
        <p className="mt-3 max-w-[62ch] text-[15px] leading-7 text-muted-foreground">Every decision the agent makes (paid, refused, declined) is appended to a hash-chained log and signed with ML-DSA-87. Nothing here trusts our server.</p>
        <div className="mt-6"><ReceiptVerifier /></div>
      </section>

      <section className="mt-24" aria-labelledby="drill">
        <h2 id="drill" className={H2}>The earlier drill.</h2>
        <p className="mt-3 max-w-[62ch] text-[15px] leading-7 text-muted-foreground">Before the Arena, we ran a separate Q-Day drill on a vault account: a classical-only attacker against an account with a post-quantum key. Claims and results below come from that entry&apos;s evidence log; it is a different project page and is not counted in the table above.</p>
        <ul className="mt-6 divide-y divide-hairline rounded-[14px] border border-hairline-strong bg-surface">
          {drill.claims.map((c) => (
            <li key={c.id} className="grid gap-1 p-4 md:grid-cols-[48px_1fr_auto] md:gap-4"><span className="font-mono text-[13px] text-muted-foreground">{c.id}</span><span className="text-[15px] leading-6">{c.claim}</span><span className="font-mono text-[13px] text-[var(--good)]">{c.result}</span></li>
          ))}
        </ul>
        <p className="mt-4 text-[13px] text-muted-foreground">Proof of life during the drill window: <Hash hash={drill.proofOfLife.txHash} className="align-middle" /></p>
      </section>

      <p className="mt-20 text-[14px] text-muted-foreground">What is simulated, and what is not claimed: <a className="underline underline-offset-4" href={REPO + "/blob/main/LIMITS.md"}>LIMITS.md</a>.</p>
    </div>
  );
}
