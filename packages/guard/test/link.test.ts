import { describe, it, expect } from "vitest";
import { link, payRule, PAY_SELECTOR } from "../src/index.js";

describe("link helper", () => {
  const treasury = "0xeeea8b99f77e8c516dad68e352db522486516ae6";
  it("pay selector", () => expect(PAY_SELECTOR).toBe("0x3175f252"));
  it("rule allows only Treasury.pay, checksummed", () => {
    const r = payRule(treasury);
    expect(r.allowedEvmCalls).toEqual(["0xEeea8B99f77e8c516DAd68e352DB522486516ae6/0x3175f252"]);
    expect(r).toMatchObject({ enabled: true, perTxLimit: "1", dailyLimit: "1", allowedDenoms: ["uqor"] });
  });
  it("builds the rule and the registration messages", () => {
    const msgs = link({ chainId: "qorechain-diana", account: "qor1fzzuftqj0ss43c2d33htwgcl33qque7yzjw99c", k2Seed: new Uint8Array(32).fill(3), treasury, expiryUnix: 2_000_000_000 });
    expect(msgs).toHaveLength(2);
    expect(msgs.map((m: any) => m.typeUrl).join()).toMatch(/UpdateSpendingRules.*RegisterAuthenticator|RegisterAuthenticator.*UpdateSpendingRules/);
  });
});
