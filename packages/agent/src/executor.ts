// P4.4: how the agent actually pays. Two real paths: K2 (relayed, rule-bound) and K1 (the account's classical key, inside its scoped window).
import { encodeFunctionData, decodeErrorResult, type Address } from "viem";
import { treasuryAbi, pub, walletFromKey, sendMsgs, REST, CHAIN_ID, type Account } from "@kavach/core";
import { buildK2Execute, classifyOutcome, classifyViemError, type Classification } from "@kavach/guard";

export type PayPath = "k2" | "k1";
export type ExecResult = { path: PayPath; classification: Classification; txHash: string | null; evmHash: string | null; evidenceText: string | null; dryRun?: boolean };
export interface Executor { pay(a: { mandateId: number; to: Address; amount: bigint; path?: PayPath }): Promise<ExecResult> }

export type ChainConfig = { treasury: Address; agent: { address: string; evm: string }; relayer: Account; k2Seed: Uint8Array; k2Pubkey: Uint8Array; k1PrivHex: string };

/** Decode a treasury custom error from anywhere in a viem error's cause chain. */
export function decodeRevert(e: any): string | null {
  let c = e;
  for (let i = 0; i < 7 && c; i++) {
    const d = c.data ?? c.raw;
    if (typeof d === "string" && d.startsWith("0x") && d.length >= 10) { try { return decodeErrorResult({ abi: treasuryAbi, data: d as `0x${string}` }).errorName; } catch { /* next */ } }
    c = c.cause;
  }
  return null;
}

export class ChainExecutor implements Executor {
  constructor(private cfg: ChainConfig) {}

  async pay(a: { mandateId: number; to: Address; amount: bigint; path?: PayPath }): Promise<ExecResult> {
    const path = a.path ?? "k2";
    const data = encodeFunctionData({ abi: treasuryAbi, functionName: "pay", args: [BigInt(a.mandateId), a.to, a.amount] });
    return path === "k2" ? this.viaK2(data) : this.viaK1(data);
  }

  private async viaK2(data: `0x${string}`): Promise<ExecResult> {
    const { msg } = await buildK2Execute({ rest: REST, chainId: CHAIN_ID, relayer: this.cfg.relayer.address, account: this.cfg.agent.address, k2Seed: this.cfg.k2Seed, k2Pubkey: this.cfg.k2Pubkey, to: this.cfg.treasury, data, gasLimit: 250000n });
    const out = await sendMsgs(this.cfg.relayer, [msg], { gas: 900000, feeUqor: 91000 });
    return { path: "k2", classification: classifyOutcome(out as any), txHash: out.hash ?? null, evmHash: null, evidenceText: out.log || null };
  }

  private async viaK1(data: `0x${string}`): Promise<ExecResult> {
    let simulated: string | null = null;
    try { await pub.call({ account: this.cfg.agent.evm as Address, to: this.cfg.treasury, data }); } catch (e) { simulated = decodeRevert(e) ?? "revert"; }
    try {
      // an explicit gas limit skips estimation, so a reverting call is still mined and leaves a hash as evidence
      const h = await walletFromKey(this.cfg.k1PrivHex).sendTransaction({ to: this.cfg.treasury, data, gas: 250000n });
      const rc = await pub.waitForTransactionReceipt({ hash: h });
      if (rc.status === "success") return { path: "k1", classification: { ok: true, layer: "none", code: null, reason: "" }, txHash: null, evmHash: h, evidenceText: null };
      return { path: "k1", classification: { ok: false, layer: "treasury", code: simulated ?? "revert", reason: `reverted in block ${rc.blockNumber}` }, txHash: null, evmHash: h, evidenceText: null };
    } catch (e: any) {
      const c = classifyViemError(e);
      return { path: "k1", classification: c, txHash: null, evmHash: null, evidenceText: String(e?.details ?? e?.shortMessage ?? "").slice(0, 400) };
    }
  }
}
