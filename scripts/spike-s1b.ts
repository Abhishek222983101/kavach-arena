// P1.4b + P1.5b: K2 native send (expect refusal) and the scoped EVM window for K1.
import fs from "node:fs";
import path from "node:path";
import { encodeFunctionData, parseAbi } from "viem";
import { ed25519 } from "@noble/curves/ed25519.js";
import { executeCosmosMsg, cosmosAuthSignBytes, fetchAuthNonce } from "@qorechain/sdk";
import { classifyEvmWindowRejection } from "@qorechain/evm/window";
import { loadAccount, sendMsgs, openWindow, wallet, pub, windowRecord, fromHex, REST, CHAIN_ID, SECRETS_DIR, record } from "@kavach/core";

const FUSD = "0x97143B771D34ddb9130b807b135Ae675A5a963CA" as const;
const abi = parseAbi(["function balanceOf(address) view returns (uint256)"]);
const A = await loadAccount("agent");
const relayer = await loadAccount("relayer");
const owner = await loadAccount("owner");
const k2 = JSON.parse(fs.readFileSync(path.join(SECRETS_DIR, "k2.json"), "utf8"));
const seed = fromHex(k2.seedHex), pubkey = fromHex(k2.pubkeyHex);

// K2 native send: the key has permission evm only, so the chain must refuse (expected code 10).
{
  const nonce = (await fetchAuthNonce({ rest: REST, address: A.address, pubkey })).nonce;
  const input = { chainId: CHAIN_ID, account: A.address, pubkey, to: owner.address, amount: "100uqor", nonce };
  const signature = ed25519.sign(cosmosAuthSignBytes(input), seed);
  const msg = executeCosmosMsg({ relayer: relayer.address, account: A.address, scheme: "ed25519", pubkey, signature, to: owner.address, amount: "100uqor", nonce });
  const r = await sendMsgs(relayer, [msg], { gas: 900000, feeUqor: 91000 });
  const failedEvent = JSON.stringify(r.events ?? []).includes("abstractaccount_execution_failed");
  console.log("K2 native send: nonce", nonce, "deliver", r.deliverCode, r.codespace ?? "", r.hash, "\n  log:", r.log, "\n  failedEvent:", failedEvent);
  record("p1.json", "s2-k2-native-send-forbidden", { hash: r.hash, deliverCode: r.deliverCode, codespace: r.codespace, log: r.log, failedEvent, proves: "K2 (permission evm only) cannot send native QOR" });
}

// K1 window: open a small window on A scoped to fUSD only, then call fUSD (ok) and another address (refused).
{
  const w = await openWindow(A, { blocks: 600n, maxTxs: 3n, maxValueUqor: 2_000_000n, allowedTargets: [FUSD] });
  console.log("open window", w.deliverCode, w.hash, w.log);
  record("p1.json", "s1b-open-window", { hash: w.hash, deliverCode: w.deliverCode, log: w.log, scope: { blocks: 600, maxTxs: 3, maxValueUqor: 2000000, allowedTargets: [FUSD] }, proves: "agent account A opened a scoped EVM window (target = fUSD only)" });
  console.log("window record:", JSON.stringify(await windowRecord(A.address)).slice(0, 400));
  const k1 = wallet(A);
  try {
    const h = await k1.sendTransaction({ to: FUSD, data: encodeFunctionData({ abi, functionName: "balanceOf", args: [A.evm as `0x${string}`] }), gas: 100000n });
    const rc = await pub.waitForTransactionReceipt({ hash: h });
    console.log("K1 -> fUSD (allowed):", h, rc.status);
    record("p1.json", "s1b-k1-allowed", { evmHash: h, status: rc.status, proves: "K1 can call the window's target" });
  } catch (e: any) { console.log("K1 allowed FAILED:", String(e.message).slice(0, 300)); }
  try {
    const h = await k1.sendTransaction({ to: "0x000000000000000000000000000000000000dEaD", value: 0n, gas: 30000n });
    console.log("K1 -> other (UNEXPECTEDLY ACCEPTED):", h);
    record("p1.json", "s1b-k1-forbidden", { evmHash: h, accepted: true });
  } catch (e: any) {
    const cls = classifyEvmWindowRejection(e);
    console.log("K1 -> other REFUSED:", cls, "|", String(e.shortMessage ?? e.message).slice(0, 300));
    record("p1.json", "s1b-k1-forbidden", { refused: true, classification: cls ?? null, message: String(e.shortMessage ?? e.message).slice(0, 300), proves: "K1 cannot call outside the window's targets" });
  }
}
