// P6.2: run every Arena attack through the real API; each result becomes evidence. Prints one line per attack.
import { record } from "@kavach/core";
const API = process.env.API ?? "http://localhost:3217";
const ids = (process.argv[2] ? process.argv[2].split(",") : ["k2_native_send", "k2_direct_token", "k2_unlisted_function", "k2_pay_self", "k2_over_cap", "k1_direct_token", "k1_value_send", "k1_native_classical", "k1_pay_self", "forged_mandate"]);
for (const attack of ids) {
  const t0 = Date.now();
  const r = await fetch(`${API}/api/arena/take`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ attack }) });
  const j: any = await r.json();
  console.log(attack.padEnd(22), r.status, String(j.status).padEnd(9), String(j.layer).padEnd(10), String(j.code).padEnd(18), (j.txHash ?? "—").slice(0, 14).padEnd(14), (Date.now() - t0) + "ms |", String(j.reason ?? j.detail ?? "").replace(/\s+/g, " ").slice(0, 110));
  record("p6.json", `attack-${attack}`, { httpStatus: r.status, ...j, proves: j.title ?? attack });
}
