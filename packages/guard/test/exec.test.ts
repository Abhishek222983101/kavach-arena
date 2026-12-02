import { describe, it, expect } from "vitest";
import fs from "node:fs";
import path from "node:path";
import { toFunctionSelector } from "viem";
import { classifyOutcome, classifyWindowText, classifyViemError } from "../src/index";

const fx = (n: string) => JSON.parse(fs.readFileSync(path.resolve(__dirname, "fixtures", n + ".json"), "utf8"));
const asOutcome = (j: any) => ({ deliverCode: j.code, codespace: j.codespace, log: j.raw_log, events: j.events });

describe("classifyOutcome on real testnet responses", () => {
  it("an allowed K2 call is ok (code 0, no failure event)", () => {
    expect(classifyOutcome(asOutcome(fx("allowed")))).toMatchObject({ ok: true, layer: "none" });
  });
  it("a forbidden K2 call is code 0 but FAILED: refused by the spending rule, reason kept", () => {
    const j = fx("forbidden"); expect(j.code).toBe(0); // the trap: the transaction itself succeeded
    const c = classifyOutcome(asOutcome(j));
    expect(c).toMatchObject({ ok: false, layer: "rule", code: "call-not-allowed" });
    expect(c.reason).toMatch(/allowed_evm_calls/);
  });
  it("a K2 native send is code 10: refused by permission", () => {
    expect(classifyOutcome(asOutcome(fx("nativesend")))).toMatchObject({ ok: false, layer: "permission", code: "10" });
  });
  it("out of gas is a chain failure, not a policy refusal", () => {
    expect(classifyOutcome(asOutcome(fx("outofgas")))).toMatchObject({ ok: false, layer: "chain", code: "11" });
  });
  it("a transaction not yet included is not ok", () => {
    expect(classifyOutcome({ checkCode: 0, deliverCode: null })).toMatchObject({ ok: false, layer: "chain" });
  });
});

describe("treasury reverts inside a code-0 transaction", () => {
  const ev = (reason: string) => [{ type: "abstractaccount_execution_failed", attributes: [{ key: "reason", value: reason }] }];
  it("by name", () => {
    expect(classifyOutcome({ deliverCode: 0, events: ev("evm execution reverted: NotInMandate()") })).toMatchObject({ layer: "treasury", code: "NotInMandate" });
  });
  it("by 4-byte selector", () => {
    for (const n of ["OverPerPayment", "OverBudget", "OverDaily", "NotAgent", "Expired", "Frozen"])
      expect(classifyOutcome({ deliverCode: 0, events: ev(`execution reverted: ${toFunctionSelector(`${n}()`)}`) })).toMatchObject({ layer: "treasury", code: n });
  });
  it("rule limit codes", () => {
    expect(classifyOutcome({ deliverCode: 5, codespace: "abstractaccount", log: "spending limit exceeded" })).toMatchObject({ layer: "rule", code: "5" });
    expect(classifyOutcome({ deliverCode: 11, codespace: "abstractaccount", log: "" })).toMatchObject({ layer: "nonce", code: "11" });
  });
});

describe("K1 window refusals (node-level, no transaction hash)", () => {
  const real = "failed to broadcast transaction: the EVM authorisation window for qor1fzz does not admit this transaction: the window does not list 0x000000000000000000000000000000000000dEaD as an allowed recipient: EVM authorisation window";
  it("target not in window", () => expect(classifyWindowText(real)).toMatchObject({ layer: "window", code: "window-target" }));
  it("a viem error whose cause chain carries the node text", () => {
    const e = { shortMessage: "Missing or invalid parameters.", details: "x", cause: { details: real, cause: {} } };
    expect(classifyViemError(e)).toMatchObject({ layer: "window", code: "window-target" });
  });
  it("unrelated text stays unknown", () => expect(classifyWindowText("socket hang up").layer).toBe("unknown"));
});

import { parseExecuteEvmResponse } from "../src/index.js";
describe("the chain's own revert data (real relayed transaction: Treasury.pay to a non-payee)", () => {
  const j = fx("treasury-revert");
  it("the transaction is code 0 yet carries a failure event", () => { expect(j.code).toBe(0); expect(j.events[0].type).toBe("abstractaccount_execution_failed"); });
  it("parses the EVM return data and VM error from the response", () => {
    const p = parseExecuteEvmResponse(j.data)!;
    expect(Buffer.from(p.ret).toString("hex")).toBe("cba226dd"); expect(p.vmError).toMatch(/execution reverted/);
  });
  it("classifies it as the treasury's NotInMandate, from the chain's data (not guessed)", () => {
    expect(classifyOutcome({ deliverCode: j.code, codespace: j.codespace, log: j.raw_log, events: j.events, data: j.data })).toMatchObject({ ok: false, layer: "treasury", code: "NotInMandate" });
  });
  it("no data means no parse, never a crash", () => { expect(parseExecuteEvmResponse(undefined)).toBeNull(); expect(parseExecuteEvmResponse("zz")).toBeNull(); });
});

describe("window and key-expiry messages (real text from the testnet, 2 Dec)", () => {
  const w = (r: string) => `failed to broadcast transaction: the EVM authorisation window for qor1rysc does not admit this transaction (remaining: ${r}; this transaction needs 15300 uqor): EVM authorisation window exhausted`;
  it("transaction count used up", () => expect(classifyWindowText(w("117 blocks, 0 transactions, 1984700 uqor"))).toMatchObject({ layer: "window", code: "window-txs-exhausted" }));
  it("value budget too small", () => expect(classifyWindowText(w("120 blocks, 5 transactions, 100 uqor"))).toMatchObject({ layer: "window", code: "window-value" }));
  it("duration over", () => expect(classifyWindowText(w("0 blocks, 5 transactions, 2000000 uqor"))).toMatchObject({ layer: "window", code: "window-expired" }));
  it("expired linked key (account layer, code 6)", () => expect(classifyOutcome({ deliverCode: 6, codespace: "abstractaccount", log: "failed to execute message; message index: 0: linked key has expired; re-link required: session key expired" })).toMatchObject({ ok: false, layer: "rule", code: "key-expired" }));
  it("per-transaction value over the rule", () => expect(classifyOutcome({ deliverCode: 0, events: [{ type: "abstractaccount_execution_failed", attributes: [{ key: "reason", value: "per-tx limit 1uqor exceeded (attempted 5): spending limit exceeded" }] }] })).toMatchObject({ ok: false, layer: "rule", code: "limit" }));
});
