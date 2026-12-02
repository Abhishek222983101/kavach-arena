// P3.6: link K2 to the agent account with the final spending rule (Treasury.pay only).
import { linkAuthenticatorMsgs, signAuthenticatorLinkEd25519 } from "@qorechain/sdk";
import { getAddress, toFunctionSelector } from "viem";

export const PAY_SELECTOR = toFunctionSelector("pay(uint64,address,uint128)");
export const payRule = (treasury: string) => ({ id: "k2", enabled: true, perTxLimit: "1", dailyLimit: "1", allowedDenoms: ["uqor"], allowedEvmCalls: [`${getAddress(treasury)}/${PAY_SELECTOR}`] });

export function link(a: { chainId: string; account: string; k2Seed: Uint8Array; treasury: string; expiryUnix: number; label?: string }) {
  const proof = signAuthenticatorLinkEd25519({ chainId: a.chainId, account: a.account, privateKey: a.k2Seed });
  return linkAuthenticatorMsgs({ owner: a.account, chainId: a.chainId, scheme: "ed25519", pubkey: proof.pubkey, permissions: ["evm"], expiryUnix: a.expiryUnix, label: a.label ?? "kavach-k2", possessionProof: proof.possessionProof, spendingRule: payRule(a.treasury) });
}
