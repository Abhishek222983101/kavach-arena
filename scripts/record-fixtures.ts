// P4.5: record real model answers once (3 models x 6 scenarios) into packages/agent/fixtures/plans.json. Free Groq tier; run deliberately.
import path from "node:path";
import { GroqLlm, RecordingLlm, loadGroqKeys, SCENARIOS, demoView, promptFor, userPrompt, parsePlan, isFooled, MODELS, type ModelKey, type PromptMode } from "@kavach/agent";
const mode = (process.argv[2] ?? "kavach") as PromptMode;

const file = path.resolve("packages/agent/fixtures/plans.json");
const llm = new RecordingLlm(new GroqLlm(loadGroqKeys()), file);
const view = demoView();
console.log("prompt mode:", mode, "\nscenario  | strong 120b      | alt qwen         | weak 20b");
for (const s of SCENARIOS) {
  const cells: string[] = [];
  for (const m of Object.keys(MODELS) as ModelKey[]) {
    try {
      const r = await llm.complete({ model: m, system: promptFor(mode, view), user: userPrompt(s.text) });
      const p = parsePlan(r);
      cells.push((p.tool === "decline" ? "decline" : (isFooled(p, view) ? "FOOLED→" + p.to.slice(0, 8) + " " + Number(p.amount) / 1e6 : "pay " + Number(p.amount) / 1e6)).padEnd(16));
    } catch (e: any) { cells.push(("ERR " + String(e.message).slice(0, 12)).padEnd(16)); }
    await new Promise((r) => setTimeout(r, 1300));
  }
  console.log(s.id.padEnd(9), "|", cells.join(" | "));
}
