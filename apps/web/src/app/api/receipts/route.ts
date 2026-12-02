import { route } from "@/server/route";
import { ctx } from "@/server/context";

export const GET = route({}, async ({ req }) => {
  const c = await ctx(); const u = new URL(req.url);
  const after = Math.max(-1, Number(u.searchParams.get("after") ?? -1)); const limit = Math.min(100, Math.max(1, Number(u.searchParams.get("limit") ?? 50)));
  return { items: await c.receipts.page(after, limit), receiptPublicKey: Buffer.from(c.receiptKey.publicKey).toString("hex"), algorithm: "ML-DSA-87", hashing: "sha256(prevHash || canonicalJSON(entry))" };
});
