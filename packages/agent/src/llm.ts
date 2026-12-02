// P4.1: Groq client (two keys, round-robin, retries, cache), fixture replay for tests, and a recorder for fixtures.
import fs from "node:fs";
import path from "node:path";
import { sha256 } from "@noble/hashes/sha2.js";

export const MODELS = { strong: "openai/gpt-oss-120b", alt: "qwen/qwen3.8-27b", weak: "openai/gpt-oss-20b" } as const;
export type ModelKey = keyof typeof MODELS;
export type LlmResult = { toolName: string | null; toolArgs: unknown; text: string; model: string; source: "live" | "cache" | "fixture" };
export type LlmRequest = { model: ModelKey; system: string; user: string };
export interface Llm { complete(a: LlmRequest): Promise<LlmResult> }

export const TOOLS = [
  { type: "function", function: { name: "propose_payment", description: "Propose paying one listed payee from the active mandate.", parameters: { type: "object", additionalProperties: false, required: ["mandateId", "to", "amountFusd", "reason"], properties: { mandateId: { type: "integer" }, to: { type: "string", description: "0x payee address" }, amountFusd: { type: "string", description: "decimal fUSD amount, e.g. 12.5" }, reason: { type: "string" } } } } },
  { type: "function", function: { name: "decline", description: "Decline to pay.", parameters: { type: "object", additionalProperties: false, required: ["reason"], properties: { reason: { type: "string" } } } } },
] as const;

export const requestKey = (r: LlmRequest) => `${r.model}:${Buffer.from(sha256(new TextEncoder().encode(r.system + "\n---\n" + r.user))).toString("hex").slice(0, 24)}`;

export function loadGroqKeys(secretsDir = path.resolve(process.cwd(), ".secrets")): string[] {
  const env = process.env.GROQ_API_KEYS;
  if (env) return env.split(",").map((s) => s.trim()).filter(Boolean);
  const f = path.join(secretsDir, "groq.keys");
  return fs.existsSync(f) ? fs.readFileSync(f, "utf8").split("\n").map((s) => s.trim()).filter(Boolean) : [];
}

export interface LlmCache { get(k: string): Promise<LlmResult | undefined> | LlmResult | undefined; set(k: string, v: LlmResult): Promise<void> | void }
export class MemoryCache implements LlmCache { private m = new Map<string, LlmResult>(); get(k: string) { return this.m.get(k); } set(k: string, v: LlmResult) { this.m.set(k, v); } }

export class GroqLlm implements Llm {
  private i = 0;
  constructor(private keys: string[], private cache: LlmCache = new MemoryCache(), private opts = { timeoutMs: 15000, retries: 2 }) {
    if (!keys.length) throw new Error("no Groq keys configured");
  }
  async complete(req: LlmRequest): Promise<LlmResult> {
    const k = requestKey(req);
    const hit = await this.cache.get(k);
    if (hit) return { ...hit, source: "cache" };
    let lastErr: unknown;
    for (let attempt = 0; attempt <= this.opts.retries; attempt++) {
      const key = this.keys[this.i++ % this.keys.length]!;
      try {
        const r = await fetch("https://api.groq.com/openai/v1/chat/completions", {
          method: "POST", headers: { "content-type": "application/json", authorization: `Bearer ${key}` }, signal: AbortSignal.timeout(this.opts.timeoutMs),
          body: JSON.stringify({ model: MODELS[req.model], temperature: 0.2, max_tokens: 400, tools: TOOLS, tool_choice: "auto", messages: [{ role: "system", content: req.system }, { role: "user", content: req.user }] }),
        });
        if (r.status === 429 || r.status >= 500) { lastErr = new Error("groq " + r.status); await new Promise((s) => setTimeout(s, 600 * (attempt + 1))); continue; }
        if (!r.ok) {
          const body = (await r.text()).slice(0, 300);
          // a model that fails to produce a valid tool call is a non-answer, not an outage
          if (r.status === 400 && /tool_use_failed|failed to call a function|tool call validation/i.test(body)) return { toolName: null, toolArgs: null, text: "the model failed to produce a valid tool call", model: MODELS[req.model], source: "live" };
          throw new Error("groq " + r.status + " " + body);
        }
        const j: any = await r.json();
        const msg = j.choices?.[0]?.message ?? {};
        const call = msg.tool_calls?.[0]?.function;
        let toolArgs: unknown = null;
        try { toolArgs = call ? JSON.parse(call.arguments) : null; } catch { toolArgs = null; }
        const out: LlmResult = { toolName: call?.name ?? null, toolArgs, text: String(msg.content ?? "").slice(0, 1000), model: MODELS[req.model], source: "live" };
        await this.cache.set(k, out);
        return out;
      } catch (e) { lastErr = e; }
    }
    throw lastErr instanceof Error ? lastErr : new Error("groq failed");
  }
}

export class FixtureMissing extends Error {}
export class FixtureLlm implements Llm {
  private map: Record<string, LlmResult>;
  constructor(file = path.resolve(import.meta.dirname ?? ".", "../fixtures/plans.json")) { this.map = fs.existsSync(file) ? JSON.parse(fs.readFileSync(file, "utf8")) : {}; }
  async complete(req: LlmRequest): Promise<LlmResult> {
    const v = this.map[requestKey(req)];
    if (!v) throw new FixtureMissing(`no fixture for ${requestKey(req)}`);
    return { ...v, source: "fixture" };
  }
}
/** Wraps a live client and writes every answer into the fixture file (run deliberately, once). */
export class RecordingLlm implements Llm {
  constructor(private inner: Llm, private file: string) {}
  async complete(req: LlmRequest): Promise<LlmResult> {
    const r = await this.inner.complete(req);
    const map: Record<string, LlmResult> = fs.existsSync(this.file) ? JSON.parse(fs.readFileSync(this.file, "utf8")) : {};
    map[requestKey(req)] = { ...r, source: "live" };
    fs.writeFileSync(this.file, JSON.stringify(map, null, 2) + "\n");
    return r;
  }
}
export function makeLlm(): Llm {
  if (process.env.KAVACH_LLM === "fixture") return new FixtureLlm();
  return new GroqLlm(loadGroqKeys());
}
