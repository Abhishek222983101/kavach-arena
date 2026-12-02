export const maxDuration = 60;
import { route } from "@/server/route";
import { treasurer } from "@/server/ops";
const handler = route({ cron: true }, () => treasurer());
export const POST = handler;
// Vercel Cron calls with GET and sends `Authorization: Bearer $CRON_SECRET`.
export const GET = handler;
