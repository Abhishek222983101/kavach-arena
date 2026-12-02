// Optional Telegram alerts. With TELEGRAM_BOT_TOKEN and TELEGRAM_CHAT_ID unset this does nothing (alerts still land in the `alerts` table).
export type Severity = "p0" | "p1" | "info";
export const formatAlert = (kind: string, severity: Severity, body: string) => `${severity === "p0" ? "P0" : severity === "p1" ? "P1" : "Info"} · Kavach · ${kind}\n${body.slice(0, 500)}`;

/** Returns true when Telegram accepted the message. Never throws: an alert failure must not break the sentinel. */
export async function sendTelegram(text: string, env: Record<string, string | undefined> = process.env, f: typeof fetch = fetch): Promise<boolean> {
  const token = env.TELEGRAM_BOT_TOKEN?.trim(), chat = env.TELEGRAM_CHAT_ID?.trim();
  if (!token || !chat) return false;
  try {
    const r = await f(`https://api.telegram.org/bot${token}/sendMessage`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ chat_id: chat, text, disable_web_page_preview: true }), signal: AbortSignal.timeout(8000) });
    return r.ok;
  } catch { return false; }
}
