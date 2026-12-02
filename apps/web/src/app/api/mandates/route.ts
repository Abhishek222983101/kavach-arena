export const maxDuration = 60;
import { z } from "zod";
import { sha256 } from "@noble/hashes/sha2.js";
import { verifyEnvelope } from "@kavach/guard";
import { fromBase64 } from "@qorechain/qoresign";
import { route } from "@/server/route";
import { ctx } from "@/server/context";
import { ApiError } from "@/server/problem";
import { REST } from "@kavach/core";

const Body = z.object({ envelope: z.string().min(20).max(20000) });
/** The owner sends a signed + sealed mandate; the agent verifies it against the owner's on-chain key and answers with a stable code. */
export const POST = route({ schema: Body, limit: { bucket: "mandates", cap: 20, refillPerSec: 20 / 600 } }, async ({ body }) => {
  const c = await ctx();
  const res = await verifyEnvelope(body.envelope, {
    keys: c.sealKeys, treasury: c.treasury, agent: c.agent.evm as `0x${string}`, ownerAccount: c.owner.address, nonces: c.nonces,
    ownerPqPublicKey: async () => { const j: any = await fetch(`${REST}/qorechain/pqc/v1/account/${c.owner.address}`).then((r) => r.json()).catch(() => null); return j?.found ? fromBase64(j.account.public_key) : null; },
  });
  const hash = Buffer.from(sha256(new TextEncoder().encode(body.envelope))).toString("hex");
  await c.d.sql.query("insert into mandate_inbox(envelope_hash, verify_code) values ($1, $2) on conflict (envelope_hash) do nothing", [hash, res.code]);
  if (res.code !== "M-OK") throw new ApiError(422, "mandate-refused", "Mandate refused", res.reason, { code: res.code });
  return { code: res.code, nonce: res.nonce.toString(), budget: res.mandate.budget.toString(), payees: res.mandate.payees, note: "accepted by the agent; the owner still sets it on chain with setMandate" };
});
