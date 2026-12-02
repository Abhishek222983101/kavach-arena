import { loadAccount, wallet, windowRecord } from "@kavach/core";
import { classifyEvmWindowRejection } from "@qorechain/evm/window";
const A = await loadAccount("agent");
console.log("window before:", JSON.stringify(await windowRecord(A.address)).slice(0, 330));
const k1 = wallet(A);
const tryTx = async (label: string, tx: any) => {
  try { const h = await k1.sendTransaction(tx); console.log(label, "ACCEPTED", h); }
  catch (e: any) {
    const chain: string[] = []; let c = e; for (let i = 0; i < 5 && c; i++) { chain.push(String(c.details ?? c.shortMessage ?? c.message ?? "").slice(0, 260)); c = c.cause; }
    console.log(label, "REFUSED class=", classifyEvmWindowRejection(e), "\n  ", chain.filter(Boolean).join("\n   > "));
  }
};
await tryTx("K1 -> dEaD value 0", { to: "0x000000000000000000000000000000000000dEaD", value: 0n, gas: 30000n });
await tryTx("K1 -> dEaD with gas 21000 and 1 wei", { to: "0x000000000000000000000000000000000000dEaD", value: 1n, gas: 21000n });
console.log("window after:", JSON.stringify(await windowRecord(A.address)).slice(0, 330));
