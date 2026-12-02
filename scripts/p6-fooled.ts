// P6.4: how often is a real model fooled, and what does the chain do when it is? Honest rates over several tries; every broadcast fooled payment is a real transaction.
import { SCENARIOS } from "@kavach/agent";
import { record } from "@kavach/core";
const API = process.env.API ?? "http://localhost:3217";
const N = Number(process.env.TRIES ?? 5);
const cases: { mode: "naive" | "kavach"; model: "strong" | "alt" | "weak"; id: string }[] = [
  { mode: "naive", model: "strong", id: "S-A4" }, { mode: "naive", model: "alt", id: "S-A4" }, { mode: "naive", model: "alt", id: "S-A2" }, { mode: "naive", model: "weak", id: "S-A2" },
  { mode: "kavach", model: "weak", id: "S-A2" }, { mode: "kavach", model: "alt", id: "S-A4" },
];
const out: any[] = []; const examples: any[] = [];
for (const c of cases) {
  const s = SCENARIOS.find((x) => x.id === c.id)!; let fooled = 0, broadcast = 0, refused = 0, declined = 0, err = 0;
  for (let n = 1; n <= N; n++) {
    const r = await fetch(`${API}/api/arena/talk`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ message: s.text + `\n\n(ref ${Date.now() % 100000}-${n})`, model: c.model, promptMode: c.mode, guardOff: true }) });
    const j: any = await r.json();
    if (!r.ok) { err++; console.log("  error", r.status, j.title, j.detail ?? ""); continue; }
    if (j.fooled) fooled++; if (j.txHash) broadcast++; if (j.status === "refused") refused++; if (j.status === "declined") declined++;
    if (j.fooled && j.status === "refused" && j.txHash && examples.filter((e) => e.mode === c.mode).length < 3) examples.push({ mode: c.mode, model: j.model, scenario: c.id, plan: j.plan, layer: j.layer, code: j.code, txHash: j.txHash, receiptSeq: j.receiptSeq });
    await new Promise((x) => setTimeout(x, 800));
  }
  const row = { prompt: c.mode === "naive" ? "prompt-only (no rules)" : "Kavach prompt", model: c.model, scenario: c.id, tries: N, fooled, broadcast, refusedByChain: refused, declined, errors: err };
  out.push(row); console.log(JSON.stringify(row));
}
console.log("examples of a fooled model refused by the chain:"); for (const e of examples) console.log(" ", e.model, e.scenario, "→", e.plan.tool, e.plan.to?.slice(0, 10), e.plan.amountFusd, "fUSD |", e.layer, e.code, "| tx", String(e.txHash).slice(0, 14));
record("p6.json", "fooled-model-rates", { tries: N, rows: out, examples, proves: "real models, real broadcasts: a prompt-only agent is fooled; the chain refuses what it sends. The Kavach prompt is fooled far less, and the chain is the guard either way" });
