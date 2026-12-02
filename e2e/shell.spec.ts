import { expect, test } from '@playwright/test'
import { preview } from 'vite'

test('opens cleanly and fits the screen', async ({ page }) => {
  const errors: string[] = []
  page.on('console', (message) => {
    if (message.type() === 'error') errors.push(message.text())
  })
  page.on('pageerror', (error) => errors.push(error.message))

  await page.goto('./')
  await expect(page.getByRole('heading', { name: 'Gym Tracker' })).toBeVisible()
  await expect(page.getByText('Ready to use offline')).toBeVisible()

  const overflow = await page.evaluate(() => ({
    x: document.documentElement.scrollWidth - window.innerWidth,
    y: document.documentElement.scrollHeight - window.innerHeight,
  }))
  expect(overflow).toEqual({ x: 0, y: 0 })
  expect(errors).toEqual([])
})

test('can be installed to the Home Screen', async ({ page, request }) => {
  await page.goto('./')

  const manifestUrl = await page
    .locator('link[rel="manifest"]')
    .evaluate((link: HTMLLinkElement) => link.href)
  const response = await request.get(manifestUrl)
  expect(response.ok()).toBe(true)
  const manifest = await response.json()
  expect(manifest).toMatchObject({
    name: 'Gym Tracker',
    display: 'standalone',
    start_url: '/gym-tracker/',
    scope: '/gym-tracker/',
  })

  const touchIconUrl = await page
    .locator('link[rel="apple-touch-icon"]')
    .evaluate((link: HTMLLinkElement) => link.href)
  const iconUrls = manifest.icons.map(
    (icon: { src: string }) => new URL(icon.src, manifestUrl).href,
  )
  expect(iconUrls).toHaveLength(3)
  for (const url of [touchIconUrl, ...iconUrls]) {
    const icon = await request.get(url)
    expect(icon.ok(), url).toBe(true)
    expect(icon.headers()['content-type'], url).toContain('image/png')
  }
})

test('opens with no server at all once it is cached', async ({ page }) => {
  // This test gets its own server, so it can really shut it down.
  const server = await preview({ preview: { port: 0, host: 'localhost' } })
  const url = server.resolvedUrls!.local[0]
  let closed = false
  const close = async () => {
    if (closed) return
    closed = true
    await server.close()
  }

  try {
    await page.goto(url)
    await expect(page.getByText('Ready to use offline')).toBeVisible()

    await close()
    await expect(fetch(url)).rejects.toThrow()

    await page.reload()
    await expect(
      page.getByRole('heading', { name: 'Gym Tracker' }),
    ).toBeVisible()
    await expect(page.getByText('Ready to use offline')).toBeVisible()
  } finally {
    await close()
  }
})
