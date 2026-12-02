// EVM lane: windows are opened on the native lane (hybrid); EVM transactions go through viem.
import { createPublicClient, createWalletClient, http, defineChain } from "viem";
import { privateKeyToAccount } from "viem/accounts";
import { openEvmWindowMsg, closeEvmWindowMsg } from "@qorechain/sdk";
import { sendMsgs } from "./native.js";
import { windowRecord, type Account } from "./chain.js";

export const EVM_RPC = process.env.EVM_RPC_URL ?? "https://evm-testnet.qore.host";
export const diana = defineChain({ id: 9800, name: "qorechain-diana", nativeCurrency: { name: "QOR", symbol: "QOR", decimals: 18 }, rpcUrls: { default: { http: [EVM_RPC] } } });
export const pub = createPublicClient({ chain: diana, transport: http(EVM_RPC) });
export const walletFromKey = (privHex: string) => createWalletClient({ chain: diana, transport: http(EVM_RPC), account: privateKeyToAccount(("0x" + privHex.replace(/^0x/, "")) as `0x${string}`) });
export const wallet = (a: Account) => walletFromKey(a.classicalKeyHex);

export type WindowScope = { blocks?: bigint; maxTxs?: bigint; maxValueUqor?: bigint; allowedTargets?: string[]; nativeOnly?: boolean };
export async function openWindow(a: Account, { blocks = 300n, maxTxs = 5n, maxValueUqor = 10_000_000n, allowedTargets, nativeOnly }: WindowScope = {}) {
  const m = openEvmWindowMsg({ sender: a.address, blocks, maxTxs, maxValue: maxValueUqor, ...(allowedTargets ? { allowedTargets } : {}), ...(nativeOnly ? { nativeOnly } : {}) });
  return sendMsgs(a, [m]);
}
export async function closeWindow(a: Account) {
  const r = await sendMsgs(a, [closeEvmWindowMsg(a.address)]);
  return { ...r, windowFoundAfter: (await windowRecord(a.address)).found };
}
