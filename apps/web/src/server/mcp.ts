// The read-only MCP tools. Nothing here can sign, send or change a mandate.
import { createMcp, type Tool } from "@kavach/mcp";
import { verifyChain } from "@kavach/guard";
import { ctx } from "./context";
import { treasuryState, mandateView } from "./chain";
import { scoreboard } from "./arena";

const num = (v: unknown, d: number, lo: number, hi: number) => { const n = Number(v ?? d); return Number.isFinite(n) ? Math.min(hi, Math.max(lo, Math.trunc(n))) : d; };
const unhex = (h: string) => Uint8Array.from(Buffer.from(h, "hex"));
const none = { type: "object", properties: {}, additionalProperties: false };

const tools: Tool[] = [
  { name: "treasury_state", description: "Live treasury state from QoreChain testnet: balances, the active mandate, the agent's EVM window and its spending rule.", inputSchema: none, run: async () => treasuryState() },
  { name: "mandate_status", description: "The active owner mandate as the agent sees it: payees, per-payment cap, remaining budget, expiry.", inputSchema: none, run: async () => mandateView() },
  { name: "list_attempts", description: "Arena counters and the most recent attempts (attack, result, layer, transaction hash).", inputSchema: { type: "object", properties: { limit: { type: "integer", minimum: 1, maximum: 50 } }, additionalProperties: false },
    run: async (a) => { const s: any = await scoreboard(); return { attempts: s.attempts, refused: s.refused, succeeded: s.succeeded, fooled: s.fooled, stolen: s.stolen, recent: s.recent.slice(0, num(a.limit, 10, 1, 50)) }; } },
  { name: "get_receipt", description: "One signed agent decision receipt by sequence number (hash-chained, ML-DSA-87).", inputSchema: { type: "object", properties: { seq: { type: "integer", minimum: 0 } }, required: ["seq"], additionalProperties: false },
    run: async (a) => { const c = await ctx(); const s = num(a.seq, -1, -1, 1e9); if (s < 0) throw new Error("seq must be a non-negative integer"); const r = (await c.receipts.page(s - 1, 1))[0]; if (!r || r.seq !== s) throw new Error("no such receipt"); return r; } },
  { name: "verify_receipt", description: "Verify the whole receipt chain up to a sequence number: hash links and every ML-DSA-87 signature, against the published receipt key.", inputSchema: { type: "object", properties: { upTo: { type: "integer", minimum: 0 } }, additionalProperties: false },
    run: async (a) => { const c = await ctx(); const upTo = num(a.upTo, 1e9, 0, 1e9); const all = []; let after = -1; for (let i = 0; i < 20; i++) { const p = await c.receipts.page(after, 100); all.push(...p.filter((r) => r.seq <= upTo)); if (p.length < 100 || p.at(-1)!.seq >= upTo) break; after = p.at(-1)!.seq; } return { checked: all.length, result: verifyChain(all, c.receiptKey.publicKey), receiptPublicKeyHex: Buffer.from(c.receiptKey.publicKey).toString("hex").slice(0, 64) + "…" }; } },
];
export const mcp = createMcp(tools);
