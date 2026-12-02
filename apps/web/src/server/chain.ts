// Read-side chain access for the pages and the agent: treasury state, the active mandate, the agent's window and rules. Cached briefly.
import { parseAbi, getAddress, type Address } from "viem";
import { pub, getJson, balance, treasuryAbi, FUSD, PAYEES, fmtFusd } from "@kavach/core";
import type { MandateView } from "@kavach/agent";
import { ctx } from "./context";

const erc20 = parseAbi(["function balanceOf(address) view returns (uint256)"]);
const memo = new Map<string, { at: number; v: unknown }>();
async function cached<T>(key: string, ttlMs: number, fn: () => Promise<T>): Promise<T> {
  const hit = memo.get(key);
  if (hit && Date.now() - hit.at < ttlMs) return hit.v as T;
  const v = await fn(); memo.set(key, { at: Date.now(), v }); return v;
}
export const activeMandateId = () => Number(process.env.ACTIVE_MANDATE_ID ?? 0);

export async function mandateView(): Promise<MandateView> {
  const c = await ctx(); const id = activeMandateId();
  return cached("mview", 8000, async () => {
    const [m, frozen] = await Promise.all([
      pub.readContract({ address: c.treasury, abi: treasuryAbi, functionName: "mandate", args: [BigInt(id)] }),
      pub.readContract({ address: c.treasury, abi: treasuryAbi, functionName: "frozen" }),
    ]);
    const now = BigInt(Math.floor(Date.now() / 1000));
    const listed = (await Promise.all(Object.values(PAYEES).map(async (p) => ({ p, ok: await pub.readContract({ address: c.treasury, abi: treasuryAbi, functionName: "isPayee", args: [BigInt(id), p.address] }) })))).filter((x) => x.ok).map((x) => ({ name: x.p.name, address: x.p.address as string }));
    return { id, asset: "fUSD" as const, perPayment: m.perPayment, remaining: m.budget - m.spent, expiry: m.exists ? new Date(Number(m.expiry) * 1000).toUTCString().slice(5, 22) + " UTC" : "n/a",
      active: m.exists && !m.revoked && !frozen && now >= m.notBefore && now <= m.expiry, payees: listed };
  });
}

export async function treasuryState() {
  const c = await ctx(); const id = activeMandateId();
  return cached("tstate", 10000, async () => {
    const [fusd, nonce, frozen, mandate, win, rules, acct, relayerQor, agentQor] = await Promise.all([
      pub.readContract({ address: FUSD, abi: erc20, functionName: "balanceOf", args: [c.treasury] }),
      pub.readContract({ address: c.treasury, abi: treasuryAbi, functionName: "ownerNonce" }),
      pub.readContract({ address: c.treasury, abi: treasuryAbi, functionName: "frozen" }),
      pub.readContract({ address: c.treasury, abi: treasuryAbi, functionName: "mandate", args: [BigInt(id)] }),
      getJson(`/qorechain/pqc/v1/evm_window/${c.agent.address}`),
      getJson(`/qorechain/abstractaccount/v1/accounts/${c.agent.address}/spending_rules`),
      getJson(`/qorechain/abstractaccount/v1/accounts/${c.agent.address}`),
      balance(c.relayer.address), balance(c.agent.address),
    ]);
    const w = win.body;
    return {
      treasury: getAddress(c.treasury), ownerAccount: c.owner.address, agentAccount: c.agent.address, agentEvm: c.agent.evm, relayer: c.relayer.address,
      balances: { fusd: fmtFusd(fusd), relayerQor: Number(relayerQor) / 1e6, agentQor: Number(agentQor) / 1e6 },
      ownerNonce: Number(nonce), frozen,
      mandate: mandate.exists ? { id, asset: "fUSD", perPayment: fmtFusd(mandate.perPayment), budget: fmtFusd(mandate.budget), dailyCap: fmtFusd(mandate.dailyCap), spent: fmtFusd(mandate.spent), remaining: fmtFusd(mandate.budget - mandate.spent), notBefore: Number(mandate.notBefore), expiry: Number(mandate.expiry), revoked: mandate.revoked, payees: Object.values(PAYEES).map((p) => ({ name: p.name, address: p.address })) } : null,
      window: w.found ? { live: w.live, openedHeight: w.opened_height, expiryHeight: w.expiry_height, maxTxs: w.max_txs, usedTxs: w.used_txs, remainingTxs: w.remaining_txs, maxValueUqor: w.max_value, usedValueUqor: w.used_value, remainingBlocks: w.remaining_blocks, allowedTargets: w.allowed_targets } : null,
      spendingRules: rules.body.rules ?? [], authenticators: acct.body.account?.authenticators_count ?? 0,
    };
  });
}
export async function windowCounters(address: string) {
  const w = (await getJson(`/qorechain/pqc/v1/evm_window/${address}`)).body;
  return w.found ? { usedTxs: Number(w.used_txs), remainingTxs: Number(w.remaining_txs), remainingBlocks: Number(w.remaining_blocks) } : null;
}
export type { Address };
