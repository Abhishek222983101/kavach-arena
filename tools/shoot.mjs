// Usage: BASE_URL=http://localhost:3217 node tools/shoot.mjs <outDir> <route,...> [light,dark] [desktop,mobile] [--viewport]
import { chromium } from '../apps/web/node_modules/@playwright/test/index.mjs'
import { mkdirSync } from 'node:fs'
const [, , out = 'docs/screens/tmp', routesArg = '/', modesArg = 'light', sizesArg = 'desktop,mobile', ...flags] = process.argv
const base = process.env.BASE_URL ?? 'http://localhost:3217'
const viewportOnly = flags.includes('--viewport')
mkdirSync(out, { recursive: true })
const sizes = { desktop: { width: 1280, height: 900 }, mobile: { width: 390, height: 844 } }
const browser = await chromium.launch()
for (const name of sizesArg.split(',')) {
  for (const mode of modesArg.split(',')) {
    const ctx = await browser.newContext({ viewport: sizes[name], deviceScaleFactor: 1, reducedMotion: 'reduce' })
    await ctx.addInitScript((m) => localStorage.setItem('theme', m), mode)
    const page = await ctx.newPage()
    for (const r of routesArg.split(',')) {
      await page.goto(base + r, { waitUntil: 'load', timeout: 90000 })
      await page.waitForTimeout(1800)
      const slug = r === '/' ? 'home' : r.replace(/^\//, '').replace(/[/?=]/g, '_')
      await page.screenshot({ path: `${out}/${slug}-${mode}-${name}.png`, fullPage: !viewportOnly })
    }
    await ctx.close()
  }
}
await browser.close()
console.log('screens in', out)
