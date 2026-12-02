// Chain helpers (REST reads, account loading, registration). Ported from our drill entry; secrets are read from .secrets/ only and never printed.
import fs from "node:fs";
import path from "node:path";
import {
  deriveUnifiedAccount, directSignerFromPrivateKey, ensurePqcRegistered, signProofOfPossession, createClient,
} from "@qorechain/sdk";

export const REST = process.env.REST_URL ?? "https://api-testnet.qore.host";
export const CHAIN_ID = process.env.CHAIN_ID ?? "qorechain-diana";
export const SECRETS_DIR = process.env.KAVACH_SECRETS ?? path.resolve(process.cwd(), ".secrets");
export const client = createClient({ network: "testnet" });

export const fromHex = (h: string) => Uint8Array.from(Buffer.from(h.replace(/^0x/, ""), "hex"));
export const toHex = (b: Uint8Array) => Buffer.from(b).toString("hex");
export const qor = (n: number) => BigInt(Math.round(n * 1_000_000));
export const fmt = (u: bigint | number) => (Number(u) / 1e6).toFixed(6) + " QOR";

// eslint-disable-next-line @typescript-eslint/no-explicit-any
export type Account = { name: string; acct: any; signer: any; address: string; evm: string; pqc: any; classicalKeyHex: string };

export async function accountFromMnemonic(name: string, mnemonic: string): Promise<Account> {
  const acct = await deriveUnifiedAccount(mnemonic.trim());
  const signer = await directSignerFromPrivateKey(fromHex(acct.privateKey), "qor");
  return { name, acct, signer, address: acct.cosmos, evm: acct.evm, pqc: acct.pqc, classicalKeyHex: acct.privateKey };
}
export const loadAccount = (name: string) => accountFromMnemonic(name, fs.readFileSync(path.join(SECRETS_DIR, `${name}.mnemonic`), "utf8"));

export async function getJson(p: string): Promise<{ status: number; body: any }> {
  const r = await fetch(REST + p);
  return { status: r.status, body: await r.json().catch(() => ({})) };
}
export async function balance(addr: string, denom = "uqor"): Promise<bigint> {
  const { body } = await getJson(`/cosmos/bank/v1beta1/balances/${addr}`);
  const b = (body.balances ?? []).find((x: { denom: string }) => x.denom === denom);
  return BigInt(b?.amount ?? "0");
}
export const pqcRecord = async (addr: string) => (await getJson(`/qorechain/pqc/v1/account/${addr}`)).body;
export const windowRecord = async (addr: string) => (await getJson(`/qorechain/pqc/v1/evm_window/${addr}`)).body;

export async function connect(a: Account) {
  return client.connectTx(a.signer, { pqcKeypair: a.pqc });
}

/** Register the account's PQ key with a proof of possession. Safe to call twice. */
export async function register(a: Account) {
  const tx = await connect(a);
  const proofOfPossession = signProofOfPossession({ chainId: CHAIN_ID, account: a.address, keypair: a.pqc });
  return ensurePqcRegistered(tx, { pqcKeypair: a.pqc, proofOfPossession, rest: REST });
}

/** Load an account from an explicit mnemonic file (used for the funder, which lives outside this repo's .secrets). */
export async function loadAccountFromFile(name: string, file: string): Promise<Account> {
  const mnemonic = fs.readFileSync(file, "utf8").trim();
  const acct = await deriveUnifiedAccount(mnemonic);
  const signer = await directSignerFromPrivateKey(fromHex(acct.privateKey), "qor");
  return { name, acct, signer, address: acct.cosmos, evm: acct.evm, pqc: acct.pqc, classicalKeyHex: acct.privateKey };
}
