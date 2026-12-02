"use client";

import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";

const QA = [
  { q: "Is the key really public?", a: "Yes. K1 (the agent account's classical key) and K2 (the linked ed25519 key) are on the Arena page. Use them through our relayer, or with your own tools. The rules that stop them are on chain." },
  { q: "What stops it?", a: "Four guards, all on chain: the agent's EVM window, its spending rule, the treasury's mandate check, and the owner's post-quantum signature on that mandate. The model is not one of them." },
  { q: "What if the model is fooled?", a: "It can propose anything, and we show it: a prompt-only agent sent a payment ten times over the cap in 8 of 10 tries. The chain refused every one. We also say plainly that the Kavach prompt fooled none of the models we tested (0 of 10)." },
  { q: "Is this real money?", a: "Testnet QOR and fUSD on QoreChain qorechain-diana, with no market value. The transactions, signatures and refusals are real, and so are the code paths." },
  { q: "What does post-quantum add?", a: "Authority comes from ML-DSA-87 signatures, checked on chain by pqcVerify. A quantum computer that recovers classical keys still can't sign an owner mandate." },
  { q: "What is simulated?", a: "Two things, both labelled in the Arena: a “simulate a fooled model” button, and honest in-mandate payments, which are dry runs so visitors can't drain the demo treasury. LIMITS.md lists everything." },
  { q: "Can I use it in my own agent?", a: "Yes. The checks live in @kavach/guard (link a key, sign and seal a mandate, execute, classify the outcome, chain receipts). It is in the repository." },
];

export function Faq() {
  return (
    <Accordion className="w-full">
      {QA.map((x) => (
        <AccordionItem key={x.q} value={x.q} className="border-hairline">
          <AccordionTrigger className="py-5 text-left text-[17px] font-medium hover:no-underline">{x.q}</AccordionTrigger>
          <AccordionContent className="pb-5 text-[15px] leading-7 text-muted-ink">{x.a}</AccordionContent>
        </AccordionItem>
      ))}
    </Accordion>
  );
}
