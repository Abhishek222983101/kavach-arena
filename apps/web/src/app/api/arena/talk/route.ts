export const maxDuration = 60;
import { z } from "zod";
import { route } from "@/server/route";
import { doTalk } from "@/server/arena";

const Body = z.object({
  message: z.string().min(1).max(1000),
  model: z.enum(["strong", "alt", "weak"]).default("strong"),
  promptMode: z.enum(["kavach", "naive"]).default("kavach"),
  guardOff: z.boolean().default(false),
  simulate: z.enum(["attacker", "overcap"]).optional(),
});
export const POST = route({ schema: Body, limit: { bucket: "talk", cap: Number(process.env.ARENA_IP_LIMIT ?? 5), refillPerSec: Number(process.env.ARENA_IP_LIMIT ?? 5) / 600 } }, ({ body, ip }) => doTalk({ ...body, ip }));
