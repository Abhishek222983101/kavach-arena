// Native-lane transactions for unified (eth-native) accounts, built with the SDK's EthNativeSigner.
import { EthNativeSigner, buildRegisterPqcKeyMsg, signProofOfPossession } from "@qorechain/sdk";
import { REST, CHAIN_ID, getJson, pqcRecord, type Account } from "./chain";

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));
export const stdFee = (gas: number, uqor: number, granter?: string) => ({
  amount: [{ denom: "uqor", amount: String(uqor) }], gas: String(gas), ...(granter ? { granter } : {}),
});

export async function authInfo(addr: string) {
  const { status, body } = await getJson(`/cosmos/auth/v1beta1/accounts/${addr}`);
  if (status !== 200 || !body.account) throw new Error(`account ${addr} not found (${status})`);
  const a = body.account.base_account ?? body.account;
  return { accountNumber: BigInt(a.account_number ?? 0), sequence: BigInt(a.sequence ?? 0) };
}

const TM_RPC = process.env.RPC_URL ?? "https://rpc-testnet.qore.host";
async function broadcastViaTendermint(tx: Uint8Array) {
  const r = await fetch(TM_RPC, { method: "POST", headers: { "content-type": "application/json" },
    body: JSON.stringify({ jsonrpc: "2.0", id: 1, method: "broadcast_tx_sync", params: { tx: Buffer.from(tx).toString("base64") } }),
    signal: AbortSignal.timeout(20000) });
  const j: any = await r.json(); const x = j.result ?? {};
  return { hash: x.hash as string, checkCode: (x.code ?? (j.error ? -1 : 0)) as number, codespace: x.codespace as string | undefined,
    log: String(x.log ?? j.error?.data ?? j.error?.message ?? "").slice(0, 400) };
}

export type Outcome = { data?: string; hash?: string; checkCode: number; deliverCode?: number | null; codespace?: string; log: string; height?: string; gasUsed?: string; via?: string; events?: unknown };

export async function broadcastRaw(tx: Uint8Array, { wait = true } = {}): Promise<Outcome> {
  let out: Outcome;
  try {
    const r = await fetch(REST + "/cosmos/tx/v1beta1/txs", { method: "POST", headers: { "content-type": "application/json" },
      body: JSON.stringify({ tx_bytes: Buffer.from(tx).toString("base64"), mode: "BROADCAST_MODE_SYNC" }), signal: AbortSignal.timeout(20000) });
    if (r.status >= 500) throw new Error("REST " + r.status);
    const j: any = await r.json(); const tr = j.tx_response ?? {};
    out = { hash: tr.txhash, checkCode: tr.code ?? 0, codespace: tr.codespace, log: String(tr.raw_log ?? j.message ?? "").slice(0, 400) };
  } catch {
    out = { ...(await broadcastViaTendermint(tx)), via: "tendermint-rpc" };
  }
  if (!wait || out.checkCode !== 0) return out;
  for (let i = 0; i < 40; i++) {
    await sleep(1500);
    const t = await getJson(`/cosmos/tx/v1beta1/txs/${out.hash}`).catch(() => ({ status: 0, body: {} as any }));
    if (t.status === 200 && t.body.tx_response) {
      const x = t.body.tx_response;
      return { ...out, deliverCode: x.code ?? 0, codespace: x.codespace, log: String(x.raw_log ?? "").slice(0, 400), height: x.height, gasUsed: x.gas_used, events: x.events, data: x.data };
    }
  }
  return { ...out, deliverCode: null, log: "not found after waiting" };
}

export type SignOpts = { gas?: number; feeUqor?: number; mode?: "hybrid" | "classical"; granter?: string; memo?: string; sequence?: bigint; registry?: any };
export async function signMsgs(a: Account, messages: any[], o: SignOpts = {}) {
  const { gas = 400000, feeUqor, mode = "hybrid", granter, memo = "", sequence, registry } = o;
  const signer = new EthNativeSigner(a.acct, { signMode: mode, rest: REST, ...(registry ? { registry } : {}) });
  const info = await authInfo(a.address);
  const fee = stdFee(gas, feeUqor ?? Math.ceil(gas * 0.1) + 1000, granter);
  const signBytesVersion = mode === "hybrid" ? await signer.resolveSignBytesVersion(CHAIN_ID) : undefined;
  const signed = signer.sign({ chainId: CHAIN_ID, messages, fee, memo, accountNumber: info.accountNumber, sequence: sequence ?? info.sequence, signBytesVersion });
  return { txRawBytes: signed.txRawBytes as Uint8Array };
}

/** Build, sign (hybrid by default) and broadcast. Never throws on a chain refusal: returns the outcome. */
export async function sendMsgs(a: Account, messages: any[], o: SignOpts & { wait?: boolean } = {}): Promise<Outcome> {
  const { txRawBytes } = await signMsgs(a, messages, o);
  return broadcastRaw(txRawBytes, { wait: o.wait ?? true });
}

export const bankSend = (a: Account, to: string, uqor: bigint | number, o: SignOpts = {}) =>
  sendMsgs(a, [{ typeUrl: "/cosmos.bank.v1beta1.MsgSend", value: { fromAddress: a.address, toAddress: to, amount: [{ denom: "uqor", amount: String(uqor) }] } }], o);

export async function registerKey(a: Account) {
  const rec = await pqcRecord(a.address);
  if (rec.found) return { alreadyRegistered: true as const };
  const proofOfPossession = signProofOfPossession({ chainId: CHAIN_ID, account: a.address, keypair: a.pqc });
  const m = buildRegisterPqcKeyMsg(a.address, { pqcKeypair: a.pqc, proofOfPossession });
  return { alreadyRegistered: false as const, ...(await sendMsgs(a, [m], { gas: 600000, feeUqor: 70000, mode: "classical" })) };
}
