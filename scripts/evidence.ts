// `pnpm evidence`: re-check every transaction in the proof table against the live chain. No keys, no database. Exits 1 on any mismatch.
import fs from "node:fs";
import { classifyOutcome } from "@kavach/guard";

const REST = process.env.REST_URL ?? "https://api-testnet.qore.host", EVM = process.env.EVM_RPC_URL ?? "https://evm-testnet.qore.host";
const proof = JSON.parse(fs.readFileSync(fs.existsSync("evidence/proof.json") ? "evidence/proof.json" : "apps/web/src/data/proof.json", "utf8"));
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));
async function get(url: string, init?: RequestInit) {
  for (let i = 0; i < 5; i++) { const r = await fetch(url, init); if (r.status === 429) { await sleep(900 * (i + 1)); continue; } return r.json().catch(() => ({})); }
  return {};
}
let pass = 0, fail = 0, skipped = 0;
for (const req of proof.requirements) {
  console.log(`\n${req.id} ${req.title}`);
  for (const it of req.items) {
    if (it.check !== "tx") { skipped++; continue; }
    let ok = false, got = "";
    try {
      if (it.hash.startsWith("0x")) {
        const j: any = await get(EVM, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ jsonrpc: "2.0", id: 1, method: "eth_getTransactionReceipt", params: [it.hash] }) });
        const status = j.result?.status === "0x1" ? "success" : j.result?.status === "0x0" ? "reverted" : "not found";
        got = `evm ${status} (block ${j.result ? parseInt(j.result.blockNumber, 16) : "?"})`; ok = status === it.expect.evm;
      } else {
        const j: any = (await get(`${REST}/cosmos/tx/v1beta1/txs/${it.hash}`)).tx_response;
        if (!j) got = "not found";
        else {
          const c = classifyOutcome({ deliverCode: j.code, codespace: j.codespace, log: j.raw_log, events: j.events, data: j.data });
          got = `ok=${c.ok} ${c.layer}${c.code ? "/" + c.code : ""}`;
          const e = it.expect; ok = c.ok === e.ok && (e.layer === undefined || c.layer === e.layer) && (e.code === undefined || c.code === e.code);
        }
      }
    } catch (e: any) { got = "error " + e.message; }
    ok ? pass++ : fail++;
    console.log(`  ${ok ? "PASS" : "FAIL"}  ${it.hash.slice(0, 14)}…  ${got.padEnd(34)} ${it.label.slice(0, 70)}`);
    await sleep(300);
  }
}
console.log(`\n${pass} passed, ${fail} failed, ${skipped} recorded responses not re-checkable on chain (node/API text)`);
process.exit(fail ? 1 : 0);
