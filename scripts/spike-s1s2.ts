// P1.4 + P1.5 (spikes S1, S2): link K2 under a spending rule, then execute allowed and forbidden calls through the relayer.
import fs from "node:fs";
import path from "node:path";
import { encodeFunctionData, parseAbi } from "viem";
import { ed25519 } from "@noble/curves/ed25519.js";
import {
  linkAuthenticatorMsgs, signAuthenticatorLinkEd25519, executeEvmMsg, evmAuthSignBytesV2, evmAuthSignBytes,
  resolveEvmAuthDigestVersion, fetchAuthNonce, EXECUTION_FAILED_EVENT,
} from "@qorechain/sdk";
import { loadAccount, sendMsgs, getJson, fromHex, toHex, REST, CHAIN_ID, SECRETS_DIR, record } from "@kavach/core";

const FUSD = "0x97143B771D34ddb9130b807b135Ae675A5a963CA";
const BALANCE_OF = "0x70a08231";
const abi = parseAbi(["function balanceOf(address) view returns (uint256)", "function transfer(address,uint256) returns (bool)"]);

const A = await loadAccount("agent");
const relayer = await loadAccount("relayer");
const k2 = JSON.parse(fs.readFileSync(path.join(SECRETS_DIR, "k2.json"), "utf8"));
const seed = fromHex(k2.seedHex);
const pubkey = fromHex(k2.pubkeyHex);

// ---- S1: link K2 to account A with permission evm + a rule that allows only fUSD.balanceOf ----
const existing = (await getJson(`/qorechain/abstractaccount/v1/accounts/${A.address}`)).body;
if (!(existing.authenticators_count > 0) && !existing.account?.authenticators_count) {
  const proof = signAuthenticatorLinkEd25519({ chainId: CHAIN_ID, account: A.address, privateKey: seed });
  const msgs = linkAuthenticatorMsgs({
    owner: A.address, chainId: CHAIN_ID, scheme: "ed25519", pubkey: proof.pubkey,
    permissions: ["evm"], expiryUnix: Math.floor(Date.now() / 1000) + 26 * 3600, label: "kavach-k2",
    possessionProof: proof.possessionProof,
    spendingRule: { id: "k2", enabled: true, perTxLimit: "1", dailyLimit: "1", allowedDenoms: ["uqor"], allowedEvmCalls: [`${FUSD}/${BALANCE_OF}`] },
  });
  const r = await sendMsgs(A, msgs as any[], { gas: 900000, feeUqor: 91000 });
  console.log("S1 link", r.deliverCode, r.hash, r.log);
  record("p1.json", "s1-link-k2", { account: A.address, hash: r.hash, code: r.deliverCode, log: r.log, proves: "K2 (ed25519) linked to the agent account with permission evm and a spending rule allowing only fUSD.balanceOf" });
} else console.log("S1: already linked");
console.log("S1 account state:", JSON.stringify((await getJson(`/qorechain/abstractaccount/v1/accounts/${A.address}`)).body).slice(0, 500));

// ---- S2: execute through the relayer ----
async function execEvm(label: string, to: string, data: `0x${string}`) {
  const nonce = (await fetchAuthNonce({ rest: REST, address: A.address, pubkey })).nonce;
  const ver = await resolveEvmAuthDigestVersion({ rest: REST });
  const gasLimit = 150000n;
  const input = { chainId: CHAIN_ID, account: A.address, pubkey, to, value: "0", data: fromHex(data), nonce };
  const digest = ver === "v2" ? evmAuthSignBytesV2({ ...input, gasLimit }) : evmAuthSignBytes(input);
  const signature = ed25519.sign(digest, seed);
  const msg = executeEvmMsg({ relayer: relayer.address, account: A.address, scheme: "ed25519", pubkey, signature, to, value: "0", data: fromHex(data), gasLimit, nonce });
  const r = await sendMsgs(relayer, [msg], { gas: 900000, feeUqor: 91000 });
  const failed = JSON.stringify(r.events ?? []).includes(EXECUTION_FAILED_EVENT);
  console.log(`S2 ${label}: digest=${ver} nonce=${nonce} deliver=${r.deliverCode} ${r.codespace ?? ""} hash=${r.hash}\n   log: ${r.log}\n   executionFailedEvent=${failed}`);
  record("p1.json", `s2-${label}`, { hash: r.hash, deliverCode: r.deliverCode, codespace: r.codespace, log: r.log, executionFailedEvent: failed, digest: ver, nonce: String(nonce) });
  return r;
}
await execEvm("k2-balanceOf-allowed", FUSD, encodeFunctionData({ abi, functionName: "balanceOf", args: [A.evm as `0x${string}`] }));
await execEvm("k2-transfer-forbidden", FUSD, encodeFunctionData({ abi, functionName: "transfer", args: ["0x000000000000000000000000000000000000dEaD", 0n] }));
