export const maxDuration = 60;
import { route } from "@/server/route";
import { sentinel } from "@/server/ops";
const handler = route({ cron: true }, () => sentinel());
export const POST = handler;
// Vercel Cron calls with GET and sends `Authorization: Bearer $CRON_SECRET`.
export const GET = handler;
