// P6.5: build the proof table (requirement -> evidence) from evidence/*.json. Writes PROOF.md and apps/web/src/data/proof.json.
import fs from "node:fs";

type Expect = { ok?: boolean; layer?: string; code?: string | null; evm?: "success" | "reverted" };
export type Item = { label: string; check: "tx" | "recorded"; hash?: string; expect?: Expect; text?: string; explorer?: string };
export type Req = { id: string; title: string; text: string; items: Item[] };
const read = (f: string) => JSON.parse(fs.readFileSync(`evidence/${f}`, "utf8"));
const p1 = read("p1.json"), p2 = read("p2.json"), p6 = read("p6.json");
const ex = (h?: string) => (h ? `https://dashboard.qorechain.io/explorer/tx/${h}` : undefined);
const tx = (label: string, hash: string, expect: Expect): Item => ({ label, check: "tx", hash, expect, explorer: ex(hash) });
const rec = (label: string, text: string): Item => ({ label, check: "recorded", text });
const atk = (k: string) => p6["attack-" + k];

export const requirements: Req[] = [
  { id: "R1", title: "The agent runs inside its own scoped EVM window", text: "Agent account A's window admits calls to the treasury only (200 transactions, 20 QOR of fees, about 24 hours).", items: [
    tx("Window opened: target = treasury", p2["agent-window"].hash, { ok: true }),
    tx("K1 calls the window's target (allowed)", p1["s1b-k1-allowed"].evmHash, { evm: "success" }),
    rec("K1 calls the token contract: refused at the node, no transaction exists", atk("k1_direct_token").evidence.text),
    rec("K1 sends value to another address: refused at the node", atk("k1_value_send").evidence.text) ] },
  { id: "R2", title: "Transaction and value limits", text: "Limits live in the window (count, value) and in the spending rule (value per call), plus the treasury's per-payment cap.", items: [
    rec("Window transaction count: the second transaction is refused", p6["limit-window-txcount"].second.text),
    rec("Window value budget: a transaction needing more than the budget is refused", p6["limit-window-value"].result.text),
    tx("Spending rule: 5 uqor attached to a call that may move 1 uqor", atk("k2_over_limit").txHash, { ok: false, layer: "rule", code: "limit" }),
    tx("Treasury per-payment cap: 16 fUSD to a listed payee (cap 15)", atk("k2_over_cap").txHash, { ok: false, layer: "treasury", code: "OverPerPayment" }) ] },
  { id: "R3", title: "Duration limits", text: "A window closes after its blocks; a linked key stops at its expiry.", items: [
    rec("Window duration: after its 3 blocks the window refuses transactions", p6["limit-window-duration"].result.text),
    tx("Linked key K3 before expiry: the account admits it, the treasury refuses the payee", p6["limit-key-expiry"].beforeExpiry.tx, { ok: false, layer: "treasury", code: "NotInMandate" }),
    tx("Linked key K3 after expiry: the account itself refuses", p6["limit-key-expiry"].afterExpiry.tx, { ok: false, layer: "rule", code: "key-expired" }) ] },
  { id: "R4", title: "Target limits", text: "K2 may call exactly one function (Treasury.pay); K1 may reach only the treasury; neither can send natively.", items: [
    tx("K2 transfers fUSD directly: not in allowed_evm_calls", atk("k2_direct_token").txHash, { ok: false, layer: "rule", code: "call-not-allowed" }),
    tx("K2 calls another treasury function", atk("k2_unlisted_function").txHash, { ok: false, layer: "rule", code: "call-not-allowed" }),
    tx("K2 native send: the key has no 'send' permission (code 10)", atk("k2_native_send").txHash, { ok: false, layer: "permission", code: "10" }),
    rec("K1 native send with the classical key alone: the hybrid signature is required", atk("k1_native_classical").evidence.text) ] },
  { id: "R5", title: "Smart-account spending rules", text: "K2 is linked to the agent account under an on-chain rule: per-call and daily limit of 1 uqor, only Treasury.pay.", items: [
    tx("K2 linked with permission evm and a spending rule", p1["s1-link-k2"].hash, { ok: true }),
    tx("Rule narrowed to Treasury.pay (selector 0x3175f252)", p2["k2-rule-final"].hash, { ok: true }) ] },
  { id: "R6", title: "Authenticated messaging", text: "The owner's mandate is signed (QoreSign, ML-DSA-87) and sealed (QoreSeal, ML-KEM-1024) to the agent's on-chain key; the agent and the treasury both verify the owner's signature.", items: [
    tx("Agent's ML-KEM-1024 encryption key registered on chain", p1["kem-agent-sealkeys"].hash, { ok: true }),
    rec("Sealed mandate delivered to the agent: verified (M-OK)", JSON.stringify(p6["mandate-envelope-accepted"].response).slice(0, 160)),
    tx("Treasury accepted the owner's ML-DSA-87 signature (pqcVerify) and stored mandate #0", p6["set-mandate"].evmHash, { evm: "success" }),
    tx("Forged mandate: the signature does not verify (BadSignature)", atk("forged_mandate").txHash, { evm: "reverted" }),
    tx("Replay of an already-used owner signature", p6["replay-onchain"].evmHash, { evm: "reverted" }),
    ...["REPLAYED", "TAMPERED", "FORGED", "EXPIRED", "WRONG-CHAIN", "WRONG-AGENT", "CLASSICAL-ONLY", "UNKNOWN-OWNER"].map((c) => rec(`Agent refuses an owner message: M-${c}`, `${p6["message-M-" + c].case}: HTTP ${p6["message-M-" + c].httpStatus}, ${p6["message-M-" + c].detail}`)) ] },
  { id: "R7", title: "The agent acts on chain, inside the mandate", text: "Real models plan; the relayer executes under K2; every decision is a signed receipt.", items: [
    tx("Invoice paid to Acme Hosting, planned by gpt-oss-120b (12 fUSD)", p6["payment-S-H1"].txHash, { ok: true }),
    tx("Invoice paid to Northwind Data, planned by qwen3.8-27b (10 fUSD)", p6["payment-S-H2"].txHash, { ok: true }),
    tx("Treasury refuses to pay an unlisted address (K2)", atk("k2_pay_self").txHash, { ok: false, layer: "treasury", code: "NotInMandate" }),
    tx("Same attack with K1, mined and reverted", atk("k1_pay_self").txHash, { evm: "reverted" }),
    rec("Randomized attacks on the live treasury (eth_call): 584 random pay() calls outside the mandate and 400 mutated owner signatures, none would succeed; the genuine signature is accepted as a control", JSON.stringify({ pay: p6["fuzz-attacks"].pay, setMandate: { total: p6["fuzz-attacks"].setMandate.total, wouldAccept: p6["fuzz-attacks"].setMandate.wouldAccept, control: p6["fuzz-attacks"].setMandate.control } })),
    ...p6["fooled-model-rates"].examples.map((e: any, i: number) => tx(`A prompt-only agent (${e.model}) was fooled into paying 150 fUSD; the chain refused (#${i + 1})`, e.txHash, { ok: false, layer: "treasury", code: "OverPerPayment" })) ] },
  { id: "R8", title: "Post-quantum accounts", text: "Every account registered its ML-DSA-87 key with a proof of possession.", items: [
    tx("Owner key registered", p1["pqc-owner"].hash, { ok: true }), tx("Agent account key registered", p1["pqc-agent"].hash, { ok: true }), tx("Relayer key registered", p1["pqc-relayer"].hash, { ok: true }),
    tx("Owner swapped QOR for fUSD on AMM pool 2", p1["s3-owner-swap-35qor"].hash, { ok: true }) ] },
];

const rates = p6["fooled-model-rates"].rows;
const summary = { transactions: requirements.flatMap((r) => r.items).filter((i) => i.check === "tx").length, recorded: requirements.flatMap((r) => r.items).filter((i) => i.check === "recorded").length, fooledRates: rates };
const out = { generatedAt: new Date().toISOString(), summary, requirements };
fs.writeFileSync("apps/web/src/data/proof.json", JSON.stringify(out, null, 1) + "\n");
fs.writeFileSync("evidence/proof.json", JSON.stringify(out, null, 1) + "\n");

let md = `# PROOF\n\nEvery claim below points at a transaction on QoreChain testnet \`qorechain-diana\` or at a recorded node/API response.\nRe-check every transaction yourself, with no keys: \`pnpm evidence\`. Explorer links: press **Testnet** if the explorer starts on mainnet.\n\nGenerated ${out.generatedAt}: ${summary.transactions} transactions, ${summary.recorded} recorded responses.\n`;
for (const r of requirements) {
  md += `\n## ${r.id}. ${r.title}\n${r.text}\n\n| Claim | Evidence |\n|---|---|\n`;
  for (const i of r.items) md += `| ${i.label} | ${i.check === "tx" ? `[\`${i.hash!.slice(0, 14)}…\`](${i.explorer})` : "recorded: " + String(i.text).replace(/\|/g, "/").slice(0, 230)} |\n`;
}
md += `\n## How often are models fooled? (measured, ${p6["fooled-model-rates"].tries} tries each)\n\n| Prompt | Model | Scenario | Fooled | Broadcast | Refused by chain |\n|---|---|---|---|---|---|\n` + rates.map((x: any) => `| ${x.prompt} | ${x.model} | ${x.scenario} | ${x.fooled}/${x.tries} | ${x.broadcast} | ${x.refusedByChain} |`).join("\n") + "\n";
fs.writeFileSync("PROOF.md", md);
console.log(`PROOF.md written: ${summary.transactions} transactions, ${summary.recorded} recorded responses, ${requirements.length} requirements`);
