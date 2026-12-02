// Turns public/icon.svg into the PNG icons. Run with: npm run icons
import { readFile } from 'node:fs/promises'
import { chromium } from '@playwright/test'

const svg = await readFile('public/icon.svg', 'utf8')
// The dumbbell sits inside the maskable "safe zone", so one drawing fits all.
const icons = {
  'icon-192.png': 192,
  'icon-512.png': 512,
  'icon-maskable-512.png': 512,
  'apple-touch-icon.png': 180,
}

const browser = await chromium.launch()
for (const [name, size] of Object.entries(icons)) {
  const page = await browser.newPage({
    viewport: { width: size, height: size },
  })
  await page.setContent(
    `<style>body{margin:0}svg{display:block;width:100vw;height:100vh}</style>${svg}`,
  )
  await page.screenshot({ path: `public/${name}` })
  await page.close()
}
await browser.close()
