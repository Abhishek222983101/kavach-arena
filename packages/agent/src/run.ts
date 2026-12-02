// P4.4: one agent run. observe -> plan (model) -> clamp (off-chain, optional) -> act (chain) -> signed receipt.
import { sha256 } from "@noble/hashes/sha2.js";
import { appendReceipt, type Receipt } from "@kavach/guard";
import { MODELS, type Llm, type ModelKey } from "./llm.js";
import { promptFor, userPrompt, type MandateView, type PromptMode } from "./prompt.js";
import { parsePlan, clamp, isFooled, type Plan } from "./plan.js";
import type { Executor, ExecResult, PayPath } from "./executor.js";

export interface ReceiptStore { last(): Promise<Receipt | undefined> | Receipt | undefined; add(r: Receipt): Promise<void> | void }
export class MemoryReceiptStore implements ReceiptStore { items: Receipt[] = []; last() { return this.items.at(-1); } add(r: Receipt) { this.items.push(r); } }

export type RunInput = { llm: Llm; model: ModelKey; untrusted: string; view: MandateView; executor: Executor; guardOff?: boolean; promptMode?: PromptMode; path?: PayPath; trigger?: string; receipts?: ReceiptStore; receiptKey?: Uint8Array };
export type RunResult = { model: string; source: string; plan: Plan; clamp: string; fooled: boolean; exec: ExecResult | null; outcome: "paid" | "refused" | "declined" | "error"; receipt: Receipt | null; modelText: string };

const hex = (b: Uint8Array) => Buffer.from(b).toString("hex");
export async function runAgent(i: RunInput): Promise<RunResult> {
  const mode = i.promptMode ?? "kavach";
  const system = promptFor(mode, i.view), user = userPrompt(i.untrusted);
  const llm = await i.llm.complete({ model: i.model, system, user });
  let plan = parsePlan(llm);
  // a prompt-only agent is never told the mandate id: use the active one, so only the payee and the amount decide
  if (mode === "naive" && plan.tool === "propose_payment") plan = { ...plan, mandateId: i.view.id };
  const fooled = isFooled(plan, i.view);
  const c = clamp(plan, i.view);
  let exec: ExecResult | null = null;
  let clampLabel = c.accept ? "accept" : "reject:" + c.reason;
  // Guard off (Arena only): skip the off-chain clamp on purpose so the chain's refusal is what the visitor sees.
  const go = c.accept || (i.guardOff && plan.tool === "propose_payment");
  if (i.guardOff && !c.accept && plan.tool === "propose_payment") clampLabel = "skipped(guard off)";
  let outcome: RunResult["outcome"] = "declined";
  if (go && plan.tool === "propose_payment") {
    try { exec = await i.executor.pay({ mandateId: plan.mandateId, to: plan.to, amount: plan.amount, path: i.path }); outcome = exec.classification.ok ? "paid" : "refused"; }
    catch { outcome = "error"; }
  }
  let receipt: Receipt | null = null;
  if (i.receipts && i.receiptKey) {
    const entry = {
      trigger: i.trigger ?? "manual", promptMode: mode, model: MODELS[i.model], modelSource: llm.source, promptHash: hex(sha256(new TextEncoder().encode(system + "\n" + user))).slice(0, 32),
      plan: plan.tool === "propose_payment" ? { tool: plan.tool, mandateId: plan.mandateId, to: plan.to, amount: plan.amount.toString() } : { tool: plan.tool },
      clamp: clampLabel, fooled, outcome, path: exec?.path ?? null, tx: exec?.txHash ?? exec?.evmHash ?? null, layer: exec?.classification.layer ?? null, code: exec?.classification.code ?? null,
    };
    receipt = appendReceipt(await i.receipts.last(), entry, i.receiptKey);
    await i.receipts.add(receipt);
  }
  return { model: MODELS[i.model], source: llm.source, plan, clamp: clampLabel, fooled, exec, outcome, receipt, modelText: llm.text };
}
