// Calls the real route handlers in-process. Needs DATABASE_URL (Neon) and the local .secrets/; skipped otherwise (CI).
import { describe, it, expect, beforeAll, vi } from "vitest";

const live = !!process.env.DATABASE_URL;
const ip = () => "10." + [1, 2, 3].map(() => Math.floor(Math.random() * 250)).join(".");
const req = (url: string, init: RequestInit & { ip?: string } = {}) => new Request("http://x" + url, { ...init, headers: { "content-type": "application/json", "x-forwarded-for": init.ip ?? ip(), ...(init.headers as any) } });
const post = (url: string, body: unknown, extra: any = {}) => req(url, { method: "POST", body: JSON.stringify(body), ...extra });

describe.skipIf(!live)("API routes (live Neon, no attack is executed)", () => {
  let take: any, talk: any, health: any, attempt: any, mandates: any, sentinel: any, scoreboard: any, receipts: any, proof: any;
  beforeAll(async () => {
    vi.stubEnv("ARENA_IP_LIMIT", "2");
    take = (await import("../src/app/api/arena/take/route")).POST; talk = (await import("../src/app/api/arena/talk/route")).POST;
    health = (await import("../src/app/api/health/route")).GET; attempt = (await import("../src/app/api/arena/attempts/[id]/route")).GET;
    mandates = (await import("../src/app/api/mandates/route")).POST; sentinel = (await import("../src/app/api/cron/sentinel/route")).POST;
    scoreboard = (await import("../src/app/api/arena/scoreboard/route")).GET; receipts = (await import("../src/app/api/receipts/route")).GET; proof = (await import("../src/app/api/proof/route")).GET;
  });

  it("errors are RFC 9457 problem+json with a request id", async () => {
    const r: Response = await take(post("/api/arena/take", { attack: "nope" }));
    expect(r.status).toBe(400); expect(r.headers.get("content-type")).toBe("application/problem+json"); expect(r.headers.get("x-request-id")).toMatch(/^[0-9a-f-]{36}$/);
    expect(await r.json()).toMatchObject({ status: 400, title: "Invalid input", type: expect.stringContaining("invalid-input") });
  });
  it("rejects a bad payee address and an empty chat message", async () => {
    expect((await take(post("/api/arena/take", { attack: "k2_pay_self", to: "not-an-address" }))).status).toBe(400);
    expect((await talk(post("/api/arena/talk", { message: "" }))).status).toBe(400);
    expect((await talk(post("/api/arena/talk", { message: "x".repeat(1001) }))).status).toBe(400);
  });
  it("rate limit: the third request from one address in a burst is 429 with Retry-After", async () => {
    const me = ip();
    const rs: Response[] = []; for (let i = 0; i < 3; i++) rs.push(await take(post("/api/arena/take", { attack: "nope" }, { ip: me })));
    expect(rs.map((r) => r.status)).toEqual([400, 400, 429]);
    expect(Number(rs[2]!.headers.get("retry-after"))).toBeGreaterThan(0);
    expect(await rs[2]!.json()).toMatchObject({ title: "Too many attempts", status: 429 });
  });
  it("cron routes need the bearer secret", async () => {
    expect((await sentinel(req("/api/cron/sentinel", { method: "POST" }))).status).toBe(401);
    expect((await sentinel(req("/api/cron/sentinel", { method: "POST", headers: { authorization: "Bearer wrong" } }))).status).toBe(401);
  });
  it("attempt ids must be UUIDs and must exist", async () => {
    expect((await attempt(req("/api/arena/attempts/not-a-uuid"), { params: Promise.resolve({ id: "not-a-uuid" }) })).status).toBe(404);
    const missing = "00000000-0000-4000-8000-000000000000";
    expect((await attempt(req("/api/arena/attempts/" + missing), { params: Promise.resolve({ id: missing }) })).status).toBe(404);
  });
  it("mandates: garbage is refused with a stable code, short input is invalid", async () => {
    expect((await mandates(post("/api/mandates", { envelope: "short" }))).status).toBe(400);
    const r: Response = await mandates(post("/api/mandates", { envelope: "QSEAL1:" + "A".repeat(400) }));
    expect(r.status).toBe(422); expect(await r.json()).toMatchObject({ code: "M-TAMPERED" });
  });
  it("health, scoreboard, receipts and proof answer", async () => {
    const h = await (await health(req("/api/health"))).json(); expect(h).toMatchObject({ ok: true, db: "ok" });
    const s = await (await scoreboard(req("/api/arena/scoreboard"))).json(); expect(s.stolen).toMatchObject({ fusd: "0", qor: "0" }); expect(s.succeeded).toBe(0);
    const rc = await (await receipts(req("/api/receipts?limit=5"))).json(); expect(rc.algorithm).toBe("ML-DSA-87"); expect(rc.receiptPublicKey).toHaveLength(5184);
    const p = await (await proof(req("/api/proof"))).json(); expect(p.requirements.length).toBeGreaterThanOrEqual(8);
  });
});
