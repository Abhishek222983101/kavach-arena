// Server wiring. Secrets come from env (Vercel) or, locally, from the repo's gitignored .secrets/ folder. There is NO owner key on the server.
import fs from "node:fs";
import path from "node:path";
import { ml_dsa87 } from "@noble/post-quantum/ml-dsa.js";
import { sealKeysFromSeed } from "@qorechain/qoreseal";
import { deriveUnifiedAccount } from "@qorechain/sdk";
import { accountFromMnemonic, fromHex, type Account } from "@kavach/core";
import { createDb, DbReceiptStore, DbNonceStore, DbLlmCache } from "@kavach/db";
import { ChainExecutor, GroqLlm, FixtureLlm, loadGroqKeys, type Llm, type ModelKey } from "@kavach/agent";
import type { Address } from "viem";

const root = process.env.KAVACH_ROOT ?? path.resolve(process.cwd(), "../..");
const read = (p: string) => { try { return fs.readFileSync(path.join(root, p), "utf8"); } catch { return undefined; } };
const sec = (env: string, file: string) => process.env[env]?.trim() ?? read(".secrets/" + file)?.trim();
const dep = () => { const t = read("deployments/diana.json"); return t ? JSON.parse(t) : {}; };

export type Ctx = Awaited<ReturnType<typeof build>>;
let memo: Promise<Ctx> | undefined;
/** Built once per instance. A failed build is not cached, so a transient error on a cold start cannot poison the instance. */
export const ctx = () => (memo ??= build().catch((e) => { memo = undefined; throw e; }));

async function build() {
  const d = createDb();
  const deployed = dep();
  const treasury = (process.env.TREASURY_ADDRESS ?? deployed.treasury) as Address;
  const agent = { address: (process.env.AGENT_ACCOUNT ?? deployed.agentAccount?.native) as string, evm: (process.env.AGENT_EVM ?? deployed.agentAccount?.evm) as string };
  const owner = { address: (process.env.OWNER_ACCOUNT ?? deployed.owner?.native) as string };
  if (!treasury || !agent.address || !owner.address) throw new Error("treasury / agent / owner addresses are not configured");

  const relayerMn = sec("RELAYER_MNEMONIC", "relayer.mnemonic");
  if (!relayerMn) throw new Error("relayer secret missing");
  const relayer: Account = await accountFromMnemonic("relayer", relayerMn);

  // K1 = the agent account's classical key; K2 = the linked ed25519 key. Both are published on the Arena by design.
  let k1PrivHex = process.env.AGENT_K1_PRIVKEY_HEX?.trim();
  if (!k1PrivHex) { const mn = read(".secrets/agent.mnemonic"); if (mn) k1PrivHex = (await deriveUnifiedAccount(mn.trim())).privateKey; }
  const k2 = process.env.AGENT_K2_SEED_HEX ? { seedHex: process.env.AGENT_K2_SEED_HEX.trim(), pubkeyHex: process.env.AGENT_K2_PUBKEY_HEX!.trim() } : JSON.parse(read(".secrets/k2.json") ?? "null");
  if (!k1PrivHex || !k2) throw new Error("agent keys missing");
  const k2Seed = fromHex(k2.seedHex), k2Pubkey = fromHex(k2.pubkeyHex);

  const rSeed = sec("RECEIPT_MLDSA_SEED", "receipt.json");
  const receiptSeedHex = rSeed?.startsWith("{") ? JSON.parse(rSeed).seedHex : rSeed;
  const receiptKey = ml_dsa87.keygen(fromHex(receiptSeedHex!));
  const sSeed = sec("AGENT_SEAL_SEED_HEX", "agent-seal.json");
  const sealSeedHex = sSeed?.startsWith("{") ? JSON.parse(sSeed).seedHex : sSeed;
  const sealKeys = sealKeysFromSeed(fromHex(sealSeedHex!));

  const llm: Llm = process.env.KAVACH_LLM === "fixture"
    ? new FixtureLlm(path.join(root, "packages/agent/fixtures/plans.json"))
    : new GroqLlm(loadGroqKeys(path.join(root, ".secrets")), new DbLlmCache(d));
  const executor = new ChainExecutor({ treasury, agent, relayer, k2Seed, k2Pubkey, k1PrivHex });
  return { d, treasury, agent, owner, relayer, k1PrivHex, k2Seed, k2Pubkey, receiptKey, sealKeys, llm, executor, receipts: new DbReceiptStore(d), nonces: new DbNonceStore(d) };
}
export type { ModelKey };
