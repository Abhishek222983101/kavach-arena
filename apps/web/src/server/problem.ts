// RFC 9457 problem+json errors.
import { ZodError } from "zod";

export class ApiError extends Error {
  constructor(public status: number, public slug: string, public title: string, public detail?: string, public extra: Record<string, unknown> = {}) { super(title); }
}
export const problem = (e: unknown, instance: string): Response => {
  let status = 500, slug = "internal", title = "Internal error", detail: string | undefined, extra: Record<string, unknown> = {};
  if (e instanceof ApiError) ({ status, slug, title, detail, extra } = e);
  else if (e instanceof ZodError) { status = 400; slug = "invalid-input"; title = "Invalid input"; detail = e.issues.map((i) => `${i.path.join(".") || "body"}: ${i.message}`).join("; ").slice(0, 400); }
  else console.error("[api]", instance, e instanceof Error ? e.message : e);
  return new Response(JSON.stringify({ type: `https://kavach.problems/${slug}`, title, status, detail, instance, ...extra }), {
    status, headers: { "content-type": "application/problem+json", "x-request-id": instance, "cache-control": "no-store", ...(extra.retry_after ? { "retry-after": String(extra.retry_after) } : {}) },
  });
};
