// Renews the agent account's scoped EVM window (same scope as the original: treasury only, 200 txs, 20 QOR of fees, 17,280 blocks, about 28 h).
// A window lasts at most 17,280 blocks, so this must run at least once a day while judging is open. It only renews when fewer than THRESHOLD blocks remain.
//   pnpm renew-window            (needs .secrets/agent.mnemonic locally; the key is never on the web server)
import fs from "node:fs";
import { getAddress, type Address } from "viem";
import { loadAccount, openWindow, windowRecord } from "@kavach/core";

const THRESHOLD = BigInt(process.env.THRESHOLD ?? 9000);
const treasury = getAddress(JSON.parse(fs.readFileSync("deployments/diana.json", "utf8")).treasury) as Address;
const agent = await loadAccount("agent");
const now = async () => { const w: any = await windowRecord(agent.address); return w; };
const w0: any = await now();
const tip = BigInt((await (await fetch((process.env.REST_URL ?? "https://api-testnet.qore.host") + "/cosmos/base/tendermint/v1beta1/blocks/latest")).json()).block.header.height);
const left = w0.found ? BigInt(w0.expiry_height) - tip : 0n;
console.log(`window: found=${w0.found} blocks left=${left} (about ${Number(left) * 6 / 3600 | 0} h), threshold=${THRESHOLD}`);
if (left >= THRESHOLD) { console.log("no renewal needed"); process.exit(0); }
const r = await openWindow(agent, { blocks: 17280n, maxTxs: 200n, maxValueUqor: 20_000_000n, allowedTargets: [treasury] });
const w1: any = await now();
const after = BigInt(w1.expiry_height) - tip;
console.log(`renewed: code ${r.deliverCode}, tx ${r.hash}, now ${after} blocks (about ${Number(after) * 6 / 3600 | 0} h)`);
process.exit(r.deliverCode === 0 && after > left ? 0 : 1);
