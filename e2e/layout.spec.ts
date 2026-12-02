import { expect, test } from '@playwright/test'

test('is dark and may draw behind the notch', async ({ page }) => {
  await page.goto('./')
  await expect(page.locator('html')).toHaveCSS(
    'background-color',
    'rgb(11, 13, 16)',
  )
  await expect(page.locator('meta[name="viewport"]')).toHaveAttribute(
    'content',
    /viewport-fit=cover/,
  )
})

test('keeps content clear of the notch and home indicator', async ({
  page,
  browserName,
}) => {
  test.skip(browserName !== 'chromium', 'Only Chromium can simulate a notch')
  const notch = 47
  const homeIndicator = 34
  const devtools = await page.context().newCDPSession(page)
  await devtools.send('Emulation.setSafeAreaInsetsOverride', {
    insets: { top: notch, bottom: homeIndicator },
  })
  await page.goto('./')

  // Content needs its normal 24px of space on top of the safe area.
  const heading = await page.getByRole('heading').boundingBox()
  expect(heading!.y).toBeGreaterThanOrEqual(notch + 24)
  const status = await page.getByRole('status').boundingBox()
  expect(status!.y + status!.height).toBeLessThanOrEqual(
    844 - homeIndicator - 24 + 1, // +1 for rounding
  )
})
