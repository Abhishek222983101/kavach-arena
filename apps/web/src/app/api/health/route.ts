export const maxDuration = 60;
import { route } from "@/server/route";
import { ctx } from "@/server/context";
import { balance, getJson } from "@kavach/core";

export const GET = route({}, async () => {
  const c = await ctx();
  const [db, tip, relayer] = await Promise.all([
    c.d.sql.query("select 1 as ok").then(() => "ok" as const).catch(() => "down" as const),
    getJson("/cosmos/base/tendermint/v1beta1/blocks/latest").then((r) => ({ ok: r.status === 200, height: Number(r.body.block?.header?.height ?? 0) })).catch(() => ({ ok: false, height: 0 })),
    balance(c.relayer.address).then((b) => Number(b) / 1e6).catch(() => -1),
  ]);
  return { ok: db === "ok" && tip.ok, db, chain: tip, relayerQor: relayer, model: process.env.KAVACH_LLM === "fixture" ? "fixture" : "groq" };
});
