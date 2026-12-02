export const maxDuration = 60;
import { z } from "zod";
import { route } from "@/server/route";
import { ApiError } from "@/server/problem";
import { classifyOutcome } from "@kavach/guard";
import proof from "@/data/proof.json";

const REST = process.env.REST_URL ?? "https://api-testnet.qore.host", EVM = process.env.EVM_RPC_URL ?? "https://evm-testnet.qore.host";
const known = new Map<string, any>();
for (const r of (proof as any).requirements) for (const i of r.items) if (i.check === "tx") known.set(String(i.hash).toLowerCase(), i);

/** Re-check one proof transaction against the live chain. Only hashes in the proof table are accepted (no open proxy). The browser can't call the testnet REST directly (no CORS). */
export const POST = route({ schema: z.object({ hash: z.string().min(10).max(80) }), limit: { bucket: "proofcheck", cap: 40, refillPerSec: 40 / 300 } }, async ({ body }) => {
  const item = known.get(body.hash.toLowerCase());
  if (!item) throw new ApiError(404, "not-found", "Not a transaction in the proof table");
  const hash: string = item.hash, e = item.expect;
  if (hash.startsWith("0x")) {
    const j: any = await (await fetch(EVM, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ jsonrpc: "2.0", id: 1, method: "eth_getTransactionReceipt", params: [hash] }) })).json();
    const status = j.result?.status === "0x1" ? "success" : j.result?.status === "0x0" ? "reverted" : "not found";
    return { hash, ok: status === e.evm, got: `EVM ${status}${j.result ? ` in block ${parseInt(j.result.blockNumber, 16)}` : ""}`, expected: `EVM ${e.evm}` };
  }
  const r = await fetch(`${REST}/cosmos/tx/v1beta1/txs/${hash}`); const j: any = (await r.json().catch(() => ({}))).tx_response;
  if (!j) return { hash, ok: false, got: "not found", expected: "found" };
  const c = classifyOutcome({ deliverCode: j.code, codespace: j.codespace, log: j.raw_log, events: j.events, data: j.data });
  const ok = c.ok === e.ok && (e.layer === undefined || c.layer === e.layer) && (e.code === undefined || c.code === e.code);
  return { hash, ok, got: `${c.ok ? "accepted" : "refused"} · ${c.layer}${c.code ? " / " + c.code : ""} · block ${j.height}`, expected: `${e.ok ? "accepted" : "refused"}${e.layer ? " · " + e.layer : ""}${e.code ? " / " + e.code : ""}` };
});
