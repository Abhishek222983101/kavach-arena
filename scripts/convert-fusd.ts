// Convert the owner's fUSD bank coin (what the AMM pays) into its ERC-20 form so the treasury can be funded. Usage: tsx scripts/convert-fusd.ts <amount in base units>
import { loadAccount, sendMsgs, getJson, record, convertCoinMsg, kavachRegistry } from "@kavach/core";
const DENOM = "erc20:0x97143B771D34ddb9130b807b135Ae675A5a963CA";
const owner = await loadAccount("owner");
const bal = (await getJson(`/cosmos/bank/v1beta1/balances/${owner.address}`)).body.balances.find((b: any) => b.denom === DENOM)?.amount ?? "0";
const amount = process.argv[2] ?? bal;
console.log("bank fUSD", bal, "converting", amount);
const m = convertCoinMsg(owner.address, owner.evm, DENOM, amount);
try {
  const r = await sendMsgs(owner, [m], { gas: 600000, feeUqor: 61000, registry: kavachRegistry });
  console.log("convert", r.deliverCode, r.hash, r.log);
  record("p2.json", "convert-fusd", { hash: r.hash, code: r.deliverCode, amount, proves: "owner converted fUSD bank coin to ERC-20 form (the treasury is funded with the ERC-20)" });
} catch (e: any) { console.log("ERR", String(e.message).slice(0, 300)); }
