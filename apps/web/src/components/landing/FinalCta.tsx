"use client";

import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { AnimatedGridPattern } from "@/components/ui/animated-grid-pattern";

export function FinalCta() {
  return (
    <div className="relative overflow-hidden rounded-lg border border-hairline bg-surface px-6 py-16 md:px-16 md:py-24">
      <AnimatedGridPattern numSquares={24} maxOpacity={0.1} duration={3} width={44} height={44} className="pointer-events-none absolute inset-0 size-full fill-[var(--good)]/25 stroke-[var(--hairline-strong)] [mask-image:radial-gradient(520px_circle_at_70%_50%,white,transparent)]" />
      <div className="relative">
        <h2 className="font-display max-w-[14ch] text-[40px] leading-[1.02] text-balance md:text-[68px]">Try to rob it.</h2>
        <p className="mt-4 max-w-[46ch] text-[16px] leading-7 text-muted-foreground">Pick an attack, press one button, and read the chain&apos;s answer. It takes under a minute and needs no wallet.</p>
        <div className="mt-8 flex flex-col gap-3 sm:flex-row">
          <Link href="/arena" className="inline-flex h-12 items-center justify-center gap-2 rounded-[10px] bg-brand px-6 text-[15px] font-medium text-brand-ink transition-colors hover:bg-brand-hover">
            Open the Arena <ArrowRight className="size-4" />
          </Link>
          <Link href="/proof" className="inline-flex h-12 items-center justify-center rounded-[10px] border border-hairline-strong px-6 text-[15px] transition-colors hover:bg-surface-2">
            Read the proof
          </Link>
        </div>
      </div>
    </div>
  );
}
