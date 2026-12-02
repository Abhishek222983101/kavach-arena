export const maxDuration = 60;
import { route } from "@/server/route";
import { treasurer } from "@/server/ops";
export const POST = route({ cron: true }, () => treasurer());
