// P2.5a + P2.5: agent account A opens its production window (target = treasury) and K2's spending rule is narrowed to Treasury.pay.
import fs from "node:fs";
import { getAddress, toFunctionSelector } from "viem";
import { msg } from "@qorechain/sdk";
import { loadAccount, openWindow, sendMsgs, windowRecord, getJson, record } from "@kavach/core";

const dep = JSON.parse(fs.readFileSync("deployments/diana.json", "utf8"));
const treasury = getAddress(dep.treasury);
const PAY = toFunctionSelector("pay(uint64,address,uint128)");
const A = await loadAccount("agent");

const w = await openWindow(A, { blocks: 17280n, maxTxs: 200n, maxValueUqor: 20_000_000n, allowedTargets: [treasury] });
console.log("A window", w.deliverCode, w.hash, w.log);
const wr = await windowRecord(A.address);
console.log("window:", JSON.stringify(wr).slice(0, 420));
record("p2.json", "agent-window", { hash: w.hash, code: w.deliverCode, window: { blocks: 17280, maxTxs: 200, maxValueUqor: 20000000, allowedTargets: [treasury] }, record: wr, proves: "agent account A runs inside a scoped EVM window: target = treasury, 200 txs, 20 QOR fee budget, about 24 h" });

const rule = { id: "k2", enabled: true, perTxLimit: "1", dailyLimit: "1", allowedDenoms: ["uqor"], allowedEvmCalls: [`${treasury}/${PAY}`] };
const r = await sendMsgs(A, [msg.abstractaccount.updateSpendingRules({ owner: A.address, accountAddress: A.address, rules: [rule] })], { gas: 600000, feeUqor: 61000 });
console.log("K2 rule", r.deliverCode, r.hash, r.log);
record("p2.json", "k2-rule-final", { hash: r.hash, code: r.deliverCode, rule, proves: "K2 may call only Treasury.pay(uint64,address,uint128) with per-tx and daily limit of 1 uqor" });
console.log("account:", JSON.stringify((await getJson(`/qorechain/abstractaccount/v1/accounts/${A.address}`)).body).slice(0, 300));
console.log("rules:", JSON.stringify((await getJson(`/qorechain/abstractaccount/v1/accounts/${A.address}/spending_rules`)).body).slice(0, 500));
