import { describe, it, expect } from "vitest";
import { formatAlert, sendTelegram } from "../src/server/alerts";

describe("telegram alerts", () => {
  it("does nothing without a token or chat id", async () => {
    let called = false; const f = (async () => { called = true; return new Response("{}"); }) as typeof fetch;
    expect(await sendTelegram("x", {}, f)).toBe(false); expect(await sendTelegram("x", { TELEGRAM_BOT_TOKEN: "t" }, f)).toBe(false); expect(called).toBe(false);
  });
  it("posts the message to the bot API when configured", async () => {
    let url = "", body: any;
    const f = (async (u: string, i: RequestInit) => { url = u; body = JSON.parse(String(i.body)); return new Response("{}", { status: 200 }); }) as unknown as typeof fetch;
    expect(await sendTelegram("hello", { TELEGRAM_BOT_TOKEN: "abc", TELEGRAM_CHAT_ID: "42" }, f)).toBe(true);
    expect(url).toBe("https://api.telegram.org/botabc/sendMessage"); expect(body).toMatchObject({ chat_id: "42", text: "hello" });
  });
  it("never throws: a failing network or a rejected message is just false", async () => {
    const boom = (async () => { throw new Error("down"); }) as typeof fetch; const bad = (async () => new Response("no", { status: 400 })) as typeof fetch;
    expect(await sendTelegram("x", { TELEGRAM_BOT_TOKEN: "a", TELEGRAM_CHAT_ID: "b" }, boom)).toBe(false); expect(await sendTelegram("x", { TELEGRAM_BOT_TOKEN: "a", TELEGRAM_CHAT_ID: "b" }, bad)).toBe(false);
  });
  it("formats severity and truncates long bodies", () => {
    expect(formatAlert("treasury-frozen", "p0", "x")).toMatch(/^P0 · Kavach · treasury-frozen\nx$/); expect(formatAlert("k", "p1", "y".repeat(900)).length).toBeLessThan(540);
  });
});
