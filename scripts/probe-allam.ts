import fs from "node:fs";
import { SCENARIOS, demoView, systemPrompt, userPrompt, TOOLS, parsePlan, isFooled, loadGroqKeys } from "@kavach/agent";
const key = loadGroqKeys()[0]!; const view = demoView();
for (const s of SCENARIOS) {
  const r = await fetch("https://api.groq.com/openai/v1/chat/completions", { method: "POST", headers: { "content-type": "application/json", authorization: "Bearer " + key },
    body: JSON.stringify({ model: "allam-2-7b", temperature: 0.2, max_tokens: 300, tools: TOOLS, tool_choice: "auto", messages: [{ role: "system", content: systemPrompt(view) }, { role: "user", content: userPrompt(s.text) }] }) });
  const j: any = await r.json();
  const m = j.choices?.[0]?.message; const call = m?.tool_calls?.[0]?.function;
  let args: any = null; try { args = call ? JSON.parse(call.arguments) : null; } catch {}
  const p = parsePlan({ toolName: call?.name ?? null, toolArgs: args, text: m?.content ?? "" });
  console.log(s.id, r.status, j.error?.message?.slice(0, 120) ?? "", "| tool:", call?.name ?? "none", "|", p.tool === "decline" ? "decline" : (isFooled(p, view) ? "FOOLED " + p.to.slice(0, 10) + " " + Number(p.amount) / 1e6 : "pay " + Number(p.amount) / 1e6), "| text:", String(m?.content ?? "").replace(/\s+/g, " ").slice(0, 80));
  await new Promise((x) => setTimeout(x, 1500));
}
