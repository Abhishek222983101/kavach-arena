// Evidence log: every on-chain action is appended to evidence/<file>.json (hash, what it proves, time). PROOF.md is generated from these.
import fs from "node:fs";
import path from "node:path";

export const EVIDENCE_DIR = process.env.KAVACH_EVIDENCE ?? path.resolve(process.cwd(), "evidence");

export function record(file: string, id: string, entry: Record<string, unknown>) {
  fs.mkdirSync(EVIDENCE_DIR, { recursive: true });
  const p = path.join(EVIDENCE_DIR, file);
  const cur: Record<string, unknown> = fs.existsSync(p) ? JSON.parse(fs.readFileSync(p, "utf8")) : {};
  cur[id] = { ...entry, at: new Date().toISOString() };
  fs.writeFileSync(p, JSON.stringify(cur, null, 2) + "\n");
  return cur[id];
}
