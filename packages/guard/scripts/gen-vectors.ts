// Writes contracts/test/vectors/mandate.json: fixed inputs and the exact bytes the owner signs. TypeScript and Solidity tests must both reproduce it.
import fs from "node:fs";
import path from "node:path";
import { bytesToHex, type Address } from "viem";
import { mandatePayloadHash, signedData, signedBytes, ACTION } from "../src/mandate.js";

const treasury = "0x1111111111111111111111111111111111111111" as Address;
const mandate = {
  asset: "0x97143B771D34ddb9130b807b135Ae675A5a963CA" as Address, perPayment: 15_000_000n, budget: 30_000_000n, dailyCap: 30_000_000n,
  notBefore: 1_800_000_000n, expiry: 1_800_086_400n,
  payees: ["0x0000000000000000000000000000000000000b0b", "0x00000000000000000000000000000000000ca201"] as Address[],
};
const args = { treasury, action: ACTION.SET_MANDATE, nonce: 7n, deadline: 1_800_003_600n, payload: mandatePayloadHash(mandate) };
const out = { treasury, evmChainId: 9800, action: args.action, nonce: 7, deadline: 1_800_003_600, payload: args.payload, signedDataHex: bytesToHex(signedData(args)), signedBytesHex: bytesToHex(signedBytes(signedData(args))) };
const p = path.resolve("../../contracts/test/vectors/mandate.json");
fs.mkdirSync(path.dirname(p), { recursive: true });
fs.writeFileSync(p, JSON.stringify(out, null, 2) + "\n");
console.log("wrote", p, out.signedBytesHex.length / 2 - 1, "bytes");
