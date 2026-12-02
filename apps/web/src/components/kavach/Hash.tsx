"use client";
import { useState } from "react";
import { Check, Copy, ExternalLink } from "lucide-react";
import { EXPLORER, short } from "@/lib/explorer";
import { cn } from "@/lib/utils";

/** A transaction hash in mono, with a copy button and an explorer link. */
export function Hash({ hash, className, full = false }: { hash?: string | null; className?: string; full?: boolean }) {
  const [ok, setOk] = useState(false);
  if (!hash) return <span className={cn("font-mono text-[13px] text-muted-foreground", className)}>no transaction (refused before one existed)</span>;
  return (
    <span className={cn("inline-flex min-h-6 max-w-full items-center gap-1.5 font-mono text-[13px]", className)}>
      <span className="truncate" title={hash}>{full ? hash : short(hash)}</span>
      <button
        type="button"
        aria-label="Copy transaction hash"
        onClick={() => { navigator.clipboard?.writeText(hash); setOk(true); setTimeout(() => setOk(false), 1400); }}
        className="inline-flex size-6 shrink-0 items-center justify-center rounded-[4px] text-muted-foreground transition-colors hover:bg-surface-2 hover:text-foreground"
      >
        {ok ? <Check className="size-3.5 text-[var(--good)]" /> : <Copy className="size-3.5" />}
      </button>
      <a href={EXPLORER + hash} target="_blank" rel="noreferrer" aria-label="Open in the explorer" className="inline-flex size-6 shrink-0 items-center justify-center rounded-[4px] text-muted-foreground transition-colors hover:bg-surface-2 hover:text-foreground">
        <ExternalLink className="size-3.5" />
      </a>
    </span>
  );
}
