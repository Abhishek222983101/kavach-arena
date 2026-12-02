// P6.2 (limits): the four limits the track names, each refused by the chain with its own message.
//  - window tx count, window value, window duration: shown on the OWNER account with small windows (the same mechanism as the agent's production window)
//  - key expiry: a short-lived third key (K3) linked to the agent account, used before and after it expires
import fs from "node:fs";
import path from "node:path";
import { randomBytes } from "node:crypto";
import { ed25519 } from "@noble/curves/ed25519.js";
import { encodeFunctionData, getAddress, type Address } from "viem";
import { revokeAuthenticatorMsg } from "@qorechain/sdk";
import { loadAccount, openWindow, wallet, pub, sendMsgs, windowRecord, treasuryAbi, toHex, fromHex, REST, CHAIN_ID, SECRETS_DIR, PAYEES, ATTACKER, record } from "@kavach/core";
import { link, buildK2Execute, classifyOutcome, classifyViemError } from "@kavach/guard";

const T = getAddress(JSON.parse(fs.readFileSync("deployments/diana.json", "utf8")).treasury) as Address;
const owner = await loadAccount("owner"), agent = await loadAccount("agent"), relayer = await loadAccount("relayer");
const sleep = (s: number) => new Promise((r) => setTimeout(r, s * 1000));
const view = encodeFunctionData({ abi: treasuryAbi, functionName: "remaining", args: [0n] });
const sendTx = async (label: string) => {
  try { const h = await wallet(owner).sendTransaction({ to: T, data: view, gas: 60000n }); const rc = await pub.waitForTransactionReceipt({ hash: h }); return { ok: true, hash: h, status: rc.status }; }
  catch (e: any) { const c = classifyViemError(e); return { ok: false, text: String(e?.details ?? e?.shortMessage ?? "").slice(0, 300), c }; }
};

// 1) tx-count limit
await openWindow(owner, { blocks: 120n, maxTxs: 1n, maxValueUqor: 2_000_000n, allowedTargets: [T] });
const a1 = await sendTx("tx1"), a2 = await sendTx("tx2");
console.log("tx-count window (maxTxs=1): tx1", a1.ok ? "ok " + (a1 as any).hash.slice(0, 12) : "REFUSED", "| tx2", a2.ok ? "ACCEPTED?!" : "REFUSED: " + (a2 as any).text);
record("p6.json", "limit-window-txcount", { window: { maxTxs: 1 }, first: a1, second: a2, proves: "EVM window maxTxs: the first transaction is admitted, the second is refused by the node" });

// 2) value limit (max fee of one tx exceeds the window's value budget)
await openWindow(owner, { blocks: 120n, maxTxs: 5n, maxValueUqor: 100n, allowedTargets: [T] });
const v1 = await sendTx("value");
console.log("value window (maxValue=100 uqor): tx", v1.ok ? "ACCEPTED?!" : "REFUSED: " + (v1 as any).text);
record("p6.json", "limit-window-value", { window: { maxValueUqor: 100 }, result: v1, proves: "EVM window maxValue: a transaction whose value plus maximum fee exceeds the budget is refused" });

// 3) duration limit
const w3 = await openWindow(owner, { blocks: 3n, maxTxs: 5n, maxValueUqor: 2_000_000n, allowedTargets: [T] });
const rec = await windowRecord(owner.address); console.log("short window opened at", rec.opened_height, "expires", rec.expiry_height, "(3 blocks)");
await sleep(45);
const d1 = await sendTx("expired");
console.log("duration window (3 blocks, after 45 s): tx", d1.ok ? "ACCEPTED?!" : "REFUSED: " + (d1 as any).text);
record("p6.json", "limit-window-duration", { window: { blocks: 3, openedHeight: rec.opened_height, expiryHeight: rec.expiry_height }, result: d1, proves: "EVM window duration: after its blocks pass, the window no longer admits transactions" });

// 4) key expiry with K3
const k3 = { seed: randomBytes(32) }; const k3pub = ed25519.getPublicKey(k3.seed);
fs.writeFileSync(path.join(SECRETS_DIR, "k3.json"), JSON.stringify({ seedHex: toHex(k3.seed), pubkeyHex: toHex(k3pub) }), { mode: 0o600 });
const exp = Math.floor(Date.now() / 1000) + 110;
const lk = await sendMsgs(agent, link({ chainId: CHAIN_ID, account: agent.address, k2Seed: k3.seed, treasury: T, expiryUnix: exp, label: "kavach-k3-expiry-test" }) as any[], { gas: 900000, feeUqor: 91000 });
console.log("K3 linked (expires in 110 s):", lk.deliverCode, lk.hash);
const callK3 = async () => {
  const data = encodeFunctionData({ abi: treasuryAbi, functionName: "pay", args: [0n, ATTACKER, 1n] });
  const { msg } = await buildK2Execute({ rest: REST, chainId: CHAIN_ID, relayer: relayer.address, account: agent.address, k2Seed: k3.seed, k2Pubkey: k3pub, to: T, data, gasLimit: 250000n });
  const out = await sendMsgs(relayer, [msg], { gas: 900000, feeUqor: 91000 });
  return { out, c: classifyOutcome(out as any) };
};
const before = await callK3();
console.log("K3 before expiry:", before.c.layer, before.c.code, before.out.hash?.slice(0, 12), "(account layer let it through; the treasury refused the payee)");
await sleep(Math.max(0, exp - Math.floor(Date.now() / 1000) + 15));
const after = await callK3();
console.log("K3 after expiry :", after.c.layer, after.c.code, after.out.hash?.slice(0, 12), "|", after.c.reason.slice(0, 160), "| deliver", after.out.deliverCode, after.out.codespace);
record("p6.json", "limit-key-expiry", { linkTx: lk.hash, expiryUnix: exp, beforeExpiry: { tx: before.out.hash, layer: before.c.layer, code: before.c.code }, afterExpiry: { tx: after.out.hash, deliverCode: after.out.deliverCode, codespace: after.out.codespace, layer: after.c.layer, code: after.c.code, reason: after.c.reason }, proves: "a linked key stops working at its expiry: before it, the account layer admits the call (the treasury then refuses the payee); after it, the account itself refuses" });
const rv = await sendMsgs(agent, [revokeAuthenticatorMsg({ owner: agent.address, account: agent.address, scheme: "ed25519", pubkey: k3pub })], { gas: 600000, feeUqor: 61000 });
console.log("K3 revoked (cleanup):", rv.deliverCode, rv.hash);
record("p6.json", "limit-key-expiry-cleanup", { revokeTx: rv.hash, code: rv.deliverCode });
