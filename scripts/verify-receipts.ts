import { verifyChain } from "@kavach/guard";
const r: any = await fetch((process.env.API ?? "http://localhost:3217") + "/api/receipts").then((x) => x.json());
const pk = Uint8Array.from(Buffer.from(r.receiptPublicKey, "hex"));
console.log("receipts:", r.items.length, "| chain check:", JSON.stringify(verifyChain(r.items, pk)));
for (const i of r.items) console.log(" #" + i.seq, i.entry.model, i.entry.outcome, "tx", String(i.entry.tx).slice(0, 12), "| promptMode", i.entry.promptMode, "| fooled", i.entry.fooled);
