// Minimal MCP (Model Context Protocol) server core for Streamable HTTP: JSON-RPC 2.0 with initialize, ping, tools/list, tools/call.
// Read-only by design: the tools you register decide what an agent can do; Kavach registers only reads.
export type Tool = { name: string; description: string; inputSchema: Record<string, unknown>; run(args: Record<string, unknown>): Promise<unknown> };
type Req = { jsonrpc?: string; id?: string | number | null; method?: string; params?: any };
export type Res = { jsonrpc: "2.0"; id: string | number | null; result?: unknown; error?: { code: number; message: string } };
export const PROTOCOL_VERSION = "2025-03-26";

export function createMcp(tools: Tool[], info = { name: "kavach", version: "0.1.0" }) {
  const byName = new Map(tools.map((t) => [t.name, t]));
  const err = (id: Req["id"], code: number, message: string): Res => ({ jsonrpc: "2.0", id: id ?? null, error: { code, message } });
  async function one(m: Req): Promise<Res | null> {
    if (!m || m.jsonrpc !== "2.0" || typeof m.method !== "string") return err(m?.id, -32600, "Invalid Request");
    const isNote = m.id === undefined;
    switch (m.method) {
      case "initialize": return { jsonrpc: "2.0", id: m.id ?? null, result: { protocolVersion: PROTOCOL_VERSION, capabilities: { tools: { listChanged: false } }, serverInfo: info, instructions: "Read-only view of the Kavach treasury on QoreChain testnet. Nothing here can move money." } };
      case "ping": return { jsonrpc: "2.0", id: m.id ?? null, result: {} };
      case "tools/list": return { jsonrpc: "2.0", id: m.id ?? null, result: { tools: tools.map(({ name, description, inputSchema }) => ({ name, description, inputSchema })) } };
      case "tools/call": {
        const t = byName.get(String(m.params?.name));
        if (!t) return err(m.id, -32602, `Unknown tool: ${String(m.params?.name).slice(0, 60)}`);
        try {
          const out = await t.run(m.params?.arguments ?? {});
          return { jsonrpc: "2.0", id: m.id ?? null, result: { content: [{ type: "text", text: JSON.stringify(out, (_k, v) => (typeof v === "bigint" ? v.toString() : v), 2) }], isError: false } };
        } catch (e: any) {
          return { jsonrpc: "2.0", id: m.id ?? null, result: { content: [{ type: "text", text: String(e?.message ?? e).slice(0, 400) }], isError: true } };
        }
      }
      default:
        if (isNote || m.method.startsWith("notifications/")) return null;
        return err(m.id, -32601, `Method not found: ${m.method.slice(0, 60)}`);
    }
  }
  /** Returns the JSON-RPC response (or array), or null when there is nothing to send (notifications only). */
  return async function handle(body: unknown): Promise<Res | Res[] | null> {
    if (Array.isArray(body)) { if (!body.length) return err(null, -32600, "Invalid Request"); const r = (await Promise.all(body.map(one))).filter(Boolean) as Res[]; return r.length ? r : null; }
    return one(body as Req);
  };
}
