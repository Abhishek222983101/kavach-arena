import { parseAbi, encodeFunctionData } from "viem";
import { loadAccount, pub } from "@kavach/core";
const FUSD = "0x97143B771D34ddb9130b807b135Ae675A5a963CA" as const;
const owner = await loadAccount("owner");
const abi = parseAbi(["function transfer(address,uint256) returns (bool)", "function balanceOf(address) view returns (uint256)", "function decimals() view returns (uint8)", "function symbol() view returns (string)"]);
const t = "0xeeea8b99f77e8c516dad68e352db522486516ae6" as const;
console.log("fUSD.balanceOf(owner):", await pub.readContract({ address: FUSD, abi, functionName: "balanceOf", args: [owner.evm as `0x${string}`] }));
console.log("symbol/decimals:", await pub.readContract({ address: FUSD, abi, functionName: "symbol" }).catch((e) => "err " + e.shortMessage), await pub.readContract({ address: FUSD, abi, functionName: "decimals" }).catch(() => "?"));
for (const gas of [150000n, 400000n]) {
  try { const r = await pub.call({ account: owner.evm as `0x${string}`, to: FUSD, data: encodeFunctionData({ abi, functionName: "transfer", args: [t, 1_000_000n] }), gas }); console.log("simulate transfer gas", gas, "ok", r.data); }
  catch (e: any) { console.log("simulate transfer gas", gas, "FAIL", String(e.shortMessage ?? e.message).slice(0, 220), String(e.details ?? "").slice(0, 200)); }
}
const rc = await pub.getTransactionReceipt({ hash: "0xc623b18e7ad2f31277227eb9ff4b572a077a2ad9cf646c7781e8bfba0f5dac20" });
console.log("failed tx gasUsed", rc.gasUsed, "status", rc.status);
