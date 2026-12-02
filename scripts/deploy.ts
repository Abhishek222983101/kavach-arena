// P2.4: owner opens an unscoped EVM window, deploys KavachTreasury, funds it with fUSD. Writes deployments/diana.json (public addresses).
import fs from "node:fs";
import path from "node:path";
import { parseAbi } from "viem";
import { loadAccount, openWindow, wallet, pub, windowRecord, record } from "@kavach/core";

const ART = JSON.parse(fs.readFileSync(path.resolve("contracts/out/KavachTreasury.sol/KavachTreasury.json"), "utf8"));
const FUSD = "0x97143B771D34ddb9130b807b135Ae675A5a963CA" as const;
const FUND_FUSD = BigInt(process.argv[2] ?? "30000000"); // 30 fUSD (6 decimals)

const owner = await loadAccount("owner");
const agent = await loadAccount("agent");
const dep = path.resolve("deployments/diana.json");
const existing = fs.existsSync(dep) ? JSON.parse(fs.readFileSync(dep, "utf8")) : {};
if (existing.treasury) { console.log("already deployed:", existing.treasury); process.exit(0); }

// Unscoped window: contract creation is refused by scoped windows (D-S5 / docs).
const w = await openWindow(owner, { blocks: 600n, maxTxs: 8n, maxValueUqor: 10_000_000n });
console.log("open window", w.deliverCode, w.hash, w.log);
record("p2.json", "owner-window-unscoped", { hash: w.hash, code: w.deliverCode, proves: "owner opened an unscoped EVM window to deploy the treasury" });

const wc = wallet(owner);
const pk = ("0x" + Buffer.from(owner.pqc.publicKey).toString("hex")) as `0x${string}`;
const hash = await wc.deployContract({ abi: ART.abi, bytecode: ART.bytecode.object as `0x${string}`, args: [pk, owner.evm as `0x${string}`, agent.evm as `0x${string}`], gas: 4_000_000n });
const rc = await pub.waitForTransactionReceipt({ hash });
console.log("deploy", rc.status, hash, rc.contractAddress, "gas", rc.gasUsed);
if (rc.status !== "success" || !rc.contractAddress) throw new Error("deploy failed");
const code = await pub.getCode({ address: rc.contractAddress });
record("p2.json", "deploy-treasury", { evmHash: hash, address: rc.contractAddress, codeBytes: ((code?.length ?? 2) - 2) / 2, gasUsed: String(rc.gasUsed), proves: "KavachTreasury deployed (constructor verified the owner's ML-DSA-87 key through pqcKeyStatus)" });

const erc20 = parseAbi(["function transfer(address,uint256) returns (bool)", "function balanceOf(address) view returns (uint256)"]);
const th = await wc.writeContract({ address: FUSD, abi: erc20, functionName: "transfer", args: [rc.contractAddress, FUND_FUSD], gas: 150000n });
const trc = await pub.waitForTransactionReceipt({ hash: th });
const bal = await pub.readContract({ address: FUSD, abi: erc20, functionName: "balanceOf", args: [rc.contractAddress] });
console.log("fund fUSD", trc.status, th, "treasury fUSD:", bal);
record("p2.json", "fund-treasury-fusd", { evmHash: th, status: trc.status, treasuryFusd: String(bal), proves: "treasury funded with fUSD" });

fs.writeFileSync(dep, JSON.stringify({ chainId: "qorechain-diana", treasury: rc.contractAddress, owner: { native: owner.address, evm: owner.evm }, agentAccount: { native: agent.address, evm: agent.evm }, deployTx: hash, deployedAt: new Date().toISOString() }, null, 2) + "\n");
console.log("window after:", JSON.stringify(await windowRecord(owner.address)).slice(0, 260));
