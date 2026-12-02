// withRoute: request id, zod-validated body, optional per-IP rate limit, problem+json errors.
import { z } from "zod";
import { sha256 } from "@noble/hashes/sha2.js";
import { rateLimit } from "@kavach/db";
import { ApiError, problem } from "./problem";
import { ctx } from "./context";

export const requestId = () => crypto.randomUUID();
export function ipHash(req: Request): string {
  const ip = (req.headers.get("x-forwarded-for") ?? "").split(",")[0]?.trim() || req.headers.get("x-real-ip") || "0.0.0.0";
  return Buffer.from(sha256(new TextEncoder().encode(ip + (process.env.IP_HASH_SALT ?? "dev-salt")))).toString("hex").slice(0, 32);
}
type Limit = { bucket: string; cap: number; refillPerSec: number };
export function route<S extends z.ZodTypeAny>(o: { schema?: S; limit?: Limit; cron?: boolean }, fn: (a: { req: Request; body: z.infer<S>; ip: string; id: string; params?: any }) => Promise<unknown>) {
  return async (req: Request, c?: { params?: Promise<any> }): Promise<Response> => {
    const id = requestId();
    try {
      if (o.cron && req.headers.get("authorization") !== `Bearer ${process.env.CRON_SECRET ?? "dev-cron"}`) throw new ApiError(401, "unauthorized", "Unauthorized");
      const ip = ipHash(req);
      if (o.limit) {
        const r = await rateLimit((await ctx()).d, `${o.limit.bucket}:${ip}`, { cap: o.limit.cap, refillPerSec: o.limit.refillPerSec });
        if (!r.allowed) throw new ApiError(429, "rate-limited", "Too many attempts", `Try again in about ${r.retryAfterSec}s`, { retry_after: r.retryAfterSec });
      }
      const body = o.schema ? o.schema.parse(await req.json().catch(() => ({}))) : (undefined as z.infer<S>);
      const out = await fn({ req, body, ip, id, params: c?.params ? await c.params : undefined });
      if (out instanceof Response) return out;
      return new Response(JSON.stringify(out, (_k, v) => (typeof v === "bigint" ? v.toString() : v)), { headers: { "content-type": "application/json", "x-request-id": id, "cache-control": "no-store" } });
    } catch (e) { return problem(e, id); }
  };
}
