import { route } from "@/server/route";
import { proofSummary } from "@/server/proof";
export const GET = route({}, () => proofSummary());
