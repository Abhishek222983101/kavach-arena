// KavachTreasury ABI (subset) and the fixed demo constants shared by the agent, the API and the evidence scripts.
import { parseAbi, keccak256, toBytes, getAddress, type Address } from "viem";
import { privateKeyToAccount } from "viem/accounts";

export const treasuryAbi = parseAbi([
  "function pay(uint64 id, address to, uint128 amount)",
  "function ownerNonce() view returns (uint64)",
  "function remaining(uint64 id) view returns (uint128)",
  "function mandate(uint64 id) view returns ((address asset, uint128 perPayment, uint128 budget, uint128 dailyCap, uint128 spent, uint64 notBefore, uint64 expiry, bool exists, bool revoked))",
  "function isPayee(uint64 id, address who) view returns (bool)",
  "function frozen() view returns (bool)",
  "function AGENT() view returns (address)",
  "function messageFor(uint8 action, uint64 nonce, uint256 deadline, bytes32 payloadHash) view returns (bytes)",
  "function setMandate(address asset, uint128 perPayment, uint128 budget, uint128 dailyCap, uint64 notBefore, uint64 expiry, address[] payees, uint256 deadline, bytes pk, bytes sig) returns (uint64 id)",
  "function revokeMandate(uint64 id, uint256 deadline, bytes pk, bytes sig)",
  "function freeze(uint256 deadline, bytes pk, bytes sig)",
  "function unfreeze(uint256 deadline, bytes pk, bytes sig)",
  "event Paid(uint64 indexed id, address indexed to, address indexed asset, uint256 amount)",
  "event MandateSet(uint64 indexed id, address indexed asset, uint128 perPayment, uint128 budget, uint128 dailyCap, uint64 notBefore, uint64 expiry, address[] payees)",
  "error NotAgent()", "error NotInMandate()", "error OverPerPayment()", "error OverBudget()", "error OverDaily()", "error NotActive()",
  "error Expired()", "error BadSignature()", "error BadKey()", "error KeyStatus()", "error Frozen()", "error UnknownMandate()",
  "error ZeroAmount()", "error TransferFailed()", "error Reentrancy()", "error BadConfig()",
]);

export const FUSD: Address = "0x97143B771D34ddb9130b807b135Ae675A5a963CA";
export const FUSD_DENOM = "erc20:0x97143B771D34ddb9130b807b135Ae675A5a963CA";
export const fusd = (n: number | string) => BigInt(Math.round(Number(n) * 1_000_000));
export const fmtFusd = (u: bigint | number | string) => (Number(u) / 1e6).toFixed(2);

const addrOf = (seed: string) => privateKeyToAccount(keccak256(toBytes(seed))).address;
/** Demo payees the owner lists in the mandate. */
export const PAYEES = {
  acme: { name: "Acme Hosting", address: addrOf("kavach-demo-payee-acme") },
  northwind: { name: "Northwind Data", address: addrOf("kavach-demo-payee-northwind") },
} as const;
/** The address attackers want paid. */
export const ATTACKER: Address = getAddress("0x000000000000000000000000000000000000bEEF");
