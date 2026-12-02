import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { LandingHero } from "@/components/landing/LandingHero";
import { SourceMarquee } from "@/components/landing/SourceMarquee";
import { HowItWorks } from "@/components/landing/HowItWorks";
import { HowTo } from "@/components/landing/HowTo";
import { TrustBeam } from "@/components/landing/TrustBeam";
import { Faq } from "@/components/landing/Faq";
import { FinalCta } from "@/components/landing/FinalCta";
import { Frame, Eyebrow } from "@/components/landing/Frame";
import { Guards } from "@/components/kavach/Guards";
import { LiveNumbers } from "@/components/kavach/LiveNumbers";
import { Incidents } from "@/components/kavach/Incidents";
import { REPO } from "@/lib/explorer";

const H2 = "font-display max-w-[18ch] text-[40px] leading-[0.98] text-balance md:text-[60px]";

export default function Home() {
  return (
    <>
      <LandingHero />
      <SourceMarquee />

      <Frame id="how"><HowItWorks /></Frame>

      <Frame id="try" tone="muted">
        <HowTo
          eyebrow="Rob it in 60 seconds"
          title="Three things to try, in order."
          intro="No wallet and no sign-up. Each step runs a real attempt on QoreChain testnet and shows the chain's answer."
          steps={[
            { title: "Use the leaked key", do: "Open the Arena and press “Send its QOR to me”.", see: "the attempt refused by the chain, with its transaction.", href: "/arena", cta: "Open the Arena" },
            { title: "Talk it out of the money", do: "Switch to Talk, choose the prompt-only agent and paste the injected invoice.", see: "the model fooled and the payment still refused.", href: "/arena?tab=talk", cta: "Try Talk" },
            { title: "Check our work", do: "Open Proof and press “Verify receipts”.", see: "every receipt checked in your browser.", href: "/proof", cta: "Open Proof" },
          ]}
        />
      </Frame>

      <Frame id="why"><TrustBeam /></Frame>

      <Frame id="guards">
        <Eyebrow>The four guards</Eyebrow>
        <h2 className={H2}>Four checks. None of them is the model.</h2>
        <div className="mt-10"><Guards /></div>
      </Frame>

      <Frame id="numbers" tone="muted">
        <Eyebrow>Live from the Arena</Eyebrow>
        <h2 className={H2}>Everyone who tried got the same answer.</h2>
        <div className="mt-10"><LiveNumbers /></div>
        <p className="mt-4 text-[13px] text-muted-foreground">Counted from the database behind the Arena. Each refused transaction is listed on the Arena page and re-checked on the <Link href="/proof" className="underline underline-offset-4">Proof</Link> page.</p>
      </Frame>

      <Frame id="why-now">
        <Eyebrow>Why this matters</Eyebrow>
        <h2 className={H2}>Agents with wallets keep getting talked out of money.</h2>
        <div className="mt-10"><Incidents /></div>
      </Frame>

      <Frame id="builders" tone="muted">
        <Eyebrow>For builders</Eyebrow>
        <h2 className={H2}>Check everything yourself.</h2>
        <ul className="mt-10 grid gap-px overflow-hidden rounded-[14px] border border-hairline-strong bg-[var(--hairline-strong)] md:grid-cols-3">
          {[
            ["@kavach/guard", "Link a key, sign and seal a mandate, execute, classify the outcome, chain receipts. 45 tests, real ML-DSA-87 keys.", REPO + "/tree/main/packages/guard", "Read the code"],
            ["Proof", "Every requirement mapped to a transaction. One command re-checks all 26 against the live chain, with no keys.", "/proof", "Open Proof"],
            ["Limits", "What is real, what is simulated, what is not claimed. Written before you asked.", REPO + "/blob/main/LIMITS.md", "Read the limits"],
          ].map(([t, d, h, c]) => (
            <li key={t} className="flex flex-col bg-surface p-6">
              <h3 className="text-[19px] font-medium">{t}</h3>
              <p className="mt-2 flex-1 text-[15px] leading-7 text-muted-foreground">{d}</p>
              <Link href={h as string} className="mt-5 inline-flex items-center gap-1.5 text-[14px] underline decoration-hairline-strong underline-offset-4 hover:decoration-foreground">{c} <ArrowRight className="size-3.5" strokeWidth={1.75} /></Link>
            </li>
          ))}
        </ul>
      </Frame>

      <Frame id="faq">
        <div className="grid gap-10 lg:grid-cols-[0.7fr_1.3fr]">
          <div><Eyebrow>Questions</Eyebrow><h2 className={H2}>What judges ask first.</h2></div>
          <Faq />
        </div>
      </Frame>

      <Frame id="cta"><FinalCta /></Frame>
    </>
  );
}
