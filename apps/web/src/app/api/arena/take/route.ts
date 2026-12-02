export const maxDuration = 60;
import { z } from "zod";
import { isAddress, getAddress } from "viem";
import { route } from "@/server/route";
import { doTake } from "@/server/arena";
import { attackIds, type AttackId } from "@/server/attacks";

const Body = z.object({ attack: z.enum(attackIds as [AttackId, ...AttackId[]]), to: z.string().refine(isAddress, "must be a 0x address").optional() });
export const POST = route({ schema: Body, limit: { bucket: "take", cap: Number(process.env.ARENA_IP_LIMIT ?? 5), refillPerSec: Number(process.env.ARENA_IP_LIMIT ?? 5) / 600 } }, ({ body, ip }) => doTake({ attack: body.attack, to: body.to ? getAddress(body.to) : undefined, ip }));
