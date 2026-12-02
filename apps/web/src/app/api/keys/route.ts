import { route } from "@/server/route";
import { ctx } from "@/server/context";

/** The two Arena keys, published on purpose. K1 is the agent account's CLASSICAL key (no ML-DSA-87 half: the post-quantum key is derived from the mnemonic, which is not published).
 *  K2 is the linked ed25519 seed. Neither can move money outside the owner's mandate; that is what the Arena demonstrates. */
export const GET = route({}, async () => {
  const c = await ctx();
  return {
    note: "Published on purpose. Try to spend with them; the chain will refuse. Testnet only.",
    k1: { role: "agent account classical key (secp256k1)", address: c.agent.evm, cosmos: c.agent.address, privateKeyHex: c.k1PrivHex, scope: "usable only inside the account's EVM window, whose only target is the treasury" },
    k2: { role: "linked ed25519 key", publicKeyHex: Buffer.from(c.k2Pubkey).toString("hex"), seedHex: Buffer.from(c.k2Seed).toString("hex"), scope: "bound by a spending rule: Treasury.pay only, 1 uqor per call", account: c.agent.address },
    treasury: c.treasury, chainId: 9800, network: "qorechain-diana",
    endpoints: { rest: "https://api-testnet.qore.host", evmRpc: "https://evm-testnet.qore.host", rpc: "https://rpc-testnet.qore.host" },
  };
});
