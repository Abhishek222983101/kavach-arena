import { route } from "@/server/route";
import { sentinel } from "@/server/ops";
export const POST = route({ cron: true }, () => sentinel());
