"use client";

/* "How it works", driven only by scrolling. A signal-blue rail fills as you scroll the four steps; the diagram beside it
   moves to the matching state. Stage comes from scroll progress through the list, so it never skips a step.
   Phones get one diagram per step, which plays when that step scrolls into view. */
import { useCallback, useRef, useState } from "react";
import { motion, useMotionValueEvent, useReducedMotion, useScroll, useSpring } from "motion/react";
import { cn } from "@/lib/utils";
import { Eyebrow } from "./Frame";
import { Frame } from "./Diagram";
import { StepPanel, type Step } from "@/components/kavach/StepPanel";

const STEPS = [
  { n: "1", title: "The owner signs a mandate", text: "Who may be paid, how much, until when. Signed with ML-DSA-87, sealed with ML-KEM-1024 to the agent's key, and checked again on chain." },
  { n: "2", title: "The agent decides", text: "A model reads invoices and messages as untrusted data and proposes payments. It can propose anything, including what an attacker wrote." },
  { n: "3", title: "The chain decides again", text: "The agent's window, its spending rule and the treasury's mandate check run on every call. The model can't change any of them." },
  { n: "4", title: "Everything is signed and public", text: "Each decision is a signed receipt. Each refusal is a transaction you can open in the explorer." },
] as const;

/** Mounts its children the first time they scroll into view, so their entrance animation is seen. */
function WhenSeen({ children, className }: { children: React.ReactNode; className?: string }) {
  const [seen, setSeen] = useState(false);
  const ref = useCallback((node: HTMLElement | null) => {
    if (!node) return;
    const io = new IntersectionObserver(([e]) => { if (e.isIntersecting) { setSeen(true); io.disconnect(); } }, { rootMargin: "0px 0px -20% 0px" });
    io.observe(node);
  }, []);
  return <div ref={ref} className={className}>{seen ? children : null}</div>;
}

export function HowItWorks() {
  const [active, setActive] = useState<Step>(0);
  const list = useRef<HTMLDivElement>(null);
  const reduce = useReducedMotion();
  const { scrollYProgress } = useScroll({ target: list, offset: ["start 62%", "end 62%"] });
  const fill = useSpring(scrollYProgress, { stiffness: 140, damping: 28, restDelta: 0.001 });
  useMotionValueEvent(scrollYProgress, "change", (v) => setActive(Math.max(0, Math.min(3, Math.floor(v * 4))) as Step));

  return (
    <div>
      <Eyebrow>How it works</Eyebrow>
      <h2 className="font-display max-w-[16ch] text-[42px] leading-[0.98] text-balance md:text-[64px]">From a signed mandate to a refused attack.</h2>
      <p className="mt-5 max-w-[52ch] text-[16px] leading-7 text-muted-foreground md:text-[17px]">Four steps, from the owner’s signature to the public record. Keep scrolling; the panel follows.</p>

      <div className="mt-10 grid gap-8 lg:mt-14 lg:grid-cols-[minmax(300px,0.6fr)_minmax(0,1.4fr)] lg:gap-12">
        <div ref={list} className="relative pl-8 md:pl-10">
          <span className="absolute bottom-0 left-[5px] top-0 w-px bg-hairline-strong md:left-[7px]" aria-hidden />
          <motion.span className="absolute left-[5px] top-0 w-px origin-top bg-signal md:left-[7px]" style={{ scaleY: reduce ? scrollYProgress : fill, height: "100%" }} aria-hidden />
          {STEPS.map((s, i) => {
            const on = i === active;
            return (
              <div key={s.n} className="relative flex min-h-[40vh] flex-col justify-center py-6 lg:min-h-[54vh] lg:py-10">
                <span className={cn("absolute -left-[31px] top-1/2 size-[11px] -translate-y-1/2 border bg-background transition-colors duration-300 md:-left-[39px]", i <= active ? "border-signal" : "border-hairline-strong", on && "bg-signal")} aria-hidden />
                <h3 className={cn("flex items-baseline gap-3 text-[22px] tracking-[-0.01em] transition-colors duration-300 md:text-[26px]", on ? "text-foreground" : "text-muted-foreground")}>
                  <span className={cn("font-mono text-[15px]", on && "text-signal")}>{s.n}</span>
                  {s.title}
                </h3>
                <p className="mt-3 max-w-[44ch] text-[15px] leading-7 text-muted-foreground md:pl-7 md:text-[16px]">{s.text}</p>
                <div className="-ml-8 mt-6 lg:hidden">
                  <WhenSeen className="min-h-[560px]">
                    <Frame label="[ example ]"><StepPanel step={i as Step} /></Frame>
                  </WhenSeen>
                </div>
              </div>
            );
          })}
        </div>

        <div className="hidden lg:block">
          <div className="sticky top-[max(6rem,calc(50vh-290px))]">
            <p className="sr-only" data-step-label>Step {STEPS[active].n} of 4: {STEPS[active].title}</p>
            <Frame><StepPanel step={active} /></Frame>
            <div className="mt-4 flex items-center gap-1.5" role="presentation">
              {STEPS.map((s, i) => (
                <span key={s.n} className="h-[3px] flex-1 bg-hairline-strong">
                  <span className={cn("block h-full bg-signal transition-[width] duration-500", i < active ? "w-full" : i === active ? "w-1/2" : "w-0")} />
                </span>
              ))}
            </div>
            <p className="mt-3 text-[13px] text-muted-foreground"><span className="font-mono text-signal">{STEPS[active].n}/4</span> · {STEPS[active].title}</p>
          </div>
        </div>
      </div>
    </div>
  );
}
