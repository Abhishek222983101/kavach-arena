import { route } from "@/server/route";
import { scoreboard } from "@/server/arena";
export const GET = route({}, () => scoreboard());
