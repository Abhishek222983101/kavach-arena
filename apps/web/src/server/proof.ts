// What the Proof page shows: requirement -> evidence, generated from evidence/*.json by scripts/proof.ts (P6.5) and bundled at build time.
import proof from "@/data/proof.json";
export const proofSummary = async () => proof;
