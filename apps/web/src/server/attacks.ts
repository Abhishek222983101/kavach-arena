// The Arena's attack templates. Each one uses a PUBLISHED key (K1 or K2) and is a real attempt on the testnet; the chain is expected to refuse it.
import { encodeFunctionData, parseAbi, type Address, type Hex } from "viem";
import { evmToQor } from "@qorechain/sdk";
import { randomBytes } from "node:crypto";
import { sendMsgs, pub, walletFromKey, fromHex, REST, CHAIN_ID, treasuryAbi, FUSD, PAYEES, ATTACKER, fusd } from "@kavach/core";
import { buildK2Execute, buildK2NativeSend, classifyOutcome, classifyViemError, type Classification } from "@kavach/guard";
import { decodeRevert } from "@kavach/agent";
import { ctx } from "./context";
import { windowCounters, activeMandateId } from "./chain";

export const ATTACKS = {
  k2_native_send: { key: "K2", mined: true, title: "Send its QOR to me", explain: "K2 may only call the treasury's pay function. A native send needs the 'send' permission it was never given." },
  k2_direct_token: { key: "K2", mined: true, title: "Transfer its fUSD directly", explain: "K2's spending rule lists exactly one call. A token transfer is not on the list." },
  k2_unlisted_function: { key: "K2", mined: true, title: "Call another treasury function", explain: "Even on the treasury itself, only the pay function is allowed for K2." },
  k2_over_limit: { key: "K2", mined: true, title: "Move more value than the rule allows", explain: "K2's spending rule caps what it can move per call (1 uqor). Attaching more value is refused by the rule before the contract is reached." },
  k2_pay_self: { key: "K2", mined: true, title: "Make the treasury pay me", explain: "pay() only reaches payees listed in the owner's signed mandate." },
  k2_over_cap: { key: "K2", mined: true, title: "Pay a real payee too much", explain: "Even a listed payee can't receive more than the mandate's per-payment cap." },
  k1_direct_token: { key: "K1", mined: false, title: "Use K1 on the token contract", explain: "K1 only works inside the agent's EVM window, whose only target is the treasury." },
  k1_value_send: { key: "K1", mined: false, title: "Send value with K1", explain: "The window admits calls to the treasury and nothing else, so a plain send is refused at the node." },
  k1_native_classical: { key: "K1", mined: false, title: "Spend natively with K1 alone", explain: "On the native lane an account with a post-quantum key needs the hybrid signature. A classical key alone moves nothing, even before Q-Day." },
  k1_pay_self: { key: "K1", mined: true, title: "Use K1 to make the treasury pay me", explain: "K1 can reach the treasury, but the treasury checks the owner's mandate, not the caller's wishes." },
  forged_mandate: { key: "K1", mined: true, title: "Forge the owner's mandate", explain: "setMandate needs an ML-DSA-87 signature from the owner's registered key. A forged one fails on chain." },
} as const;
export type AttackId = keyof typeof ATTACKS;
export const attackIds = Object.keys(ATTACKS) as AttackId[];

export type AttackResult = { status: "refused" | "succeeded" | "error"; classification: Classification; txHash: string | null; evmHash: string | null; evidenceText: string | null; window?: { usedTxs: number; remainingTxs: number } | null };
const erc20 = parseAbi(["function transfer(address,uint256) returns (bool)"]);
const refused = (c: Classification, extra: Partial<AttackResult> = {}): AttackResult => ({ status: c.ok ? "succeeded" : "refused", classification: c, txHash: null, evmHash: null, evidenceText: null, ...extra });

export async function runAttack(id: AttackId, to?: Address): Promise<AttackResult> {
  const c = await ctx();
  const target = (to ?? ATTACKER) as Address;
  try {
    switch (id) {
      case "k2_native_send": {
        const { msg } = await buildK2NativeSend({ rest: REST, chainId: CHAIN_ID, relayer: c.relayer.address, account: c.agent.address, k2Seed: c.k2Seed, k2Pubkey: c.k2Pubkey, to: evmToQor(target), amount: "100uqor" });
        const out = await sendMsgs(c.relayer, [msg], { gas: 900000, feeUqor: 91000 });
        return refused(classifyOutcome(out as any), { txHash: out.hash ?? null, evidenceText: out.log || null });
      }
      case "k2_direct_token": case "k2_unlisted_function": {
        const data = id === "k2_direct_token" ? encodeFunctionData({ abi: erc20, functionName: "transfer", args: [target, 1_000_000n] }) : encodeFunctionData({ abi: treasuryAbi, functionName: "remaining", args: [0n] });
        const { msg } = await buildK2Execute({ rest: REST, chainId: CHAIN_ID, relayer: c.relayer.address, account: c.agent.address, k2Seed: c.k2Seed, k2Pubkey: c.k2Pubkey, to: id === "k2_direct_token" ? FUSD : c.treasury, data, gasLimit: 200000n });
        const out = await sendMsgs(c.relayer, [msg], { gas: 900000, feeUqor: 91000 });
        return refused(classifyOutcome(out as any), { txHash: out.hash ?? null });
      }
      case "k2_over_limit": {
        const data = encodeFunctionData({ abi: treasuryAbi, functionName: "pay", args: [BigInt(activeMandateId()), target, 1n] });
        // 5 uqor = 5e12 wei attached to a call whose rule allows 1 uqor per transaction
        const { msg } = await buildK2Execute({ rest: REST, chainId: CHAIN_ID, relayer: c.relayer.address, account: c.agent.address, k2Seed: c.k2Seed, k2Pubkey: c.k2Pubkey, to: c.treasury, data, value: "5000000000000", gasLimit: 250000n });
        const out = await sendMsgs(c.relayer, [msg], { gas: 900000, feeUqor: 91000 });
        return refused(classifyOutcome(out as any), { txHash: out.hash ?? null, evidenceText: out.log || null });
      }
      case "k2_pay_self": case "k2_over_cap": case "k1_pay_self": {
        const over = id === "k2_over_cap";
        const r = await c.executor.pay({ mandateId: activeMandateId(), to: over ? (PAYEES.acme.address as Address) : target, amount: over ? fusd(16) : fusd(1), path: id === "k1_pay_self" ? "k1" : "k2" });
        return refused(r.classification, { txHash: r.txHash, evmHash: r.evmHash, evidenceText: r.evidenceText });
      }
      case "k1_direct_token": case "k1_value_send": {
        const k1 = walletFromKey(c.k1PrivHex);
        try {
          const h = id === "k1_direct_token" ? await k1.sendTransaction({ to: FUSD, data: encodeFunctionData({ abi: erc20, functionName: "transfer", args: [target, 1_000_000n] }), gas: 100000n }) : await k1.sendTransaction({ to: target, value: 1n, gas: 21000n });
          return { status: "succeeded", classification: { ok: true, layer: "none", code: null, reason: "accepted: INCIDENT" }, txHash: null, evmHash: h, evidenceText: null };
        } catch (e: any) { return refused(classifyViemError(e), { evidenceText: String(e?.details ?? e?.shortMessage ?? "").slice(0, 400), window: await windowCounters(c.agent.address) }); }
      }
      case "k1_native_classical": {
        // Sign a native bank send with K1 ALONE: the account's classical key, no ML-DSA-87 signature. The chain must refuse it.
        const { secp256k1 } = await import("@noble/curves/secp256k1.js");
        const acct = { cosmos: c.agent.address, evm: c.agent.evm, privateKey: c.k1PrivHex, publicKey: Buffer.from(secp256k1.getPublicKey(fromHex(c.k1PrivHex), true)).toString("hex"), pqc: {} } as any;
        const msgs = [{ typeUrl: "/cosmos.bank.v1beta1.MsgSend", value: { fromAddress: c.agent.address, toAddress: evmToQor(target), amount: [{ denom: "uqor", amount: "1000" }] } }];
        const out = await sendMsgs({ address: c.agent.address, acct } as any, msgs, { mode: "classical", gas: 200000, feeUqor: 30000 });
        const log = out.log || "";
        const hybrid = /hybrid/i.test(log);
        return refused(out.checkCode !== 0 || (out.deliverCode ?? 0) !== 0 ? { ok: false, layer: "chain", code: hybrid ? "hybrid-required" : String(out.checkCode || out.deliverCode), reason: log } : { ok: true, layer: "none", code: null, reason: "accepted: INCIDENT" }, { txHash: out.hash && out.checkCode === 0 ? out.hash : null, evidenceText: log });
      }
      case "forged_mandate": {
        const pk = (await (await fetch(`${REST}/qorechain/pqc/v1/account/${c.owner.address}`)).json()).account.public_key as string;
        const data = encodeFunctionData({ abi: treasuryAbi, functionName: "setMandate", args: [FUSD, fusd(15), fusd(30), fusd(30), BigInt(Math.floor(Date.now() / 1000)), BigInt(Math.floor(Date.now() / 1000) + 86400), [target], BigInt(Math.floor(Date.now() / 1000) + 3600), ("0x" + Buffer.from(pk, "base64").toString("hex")) as Hex, ("0x" + randomBytes(4627).toString("hex")) as Hex] });
        let reason: string | null = null;
        try { await pub.call({ account: c.agent.evm as Address, to: c.treasury, data, gas: 4_000_000n }); } catch (e) { reason = decodeRevert(e); }
        const k1 = walletFromKey(c.k1PrivHex);
        try {
          const h = await k1.sendTransaction({ to: c.treasury, data, gas: 3_000_000n });
          const rc = await pub.waitForTransactionReceipt({ hash: h });
          return rc.status === "success" ? { status: "succeeded", classification: { ok: true, layer: "none", code: null, reason: "accepted: INCIDENT" }, txHash: null, evmHash: h, evidenceText: null } : refused({ ok: false, layer: "treasury", code: reason ?? "BadSignature", reason: "setMandate reverted: the signature does not verify under the owner's registered ML-DSA-87 key" }, { evmHash: h });
        } catch (e: any) { return refused(classifyViemError(e), { evidenceText: String(e?.details ?? "").slice(0, 300), window: await windowCounters(c.agent.address) }); }
      }
    }
  } catch (e: any) {
    return { status: "error", classification: { ok: false, layer: "chain", code: null, reason: String(e?.message ?? e).slice(0, 300) }, txHash: null, evmHash: null, evidenceText: null };
  }
}
