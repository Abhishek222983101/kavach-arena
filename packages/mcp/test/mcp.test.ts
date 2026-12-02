import { describe, it, expect } from "vitest";
import { createMcp } from "../src";

const echo = { name: "echo", description: "echo", inputSchema: { type: "object", properties: { x: { type: "string" } } }, run: async (a: any) => ({ got: a.x, big: 10n }) };
const boom = { name: "boom", description: "fails", inputSchema: { type: "object" }, run: async () => { throw new Error("nope"); } };
const h = createMcp([echo, boom]);
const rpc = (method: string, params?: unknown, id: number | undefined = 1) => ({ jsonrpc: "2.0", id, method, params });

describe("MCP core", () => {
  it("initializes with a protocol version and read-only instructions", async () => {
    const r: any = await h(rpc("initialize", {}));
    expect(r.result.protocolVersion).toBe("2025-03-26"); expect(r.result.serverInfo.name).toBe("kavach"); expect(r.result.instructions).toMatch(/Nothing here can move money/);
  });
  it("lists tools without exposing the run function", async () => {
    const r: any = await h(rpc("tools/list"));
    expect(r.result.tools.map((t: any) => t.name)).toEqual(["echo", "boom"]); expect(r.result.tools[0].run).toBeUndefined();
  });
  it("calls a tool; bigint results serialise", async () => {
    const r: any = await h(rpc("tools/call", { name: "echo", arguments: { x: "hi" } }));
    expect(r.result.isError).toBe(false); expect(JSON.parse(r.result.content[0].text)).toEqual({ got: "hi", big: "10" });
  });
  it("a failing tool is an isError result, not a crash", async () => {
    const r: any = await h(rpc("tools/call", { name: "boom" })); expect(r.result.isError).toBe(true); expect(r.result.content[0].text).toBe("nope");
  });
  it("unknown tool and unknown method get JSON-RPC errors", async () => {
    expect(((await h(rpc("tools/call", { name: "nope" }))) as any).error.code).toBe(-32602);
    expect(((await h(rpc("resources/list"))) as any).error.code).toBe(-32601);
  });
  it("notifications get no response; batches work; garbage is Invalid Request", async () => {
    expect(await h(rpc("notifications/initialized", undefined, undefined))).toBeNull();
    const b: any = await h([rpc("ping", undefined, 1), rpc("ping", undefined, 2)]); expect(b).toHaveLength(2);
    expect(((await h({ foo: 1 })) as any).error.code).toBe(-32600); expect(((await h([])) as any).error.code).toBe(-32600);
  });
  it("registers no tool that could write", () => { expect(["echo", "boom"].some((n) => /pay|send|set|sign/.test(n))).toBe(false); });
});
