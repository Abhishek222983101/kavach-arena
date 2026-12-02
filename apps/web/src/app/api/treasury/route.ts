export const maxDuration = 60;
import { route } from "@/server/route";
import { treasuryState } from "@/server/chain";
import { ctx } from "@/server/context";

export const GET = route({}, async () => {
  const c = await ctx();
  const [state, runs] = await Promise.all([treasuryState(), c.d.sql.query("select created_at, trigger, model, clamp, tx_hash, outcome, receipt_seq from runs order by created_at desc limit 10")]);
  return { ...state, publishedKeys: { k1Address: c.agent.evm, k2PublicKey: Buffer.from(c.k2Pubkey).toString("hex") }, lastRuns: runs };
});
