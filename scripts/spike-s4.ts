// P1.7 (spike S4): does a QoreSign message signature verify under the on-chain pqcVerify precompile?
import { signMessage, messagePqSignBytes, verifyMessage, fromBase64, classicalKeyFromPrivate } from "@qorechain/qoresign";
import { encodeFunctionData, decodeFunctionResult, parseAbi, toHex, concat, stringToBytes } from "viem";
import { loadAccount, pub, fromHex, CHAIN_ID, record } from "@kavach/core";

const PQC_VERIFY = "0x0000000000000000000000000000000000000a01" as const;
const abi = parseAbi(["function pqcVerify(bytes pubkey, bytes signature, bytes message) view returns (bool)"]);
const owner = await loadAccount("owner");
const data = concat([stringToBytes("KAVACH-MANDATE-v1"), stringToBytes("spike-s4-test-mandate")]);
const dataBytes = Uint8Array.from(Buffer.from(data.slice(2), "hex"));

const sig = signMessage({ chainId: CHAIN_ID, signer: owner.address, data: dataBytes,
  classicalKey: classicalKeyFromPrivate(fromHex(owner.classicalKeyHex), "eth_secp256k1"), pqKey: { secretKey: owner.pqc.secretKey } });
const pqSig = fromBase64(sig.pq!.signature);
const message = messagePqSignBytes(CHAIN_ID, dataBytes);
console.log("sig lengths: pq", pqSig.length, "message bytes", message.length, "prefix:", Buffer.from(message.slice(0, 40)).toString());

async function onChain(label: string, sigBytes: Uint8Array, msgBytes: Uint8Array) {
  const callData = encodeFunctionData({ abi, functionName: "pqcVerify", args: [toHex(owner.pqc.publicKey), toHex(sigBytes), toHex(msgBytes)] });
  const r = await pub.call({ to: PQC_VERIFY, data: callData, gas: 5_000_000n });
  const ok = decodeFunctionResult({ abi, functionName: "pqcVerify", data: r.data! });
  console.log(label, "→ on-chain pqcVerify:", ok);
  return ok;
}
const okGood = await onChain("QoreSign message signature", pqSig, message);
const bad = Uint8Array.from(message); bad[bad.length - 1] ^= 1;
const okTamper = await onChain("same signature, message tampered by 1 bit", pqSig, bad);
let offline: unknown = null;
try { offline = verifyMessage({ chainId: CHAIN_ID, signer: owner.address, data: dataBytes, signature: sig, pqPublicKey: owner.pqc.publicKey } as any); } catch (e: any) { offline = "verifyMessage threw: " + String(e.message).slice(0, 120); }
console.log("offline verifyMessage:", JSON.stringify(offline)?.slice(0, 200));
record("p1.json", "s4-signature-format", { messageSigningFormat: "ML-DSA-87.Sign(sk, 'qorechain-msg-v1|' + chainId + '|' || data)", onChainValid: okGood, onChainTamperedValid: okTamper, proves: "a QoreSign message signature verifies under the on-chain pqcVerify precompile when the contract rebuilds the 'qorechain-msg-v1|chain|' prefix" });
