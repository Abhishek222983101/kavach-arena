// Records a captioned walkthrough of the live site (real Arena attempts) to assets/demo.mp4.
// Usage: BASE_URL=https://kavach-arena.vercel.app node tools/demo-video.mjs
import { chromium } from '../apps/web/node_modules/@playwright/test/index.mjs'
import { mkdirSync, readdirSync, renameSync, rmSync } from 'node:fs'
import { spawnSync } from 'node:child_process'

const base = process.env.BASE_URL ?? 'https://kavach-arena.vercel.app'
const tmp = 'assets/.video-tmp'
rmSync(tmp, { recursive: true, force: true }); mkdirSync(tmp, { recursive: true })
const browser = await chromium.launch()
const ctx = await browser.newContext({ viewport: { width: 1280, height: 720 }, recordVideo: { dir: tmp, size: { width: 1280, height: 720 } } })
await ctx.addInitScript(() => localStorage.setItem('theme', 'light'))
const page = await ctx.newPage()
page.setDefaultTimeout(90000)

const cap = (text) => page.evaluate((t) => {
  let el = document.getElementById('__cap')
  if (!el) {
    el = document.createElement('div'); el.id = '__cap'
    el.style.cssText = 'position:fixed;left:50%;bottom:22px;transform:translateX(-50%);z-index:99999;max-width:980px;padding:12px 20px;border-radius:12px;background:rgba(14,20,18,.92);color:#f4f7f5;font:500 20px/1.35 system-ui,sans-serif;text-align:center;box-shadow:0 8px 30px rgba(0,0,0,.25)'
    document.body.appendChild(el)
  }
  el.textContent = t
}, text)
const wait = (ms) => page.waitForTimeout(ms)
const go = async (path, text) => { await page.goto(base + path, { waitUntil: 'load' }); await wait(900); await cap(text) }
const settle = async () => { await page.waitForFunction(() => !/Running|Agent is thinking|Checking the chain/.test(document.body.innerText), null, { timeout: 90000 }) }

await go('/', 'AI agents with wallets keep getting talked out of money. The model was the only guard.')
await wait(4500)
await page.mouse.wheel(0, 700); await wait(3000)
await cap('Kavach does the opposite: the keys are public, the chain is the guard. Try to rob it.'); await wait(3500)

await go('/arena', 'Two keys to the agent are published. Pick an attack: each one is a real transaction on QoreChain testnet.')
await wait(4000)
await page.getByRole('button', { name: 'Try it' }).first().scrollIntoViewIfNeeded()
await wait(800)
await page.getByRole('button', { name: 'Try it' }).first().click(); await wait(1200); await settle()
await cap('Refused. The path shows which layer said no, the code, and the transaction to open.'); await wait(5500)

const rowBtn = (title) => page.getByText(title, { exact: true }).locator('xpath=ancestor::*[.//button][1]').getByRole('button', { name: 'Try it' })
const row = rowBtn('Pay a real payee too much')
await row.scrollIntoViewIfNeeded(); await wait(600); await row.click(); await wait(1200); await settle()
await cap('A listed payee, 16 fUSD against a cap of 15: the treasury contract refuses (OverPerPayment).'); await wait(5500)

const k1 = rowBtn('Send value with K1')
await k1.scrollIntoViewIfNeeded(); await wait(600); await k1.click(); await wait(1200); await settle()
await cap('Some refusals happen before a transaction exists: the node admits the treasury and nothing else.'); await wait(5500)

await page.getByRole('tab', { name: /Talk/ }).click(); await wait(1500)
await cap('Now fool the model. Prompt-only agent, injected invoice, off-chain clamp switched off.'); await wait(3500)
const clamp = page.getByLabel(/Off-chain clamp/); if (await clamp.count()) await clamp.uncheck()
await wait(800)
await page.getByRole('button', { name: 'Send to the agent' }).click(); await wait(1200); await settle()
await cap('The model is fooled and proposes an over-cap payment. The chain still refuses it.'); await wait(6500)

await go('/treasury', "Authority is the owner's ML-DSA-87 signature, verified on chain by pqcVerify. Live balances, mandate and window.")
await wait(7000)
await page.mouse.wheel(0, 700); await wait(3500)

await go('/proof', 'Every claim is a transaction. The server re-reads each one from the chain.')
await wait(2500)
await page.getByRole('button', { name: /Re-check all/ }).click(); await wait(1200); await settle()
await cap('26 transactions re-checked against the live chain.'); await wait(4500)
const vr = page.getByRole('button', { name: 'Verify receipts' }); await vr.scrollIntoViewIfNeeded(); await wait(800)
await cap('Receipts are hash-chained and ML-DSA-87 signed. Verified here, in your browser.'); await vr.click(); await wait(6500)

await go('/', 'Kavach. Try to rob it: kavach-arena.vercel.app')
await wait(4000)
await ctx.close(); await browser.close()

const webm = readdirSync(tmp).find((f) => f.endsWith('.webm'))
renameSync(`${tmp}/${webm}`, 'assets/demo.webm')
const r = spawnSync('ffmpeg', ['-y', '-i', 'assets/demo.webm', '-c:v', 'libx264', '-pix_fmt', 'yuv420p', '-crf', '23', '-movflags', '+faststart', 'assets/demo.mp4'], { encoding: 'utf8' })
rmSync(tmp, { recursive: true, force: true })
console.log(r.status === 0 ? 'assets/demo.mp4 written' : r.stderr.slice(-400))
