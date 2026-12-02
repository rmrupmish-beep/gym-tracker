import { cp, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { expect, test } from '@playwright/test'
import { preview } from 'vite'

async function replaceInFile(path: string, from: RegExp | string, to: string) {
  const before = await readFile(path, 'utf8')
  const after = before.replace(from, to)
  expect(after, `nothing to replace in ${path}`).not.toBe(before)
  await writeFile(path, after)
}

test('a new version waits until the app is closed', async ({
  page,
  context,
}) => {
  const outDir = await mkdtemp(join(tmpdir(), 'gym-tracker-'))
  await cp('dist', outDir, { recursive: true })
  const server = await preview({
    build: { outDir },
    preview: { port: 0, host: 'localhost' },
  })
  const url = server.resolvedUrls!.local[0]

  try {
    await page.goto(url)
    await expect(page.getByText('Ready to use offline')).toBeVisible()
    await page.reload() // from now on the service worker controls the page
    await page.evaluate(() => {
      document.body.dataset.workout = 'in progress'
    })

    // Publish version 2 while the app is open.
    await replaceInFile(
      join(outDir, 'index.html'),
      '<title>Gym Tracker</title>',
      '<title>Version 2</title>',
    )
    await replaceInFile(
      join(outDir, 'sw.js'),
      /(url:"index\.html",revision:")[0-9a-f]+/,
      '$1version2',
    )
    await page.evaluate(async () => {
      await (await navigator.serviceWorker.ready).update()
    })

    // It downloads and then waits, leaving the open page alone.
    await expect
      .poll(() =>
        page.evaluate(async () => {
          const registration = await navigator.serviceWorker.ready
          return registration.waiting?.state
        }),
      )
      .toBe('installed')
    await expect(page.locator('body')).toHaveAttribute(
      'data-workout',
      'in progress',
    )
    await expect(page).toHaveTitle('Gym Tracker')

    // Closing and reopening the app switches to version 2.
    await page.close()
    await expect(async () => {
      const reopened = await context.newPage()
      try {
        await reopened.goto(url)
        await expect(reopened).toHaveTitle('Version 2', { timeout: 1000 })
      } finally {
        await reopened.close()
      }
    }).toPass({ timeout: 15_000 })
  } finally {
    await server.close()
    await rm(outDir, { recursive: true, force: true })
  }
})
