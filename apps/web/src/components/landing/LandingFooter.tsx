"use client";
/* eslint-disable react-hooks/set-state-in-effect -- reads viewport width and the resolved font once after mount */

import { useEffect, useState } from "react";
import { useTheme } from "next-themes";
import HalftoneWordmarkFooter from "./halftone-wordmark-footer";
import { Mark } from "@/components/site/Mark";

/** Canvas can't resolve CSS variables, so read the real font family once mounted. */
export function LandingFooter() {
  const { resolvedTheme } = useTheme();
  const dark = resolvedTheme === "dark";
  const [ff, setFf] = useState<string | null>(null);
  const [h, setH] = useState(640);
  useEffect(() => {
    // Height = link block + one wordmark line, so there is no dead band between them.
    const size = () => setH(window.innerWidth < 768 ? 660 : Math.round(262 + 0.22 * window.innerWidth));
    size();
    setFf(getComputedStyle(document.body).fontFamily);
    window.addEventListener("resize", size);
    return () => window.removeEventListener("resize", size);
  }, []);
  if (!ff) return <div style={{ height: h }} aria-hidden />;
  return (
    <div style={{ ["--foreground" as string]: dark ? "#e8eeea" : "#1f2a26" }}>
    <HalftoneWordmarkFooter
      key={dark ? "dark" : "light"}
      status={
        <span className="inline-flex items-center gap-2">
          <Mark className="size-4" />
          <span className="size-1.5 rounded-full bg-[var(--good)]" />
          Testnet qorechain-diana · 26 transactions re-checked by pnpm evidence
        </span>
      }
      wordmark="kavach"
      fontFamily={ff}
      monoFamily={ff}
      height={`${h}px`}
      crop={0}
      palette={dark ? { background: "#161a1f", ink: "#ece9e1", warm: "#5cc9a0" } : { background: "#e8eeea", ink: "#1f2a26", warm: "#1b7a55" }}
      label="Kavach"
      meta="A post-quantum spending firewall for AI agents on QoreChain. Testnet qorechain-diana. Built for Build Before Q-Day."
      columns={[
        { title: "Product", links: [{ label: "Arena", href: "/arena" }, { label: "Treasury", href: "/treasury" }, { label: "Proof", href: "/proof" }] },
        { title: "Build", links: [{ label: "GitHub", href: "https://github.com/Abhishek222983101/kavach-arena" }, { label: "Threat model", href: "https://github.com/Abhishek222983101/kavach-arena/blob/main/THREAT_MODEL.md" }, { label: "Limits", href: "https://github.com/Abhishek222983101/kavach-arena/blob/main/LIMITS.md" }] },
        { title: "QoreChain", links: [{ label: "Build Before Q-Day", href: "https://build.qorechain.io" }, { label: "Docs", href: "https://docs.qorechain.io" }, { label: "Explorer", href: "https://dashboard.qorechain.io/explorer" }] },
      ]}
    />
    </div>
  );
}
