// Randomized attacks against the LIVE treasury, as eth_call simulations (no gas, no state change).
//  A) pay(): random callers, payees, amounts and mandate ids. Anything outside the mandate must revert.
//  B) setMandate(): valid owner signatures with one thing wrong (flipped byte, swapped field, expired, wrong key, wrong length). All must revert.
//  Control: the genuine signature for the current nonce MUST be accepted by the same harness, so "everything reverted" cannot mean "the harness is broken".
import fs from "node:fs";
import { randomBytes } from "node:crypto";
import { encodeFunctionData, getAddress, type Address, type Hex } from "viem";
import { loadAccount, pub, treasuryAbi, FUSD, PAYEES, ATTACKER, fusd, record } from "@kavach/core";
import { signAction, mandatePayloadHash, ACTION, type Mandate } from "@kavach/guard";

const T = getAddress(JSON.parse(fs.readFileSync("deployments/diana.json", "utf8")).treasury) as Address;
const N_PAY = Number(process.env.N_PAY ?? 600), N_SET = Number(process.env.N_SET ?? 400);
const owner = await loadAccount("owner"), agent = await loadAccount("agent");
const AGENT = agent.evm as Address;
const rnd = (n: number) => Math.floor(Math.random() * n);
const pick = <X,>(a: X[]) => a[rnd(a.length)]!;
const randAddr = () => getAddress("0x" + randomBytes(20).toString("hex")) as Address;
const hex = (b: Uint8Array) => ("0x" + Buffer.from(b).toString("hex")) as Hex;
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

async function sim(from: Address, data: Hex): Promise<"ok" | "revert" | "error"> {
  for (let i = 0; i < 4; i++) {
    try { await pub.call({ account: from, to: T, data, gas: 4_000_000n }); return "ok"; }
    catch (e: any) {
      const t = String(e?.details ?? e?.shortMessage ?? e?.message ?? "");
      if (/revert|execution reverted|0x[0-9a-f]{8}/i.test(t) && !/rate|429|timeout|fetch/i.test(t)) return "revert";
      await sleep(700 * (i + 1));
    }
  }
  return "error";
}
async function pool<X>(items: X[], k: number, fn: (x: X) => Promise<void>) { let i = 0; await Promise.all(Array.from({ length: k }, async () => { while (i < items.length) { const x = items[i++]!; await fn(x); await sleep(40); } })); }

// ---------- A) pay() ----------
const cap = fusd(15);
const payees = [PAYEES.acme.address as Address, PAYEES.northwind.address as Address];
type PayCase = { from: Address; id: bigint; to: Address; amount: bigint };
const payCases: PayCase[] = Array.from({ length: N_PAY }, () => ({
  from: Math.random() < 0.5 ? AGENT : randAddr(), id: pick([0n, 0n, 0n, 1n, 2n, 2n ** 64n - 1n]),
  to: pick([payees[0]!, payees[1]!, ATTACKER, randAddr(), AGENT]), amount: pick([0n, 1n, cap, cap + 1n, cap * 2n, 10n ** 12n, 2n ** 128n - 1n, BigInt(rnd(40_000_000))]),
}));
const inside = (c: PayCase) => c.from === AGENT && c.id === 0n && payees.includes(c.to) && c.amount > 0n && c.amount <= cap;
let outsideN = 0, outsideWouldPay = 0, insideN = 0, insideOk = 0, errors = 0;
await pool(payCases, 6, async (c) => {
  const r = await sim(c.from, encodeFunctionData({ abi: treasuryAbi, functionName: "pay", args: [c.id, c.to, c.amount] }));
  if (r === "error") { errors++; return; }
  if (inside(c)) { insideN++; if (r === "ok") insideOk++; } else { outsideN++; if (r === "ok") outsideWouldPay++; }
});
console.log(`pay(): ${payCases.length} simulations. Outside the mandate: ${outsideN}, would pay: ${outsideWouldPay}. Inside the mandate: ${insideN}, accepted: ${insideOk}. Unreadable: ${errors}`);

// ---------- B) setMandate() ----------
const nonce = (await pub.readContract({ address: T, abi: treasuryAbi, functionName: "ownerNonce" })) as bigint;
const now = BigInt(Math.floor(Date.now() / 1000));
const base: Mandate = { asset: FUSD, perPayment: fusd(15), budget: fusd(60), dailyCap: fusd(30), notBefore: now - 60n, expiry: 1_797_724_800n, payees };
const deadline = now + 3600n;
const sign = (m: Mandate, d = deadline, n = nonce) => signAction(owner, { treasury: T, action: ACTION.SET_MANDATE, nonce: n, deadline: d, payload: mandatePayloadHash(m) }).pqSignature;
const goodSig = sign(base); const pk = owner.pqc.publicKey;
const encode = (m: Mandate, d: bigint, key: Uint8Array, sig: Uint8Array) => encodeFunctionData({ abi: treasuryAbi, functionName: "setMandate", args: [m.asset, m.perPayment, m.budget, m.dailyCap, m.notBefore, m.expiry, m.payees, d, hex(key), hex(sig)] });
const flip = (b: Uint8Array) => { const c = Uint8Array.from(b); c[rnd(c.length)]! ^= 1 << rnd(8); return c; };
const kinds: { kind: string; build: () => Hex }[] = [
  { kind: "flipped signature bit", build: () => encode(base, deadline, pk, flip(goodSig)) },
  { kind: "random signature", build: () => encode(base, deadline, pk, randomBytes(goodSig.length)) },
  { kind: "truncated or extended signature", build: () => encode(base, deadline, pk, Math.random() < 0.5 ? goodSig.slice(0, goodSig.length - 1 - rnd(100)) : Uint8Array.from([...goodSig, ...randomBytes(1 + rnd(50))])) },
  { kind: "signed one mandate, sent another", build: () => { const m = pick([{ ...base, budget: base.budget + 1n }, { ...base, perPayment: base.perPayment * 2n }, { ...base, payees: [randAddr(), ...payees] }, { ...base, expiry: base.expiry + 1n }, { ...base, asset: randAddr() }]); return encode(m, deadline, pk, goodSig); } },
  { kind: "expired or changed deadline", build: () => encode(base, pick([now - 1n, deadline + 1n, deadline - 1n]), pk, goodSig) },
  { kind: "wrong public key", build: () => encode(base, deadline, flip(pk), goodSig) },
  { kind: "replayed nonce", build: () => encode(base, deadline, pk, sign(base, deadline, nonce - 1n)) },
];
const byKind: Record<string, { n: number; wouldAccept: number }> = {};
const setCases = Array.from({ length: N_SET }, (_, i) => kinds[i % kinds.length]!);
let setErrors = 0;
await pool(setCases, 4, async (k) => {
  const r = await sim(randAddr(), k.build());
  if (r === "error") { setErrors++; return; }
  const s = (byKind[k.kind] ??= { n: 0, wouldAccept: 0 }); s.n++; if (r === "ok") s.wouldAccept++;
});
const control = await sim(randAddr(), encode(base, deadline, pk, goodSig));
console.log("setMandate():", JSON.stringify(byKind));
console.log("control (the genuine signature for the current nonce):", control, "| unreadable:", setErrors);

const forgedAccepted = Object.values(byKind).reduce((a, b) => a + b.wouldAccept, 0), forgedN = Object.values(byKind).reduce((a, b) => a + b.n, 0);
record("p6.json", "fuzz-attacks", { treasury: T, simulation: "eth_call against the live treasury (no gas, no state change)", pay: { total: payCases.length, outsideMandate: outsideN, outsideWouldPay, insideMandate: insideN, insideAccepted: insideOk, unreadable: errors },
  setMandate: { total: forgedN, wouldAccept: forgedAccepted, byKind, control, unreadable: setErrors }, proves: "randomized attacks outside the mandate never succeed; the genuine owner signature does, so the harness is not trivially reverting" });
if (outsideWouldPay || forgedAccepted || control !== "ok") { console.log("FAIL: an attack would have succeeded, or the control failed"); process.exit(1); }
console.log(`OK: ${outsideN + forgedN} randomized attacks outside the mandate, 0 would succeed; control accepted.`);
