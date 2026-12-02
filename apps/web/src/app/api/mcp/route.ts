export const maxDuration = 60;
import { route } from "@/server/route";
import { mcp } from "@/server/mcp";

/** MCP over Streamable HTTP (POST JSON-RPC). Read-only tools; per-address limited. */
export const POST = route({ limit: { bucket: "mcp", cap: 60, refillPerSec: 1 } }, async ({ req }) => {
  const body = await req.json().catch(() => undefined);
  if (body === undefined) return Response.json({ jsonrpc: "2.0", id: null, error: { code: -32700, message: "Parse error" } }, { status: 400 });
  const out = await mcp(body);
  return out === null ? new Response(null, { status: 202 }) : Response.json(out);
});
export const GET = () => new Response("Kavach MCP: POST JSON-RPC here (tools: treasury_state, mandate_status, list_attempts, get_receipt, verify_receipt).", { status: 405, headers: { allow: "POST", "content-type": "text/plain" } });
