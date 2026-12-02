// withRoute: request id, zod-validated body, optional per-IP rate limit, problem+json errors.
import { z } from "zod";
import { sha256 } from "@noble/hashes/sha2.js";
import { timingSafeEqual } from "node:crypto";
import { rateLimit } from "@kavach/db";
import { ApiError, problem } from "./problem";
import { ctx } from "./context";

export const requestId = () => crypto.randomUUID();
/** The caller's address, taken only from headers the platform sets itself. On Vercel the edge overwrites x-vercel-forwarded-for and x-real-ip, so a client cannot spoof them;
 *  a client-supplied x-forwarded-for is only used as a last resort, and then only its RIGHTMOST entry (the one our own proxy appended), never the leftmost one a client controls. */
export function clientIp(h: Headers): string {
  const v = h.get("x-vercel-forwarded-for")?.split(",")[0]?.trim() || h.get("x-real-ip")?.trim();
  if (v) return v;
  const xff = (h.get("x-forwarded-for") ?? "").split(",").map((s) => s.trim()).filter(Boolean);
  return xff.at(-1) || "0.0.0.0";
}
const salt = () => process.env.IP_HASH_SALT || (process.env.CRON_SECRET ? "ip|" + process.env.CRON_SECRET : "dev-salt");
export function ipHash(req: Request): string {
  return Buffer.from(sha256(new TextEncoder().encode(clientIp(req.headers) + salt()))).toString("hex").slice(0, 32);
}
/** Cron routes need `Authorization: Bearer <CRON_SECRET>`. In production the secret must be set (no default), and the comparison is constant-time. */
export function cronAuthorized(req: Request): boolean {
  const secret = process.env.CRON_SECRET ?? (process.env.NODE_ENV === "production" ? "" : "dev-cron");
  if (!secret) return false;
  const a = sha256(new TextEncoder().encode(req.headers.get("authorization") ?? "")), b = sha256(new TextEncoder().encode(`Bearer ${secret}`));
  return timingSafeEqual(a, b);
}
type Limit = { bucket: string; cap: number; refillPerSec: number };
export function route<S extends z.ZodTypeAny>(o: { schema?: S; limit?: Limit; cron?: boolean }, fn: (a: { req: Request; body: z.infer<S>; ip: string; id: string; params?: any }) => Promise<unknown>) {
  return async (req: Request, c?: { params?: Promise<any> }): Promise<Response> => {
    const id = requestId();
    try {
      if (o.cron && !cronAuthorized(req)) throw new ApiError(401, "unauthorized", "Unauthorized");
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
