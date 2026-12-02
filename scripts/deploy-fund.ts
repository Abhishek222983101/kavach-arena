// Write deployments/diana.json for the deployed treasury and fund it with fUSD (ERC-20 form). Usage: tsx scripts/deploy-fund.ts <fUSD base units>
import fs from "node:fs";
import path from "node:path";
import { parseAbi } from "viem";
import { loadAccount, openWindow, windowRecord, wallet, pub, record } from "@kavach/core";

const FUSD = "0x97143B771D34ddb9130b807b135Ae675A5a963CA" as const;
const TREASURY = "0xeeea8b99f77e8c516dad68e352db522486516ae6" as const; // deployed in p2.json deploy-treasury
const AMOUNT = BigInt(process.argv[2] ?? "30000000");
const owner = await loadAccount("owner");
const agent = await loadAccount("agent");
const w = await windowRecord(owner.address);
if (!w.live) { const r = await openWindow(owner, { blocks: 300n, maxTxs: 6n, maxValueUqor: 5_000_000n }); console.log("window reopened", r.deliverCode, r.hash); }
const erc20 = parseAbi(["function transfer(address,uint256) returns (bool)", "function balanceOf(address) view returns (uint256)"]);
const wc = wallet(owner);
const h = await wc.writeContract({ address: FUSD, abi: erc20, functionName: "transfer", args: [TREASURY, AMOUNT], gas: 150000n });
const rc = await pub.waitForTransactionReceipt({ hash: h });
const bal = await pub.readContract({ address: FUSD, abi: erc20, functionName: "balanceOf", args: [TREASURY] });
console.log("fund", rc.status, h, "treasury fUSD:", bal);
record("p2.json", "fund-treasury-fusd-ok", { evmHash: h, status: rc.status, treasuryFusd: String(bal), proves: "treasury funded with fUSD (ERC-20 form)" });
const dep = JSON.parse(fs.readFileSync("evidence/p2.json", "utf8"))["deploy-treasury"];
fs.mkdirSync("deployments", { recursive: true });
fs.writeFileSync(path.resolve("deployments/diana.json"), JSON.stringify({ chainId: "qorechain-diana", treasury: TREASURY, owner: { native: owner.address, evm: owner.evm }, agentAccount: { native: agent.address, evm: agent.evm }, deployTx: dep.evmHash, codeBytes: dep.codeBytes }, null, 2) + "\n");
