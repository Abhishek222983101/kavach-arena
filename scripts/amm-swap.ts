// P1.6: owner swaps QOR for fUSD on AMM pool 2 (gives the treasury its fUSD and is the AMM evidence). Usage: tsx scripts/amm-swap.ts <QOR>
import { msg } from "@qorechain/sdk";
import { loadAccount, sendMsgs, getJson, qor, record } from "@kavach/core";

const FUSD_DENOM = "erc20:0x97143B771D34ddb9130b807b135Ae675A5a963CA";
const amountQor = Number(process.argv[2] ?? "10");
const owner = await loadAccount("owner");
const before = (await getJson(`/cosmos/bank/v1beta1/balances/${owner.address}`)).body.balances ?? [];
const quote = await getJson(`/qorechain/amm/v1/pools/2/quote?token_in=uqor&amount_in=${qor(amountQor)}`).catch(() => null);
console.log("quote:", JSON.stringify(quote?.body ?? null).slice(0, 200));
const m = msg.amm.swapExactIn({ sender: owner.address, poolId: "2", tokenIn: { denom: "uqor", amount: String(qor(amountQor)) }, denomOut: FUSD_DENOM, minOut: "1" });
const r = await sendMsgs(owner, [m], { gas: 600000, feeUqor: 61000 });
console.log("swap", r.deliverCode, r.hash, r.log);
const after = (await getJson(`/cosmos/bank/v1beta1/balances/${owner.address}`)).body.balances ?? [];
const f = (bs: any[]) => bs.find((b) => b.denom === FUSD_DENOM)?.amount ?? "0";
console.log("fUSD before", f(before), "after", f(after));
record("p1.json", `s3-owner-swap-${amountQor}qor`, { hash: r.hash, code: r.deliverCode, fusdBefore: f(before), fusdAfter: f(after), proves: "owner swapped QOR for fUSD on AMM pool 2 (AMM feature; funds the treasury with fUSD)" });
