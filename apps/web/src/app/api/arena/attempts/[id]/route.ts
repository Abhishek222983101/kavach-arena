import { route } from "@/server/route";
import { ctx } from "@/server/context";
import { ApiError } from "@/server/problem";

export const GET = route({}, async ({ params }) => {
  const id = String(params?.id ?? "");
  if (!/^[0-9a-f-]{36}$/i.test(id)) throw new ApiError(404, "not-found", "No such attempt");
  const [r] = await (await ctx()).d.sql.query("select id, created_at, kind, attack, model, prompt_mode, guard_off, input_excerpt, plan, status, refusal_layer, refusal_code, tx_hash, evidence_text, latency_ms from attempts where id = $1", [id]);
  if (!r) throw new ApiError(404, "not-found", "No such attempt");
  return { ...r, explorer: r.tx_hash ? `https://dashboard.qorechain.io/explorer/tx/${r.tx_hash}` : null };
});
