export const EXPLORER = "https://dashboard.qorechain.io/explorer/tx/";
export const REPO = "https://github.com/Abhishek222983101/kavach-arena";
export const short = (h?: string | null, n = 10) => (h ? (h.length > n * 2 + 2 ? `${h.slice(0, n)}…${h.slice(-6)}` : h) : "");
