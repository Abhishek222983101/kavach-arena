// P3.1-P3.3: mandate encoding, owner signing (QoreSign message format), sealing (QoreSeal ML-KEM-1024) and verification with stable refusal codes.
import { encodeAbiParameters, keccak256, stringToBytes, hexToBytes, bytesToHex, type Address, type Hex } from "viem";
import { signMessage, messagePqSignBytes, classicalKeyFromPrivate, pqVerify, toBase64, fromBase64 } from "@qorechain/qoresign";
import { seal, open, envelopeToText, envelopeFromText, type SealKeyPair } from "@qorechain/qoreseal";
import { z } from "zod";

export const CHAIN_NAME = "qorechain-diana";
export const EVM_CHAIN_ID = 9800n;
export const DOMAIN: Hex = keccak256(stringToBytes("KAVACH-TREASURY-v1"));
export const ACTION = { SET_MANDATE: 1, REVOKE: 2, FREEZE: 3, UNFREEZE: 4 } as const;
export const SEAL_PURPOSE = "kavach-mandate-v1";

export type Mandate = { asset: Address; perPayment: bigint; budget: bigint; dailyCap: bigint; notBefore: bigint; expiry: bigint; payees: Address[] };

/** keccak256(abi.encode(asset, perPayment, budget, dailyCap, notBefore, expiry, payees)): identical to KavachTreasury.setMandate. */
export function mandatePayloadHash(m: Mandate): Hex {
  return keccak256(encodeAbiParameters(
    [{ type: "address" }, { type: "uint128" }, { type: "uint128" }, { type: "uint128" }, { type: "uint64" }, { type: "uint64" }, { type: "address[]" }],
    [m.asset, m.perPayment, m.budget, m.dailyCap, m.notBefore, m.expiry, m.payees]));
}

export type SignedDataArgs = { treasury: Address; action: number; nonce: bigint; deadline: bigint; payload: Hex; evmChainId?: bigint };
/** abi.encode(DOMAIN, chainid, treasury, action, nonce, deadline, payloadHash): the `data` the owner signs. */
export function signedData(a: SignedDataArgs): Uint8Array {
  return hexToBytes(encodeAbiParameters(
    [{ type: "bytes32" }, { type: "uint256" }, { type: "address" }, { type: "uint8" }, { type: "uint64" }, { type: "uint256" }, { type: "bytes32" }],
    [DOMAIN, a.evmChainId ?? EVM_CHAIN_ID, a.treasury, a.action, a.nonce, a.deadline, a.payload]));
}
/** The exact bytes ML-DSA-87 signs and the treasury's pqcVerify checks: "qorechain-msg-v1|qorechain-diana|" || data. */
export const signedBytes = (data: Uint8Array) => messagePqSignBytes(CHAIN_NAME, data);

export type OwnerKeys = { address: string; classicalKeyHex: string; pqc: { secretKey: Uint8Array; publicKey: Uint8Array } };
export function signAction(owner: OwnerKeys, a: SignedDataArgs) {
  const data = signedData(a);
  const signature = signMessage({
    chainId: CHAIN_NAME, signer: owner.address, data,
    classicalKey: classicalKeyFromPrivate(hexToBytes(("0x" + owner.classicalKeyHex.replace(/^0x/, "")) as Hex), "eth_secp256k1"),
    pqKey: { secretKey: owner.pqc.secretKey },
  });
  return { data, signature, pqSignature: fromBase64(signature.pq!.signature) };
}

// ---- envelope: what the owner sends the agent (signed, then sealed to the agent's on-chain KEM key) ----------
const Env = z.object({
  v: z.literal(1), chainId: z.string(), treasury: z.string(), agent: z.string(), ownerAccount: z.string(),
  action: z.number(), nonce: z.string(), deadline: z.string(),
  mandate: z.object({ asset: z.string(), perPayment: z.string(), budget: z.string(), dailyCap: z.string(), notBefore: z.string(), expiry: z.string(), payees: z.array(z.string()) }),
  pqSignature: z.string().nullable(),
});
export type Envelope = z.infer<typeof Env>;

export function buildEnvelope(a: { owner: OwnerKeys; treasury: Address; agent: Address; nonce: bigint; deadline: bigint; mandate: Mandate; chainName?: string }): Envelope {
  const { pqSignature } = signAction(a.owner, { treasury: a.treasury, action: ACTION.SET_MANDATE, nonce: a.nonce, deadline: a.deadline, payload: mandatePayloadHash(a.mandate) });
  return {
    v: 1, chainId: a.chainName ?? CHAIN_NAME, treasury: a.treasury, agent: a.agent, ownerAccount: a.owner.address,
    action: ACTION.SET_MANDATE, nonce: a.nonce.toString(), deadline: a.deadline.toString(),
    mandate: { asset: a.mandate.asset, perPayment: a.mandate.perPayment.toString(), budget: a.mandate.budget.toString(), dailyCap: a.mandate.dailyCap.toString(), notBefore: a.mandate.notBefore.toString(), expiry: a.mandate.expiry.toString(), payees: a.mandate.payees },
    pqSignature: toBase64(pqSignature),
  };
}
export const sealEnvelope = (env: Envelope, agentMlkemPublicKey: Uint8Array): string =>
  envelopeToText(seal({ chainId: CHAIN_NAME, purpose: SEAL_PURPOSE, recipients: [{ mlkemPublicKey: agentMlkemPublicKey }], plaintext: new TextEncoder().encode(JSON.stringify(env)), mode: "mlkem" }));

export type RefusalCode = "M-OK" | "M-FORGED" | "M-TAMPERED" | "M-REPLAYED" | "M-EXPIRED" | "M-WRONG-CHAIN" | "M-WRONG-AGENT" | "M-CLASSICAL-ONLY" | "M-UNKNOWN-OWNER";
export interface NonceStore { highest(owner: string): Promise<bigint> | bigint; set(owner: string, n: bigint): Promise<void> | void }
export class MemoryNonceStore implements NonceStore {
  private m = new Map<string, bigint>();
  highest(o: string) { return this.m.get(o) ?? -1n; }
  set(o: string, n: bigint) { this.m.set(o, n); }
}
export type VerifyCtx = {
  keys: SealKeyPair; treasury: Address; agent: Address; ownerAccount: string;
  ownerPqPublicKey: () => Promise<Uint8Array | null> | Uint8Array | null; // read from chain: /qorechain/pqc/v1/account/{owner}
  nonces: NonceStore; now?: () => bigint;
};
export type VerifyResult = { code: Exclude<RefusalCode, "M-OK">; reason: string } | { code: "M-OK"; mandate: Mandate; nonce: bigint; deadline: bigint; pqSignature: Uint8Array };

/** Order: open -> parse -> chain -> addressee -> owner -> signature present -> expiry -> signature -> replay (replay last so a forger cannot burn nonces). */
export async function verifyEnvelope(text: string, ctx: VerifyCtx): Promise<VerifyResult> {
  let env: Envelope;
  try {
    const plain = open({ chainId: CHAIN_NAME, purpose: SEAL_PURPOSE, envelope: envelopeFromText(text), keys: ctx.keys });
    env = Env.parse(JSON.parse(new TextDecoder().decode(plain)));
  } catch (e) { return { code: "M-TAMPERED", reason: "envelope failed authenticated decryption or is malformed" }; }
  if (env.chainId !== CHAIN_NAME) return { code: "M-WRONG-CHAIN", reason: `signed for ${env.chainId}, this agent runs on ${CHAIN_NAME}` };
  if (env.agent.toLowerCase() !== ctx.agent.toLowerCase() || env.treasury.toLowerCase() !== ctx.treasury.toLowerCase()) return { code: "M-WRONG-AGENT", reason: "addressed to another agent or treasury" };
  if (env.ownerAccount !== ctx.ownerAccount) return { code: "M-UNKNOWN-OWNER", reason: "not the owner this agent serves" };
  const ownerPk = await ctx.ownerPqPublicKey();
  if (!ownerPk) return { code: "M-UNKNOWN-OWNER", reason: "owner has no ML-DSA-87 key registered on chain" };
  if (!env.pqSignature) return { code: "M-CLASSICAL-ONLY", reason: "no ML-DSA-87 signature: a classical signature alone carries no authority" };
  const deadline = BigInt(env.deadline), nonce = BigInt(env.nonce);
  const now = ctx.now ? ctx.now() : BigInt(Math.floor(Date.now() / 1000));
  if (deadline < now) return { code: "M-EXPIRED", reason: "deadline passed" };
  const m: Mandate = { asset: env.mandate.asset as Address, perPayment: BigInt(env.mandate.perPayment), budget: BigInt(env.mandate.budget), dailyCap: BigInt(env.mandate.dailyCap), notBefore: BigInt(env.mandate.notBefore), expiry: BigInt(env.mandate.expiry), payees: env.mandate.payees as Address[] };
  const sig = fromBase64(env.pqSignature);
  const bytes = signedBytes(signedData({ treasury: ctx.treasury, action: env.action, nonce, deadline, payload: mandatePayloadHash(m) }));
  let valid = false;
  try { valid = pqVerify(ownerPk, bytes, sig); } catch { valid = false; }
  if (!valid) return { code: "M-FORGED", reason: "ML-DSA-87 signature does not verify under the owner's on-chain key" };
  if (nonce <= (await ctx.nonces.highest(env.ownerAccount))) return { code: "M-REPLAYED", reason: "nonce already used" };
  await ctx.nonces.set(env.ownerAccount, nonce);
  return { code: "M-OK", mandate: m, nonce, deadline, pqSignature: sig };
}
export const toHexStr = (b: Uint8Array) => bytesToHex(b);
