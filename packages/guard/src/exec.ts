// P3.4: K2 authorizations (relayed MsgExecuteEVM) and the classifier that turns any chain outcome into a stable verdict.
import { ed25519 } from "@noble/curves/ed25519.js";
import { executeEvmMsg, executeCosmosMsg, cosmosAuthSignBytes, evmAuthSignBytesV2, evmAuthSignBytes, resolveEvmAuthDigestVersion, fetchAuthNonce } from "@qorechain/sdk";
import { toFunctionSelector, type Hex } from "viem";

export type K2ExecArgs = { rest: string; chainId: string; relayer: string; account: string; k2Seed: Uint8Array; k2Pubkey: Uint8Array; to: string; data: Hex; value?: string; gasLimit?: bigint };
/** Builds the relayer message for a K2-authorized EVM call. The nonce is K2's own counter (not the account's EVM nonce). */
export async function buildK2Execute(a: K2ExecArgs) {
  const nonce = (await fetchAuthNonce({ rest: a.rest, address: a.account, pubkey: a.k2Pubkey })).nonce;
  const ver = await resolveEvmAuthDigestVersion({ rest: a.rest });
  const gasLimit = a.gasLimit ?? 200000n;
  const data = Uint8Array.from(Buffer.from(a.data.slice(2), "hex"));
  const input = { chainId: a.chainId, account: a.account, pubkey: a.k2Pubkey, to: a.to, value: a.value ?? "0", data, nonce };
  const digest = ver === "v2" ? evmAuthSignBytesV2({ ...input, gasLimit }) : evmAuthSignBytes(input);
  const signature = ed25519.sign(digest, a.k2Seed);
  return { nonce, msg: executeEvmMsg({ relayer: a.relayer, account: a.account, scheme: "ed25519", pubkey: a.k2Pubkey, signature, to: a.to, value: a.value ?? "0", data, gasLimit, nonce }) };
}

/** A K2-authorized native bank send (the key has permission evm only, so the chain refuses it with code 10). */
export async function buildK2NativeSend(a: { rest: string; chainId: string; relayer: string; account: string; k2Seed: Uint8Array; k2Pubkey: Uint8Array; to: string; amount: string }) {
  const nonce = (await fetchAuthNonce({ rest: a.rest, address: a.account, pubkey: a.k2Pubkey })).nonce;
  const signature = ed25519.sign(cosmosAuthSignBytes({ chainId: a.chainId, account: a.account, pubkey: a.k2Pubkey, to: a.to, amount: a.amount, nonce }), a.k2Seed);
  return { nonce, msg: executeCosmosMsg({ relayer: a.relayer, account: a.account, scheme: "ed25519", pubkey: a.k2Pubkey, signature, to: a.to, amount: a.amount, nonce }) };
}

export type Layer = "none" | "permission" | "rule" | "window" | "treasury" | "nonce" | "chain" | "unknown";
export type Classification = { ok: boolean; layer: Layer; code: string | null; reason: string };
type Ev = { type: string; attributes: { key: string; value?: string }[] };
export type OutcomeLike = { data?: string; checkCode?: number; deliverCode?: number | null; code?: number; codespace?: string; log?: string; raw_log?: string; events?: Ev[] };

const TREASURY_ERRORS = ["NotAgent", "NotInMandate", "OverPerPayment", "OverBudget", "OverDaily", "NotActive", "Expired", "BadSignature", "BadKey", "KeyStatus", "Frozen", "UnknownMandate", "ZeroAmount", "TransferFailed", "Reentrancy", "BadConfig"];
const SELECTOR_TO_ERROR = new Map(TREASURY_ERRORS.map((n) => [toFunctionSelector(`${n}()`).toLowerCase(), n]));

// --- the chain's own revert data: TxMsgData{ msg_responses: [Any{ MsgExecuteEVMResponse{ ret=2, gas_used=3, vm_error=4 } }] } ---
function* pbFields(b: Uint8Array): Generator<{ num: number; bytes?: Uint8Array; value?: number }> {
  let i = 0;
  const varint = () => { let v = 0, s = 0; while (i < b.length) { const x = b[i++]!; v += (x & 0x7f) * 2 ** s; if (!(x & 0x80)) break; s += 7; } return v; };
  while (i < b.length) {
    const key = varint(), num = key >> 3, wire = key & 7;
    if (wire === 0) yield { num, value: varint() };
    else if (wire === 2) { const n = varint(); yield { num, bytes: b.slice(i, i + n) }; i += n; }
    else if (wire === 1) i += 8; else if (wire === 5) i += 4; else return;
  }
}
/** Pull the EVM return data and VM error out of a delivered tx's `data` (hex). Returns null when there is no MsgExecuteEVMResponse. */
export function parseExecuteEvmResponse(dataHex: string | undefined): { ret: Uint8Array; vmError: string } | null {
  if (!dataHex) return null;
  try {
    for (const f of pbFields(Uint8Array.from(Buffer.from(dataHex, "hex")))) {
      if (f.num !== 2 || !f.bytes) continue;
      let url = "", val: Uint8Array | undefined;
      for (const g of pbFields(f.bytes)) { if (g.num === 1 && g.bytes) url = new TextDecoder().decode(g.bytes); if (g.num === 2 && g.bytes) val = g.bytes; }
      if (!url.endsWith("MsgExecuteEVMResponse") || !val) continue;
      let ret: Uint8Array = new Uint8Array(0), vmError = "";
      for (const g of pbFields(val)) { if (g.num === 2 && g.bytes) ret = g.bytes; if (g.num === 4 && g.bytes) vmError = new TextDecoder().decode(g.bytes); }
      return { ret, vmError };
    }
  } catch { /* not parseable */ }
  return null;
}
const errorFromRet = (ret: Uint8Array): string | null => (ret.length >= 4 ? (SELECTOR_TO_ERROR.get("0x" + Buffer.from(ret.slice(0, 4)).toString("hex")) ?? null) : null);

function treasuryErrorIn(text: string): string | null {
  for (const n of TREASURY_ERRORS) if (text.includes(n)) return n;
  for (const m of text.matchAll(/0x[0-9a-fA-F]{8}/g)) { const e = SELECTOR_TO_ERROR.get(m[0].toLowerCase()); if (e) return e; }
  return null;
}

/** Order matters: broadcast check -> delivery code (code 0 is NOT proof of success, D-S2) -> failed-execution event -> window text. */
export function classifyOutcome(o: OutcomeLike): Classification {
  const check = o.checkCode ?? 0;
  const code = o.deliverCode ?? o.code ?? 0;
  const log = o.log ?? o.raw_log ?? "";
  if (check !== 0) return { ok: false, layer: classifyWindowText(log).layer === "window" ? "window" : "chain", code: String(check), reason: log };
  if (o.deliverCode === null) return { ok: false, layer: "chain", code: null, reason: "not included in a block yet" };
  if (code !== 0) {
    if (o.codespace === "abstractaccount") {
      if (code === 10) return { ok: false, layer: "permission", code: "10", reason: log.replace(/^failed to execute message; message index: \d+: /, "") };
      if (code === 5) return { ok: false, layer: "rule", code: "5", reason: log };
      if (code === 11) return { ok: false, layer: "nonce", code: "11", reason: "stale authenticator nonce" };
      if (code === 6 || /expired/i.test(log)) return { ok: false, layer: "rule", code: "key-expired", reason: log.replace(/^failed to execute message; message index: \d+: /, "") };
      return { ok: false, layer: "rule", code: String(code), reason: log };
    }
    return { ok: false, layer: "chain", code: String(code), reason: log };
  }
  const failed = (o.events ?? []).find((e) => e.type === "abstractaccount_execution_failed");
  if (failed) {
    const reason = failed.attributes.find((a) => a.key === "reason")?.value ?? "";
    const parsed = parseExecuteEvmResponse(o.data);
    const tErr = (parsed ? errorFromRet(parsed.ret) : null) ?? treasuryErrorIn(reason);
    if (tErr) return { ok: false, layer: "treasury", code: tErr, reason };
    if (/allowed_evm_calls|spending rule|not permitted|limit/i.test(reason)) return { ok: false, layer: "rule", code: /limit/i.test(reason) && !/allowed_evm_calls/.test(reason) ? "limit" : "call-not-allowed", reason };
    return { ok: false, layer: "unknown", code: null, reason };
  }
  return { ok: true, layer: "none", code: null, reason: "" };
}

/** Node-level refusals (no transaction exists): the EVM window text, D-S5. The SDK's own classifier mislabels the target case as "exhausted". */
export function classifyWindowText(text: string): Classification {
  if (/does not list .* as an allowed recipient/i.test(text)) return { ok: false, layer: "window", code: "window-target", reason: text };
  const rem = text.match(/remaining: (\d+) blocks?, (\d+) transactions?, (\d+) uqor; this transaction needs (\d+) uqor/i);
  if (rem) {
    const [blocks, txs, value, needs] = [Number(rem[1]), Number(rem[2]), Number(rem[3]), Number(rem[4])];
    const code = blocks === 0 ? "window-expired" : txs === 0 ? "window-txs-exhausted" : value < needs ? "window-value" : "window-other";
    return { ok: false, layer: "window", code, reason: text };
  }
  if (/exhaust|no (transactions|value) left|used up/i.test(text) && /window/i.test(text)) return { ok: false, layer: "window", code: "window-exhausted", reason: text };
  if (/window/i.test(text) && /(expired|closed|no open)/i.test(text)) return { ok: false, layer: "window", code: "window-closed", reason: text };
  if (/EVM authorisation window/i.test(text)) return { ok: false, layer: "window", code: "window-other", reason: text };
  return { ok: false, layer: "unknown", code: null, reason: text };
}
/** A viem error from sending through K1: look at the whole cause chain for the node's text, then treasury revert data. */
export function classifyViemError(e: any): Classification {
  const parts: string[] = []; let c = e;
  for (let i = 0; i < 6 && c; i++) { parts.push(String(c.details ?? ""), String(c.shortMessage ?? ""), String(c.message ?? ""), String(c.data ?? "")); c = c.cause; }
  const text = parts.join(" | ");
  const w = classifyWindowText(text); if (w.layer === "window") return { ...w, reason: String(e?.details ?? e?.shortMessage ?? text).slice(0, 400) };
  const t = treasuryErrorIn(text); if (t) return { ok: false, layer: "treasury", code: t, reason: text.slice(0, 300) };
  return { ok: false, layer: "unknown", code: null, reason: text.slice(0, 300) };
}
