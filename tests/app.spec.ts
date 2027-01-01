import { expect, test } from '@playwright/test'
import { expectFitsWidth } from './fits-width'

test('opening the app shows its name and nothing else', async ({ page }) => {
  await page.goto('/')

  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Cookbook')
  await expect(page.locator('body')).toHaveText('Cookbook')
  await expect(page).toHaveTitle('Cookbook')
})

test('the page fits the width, upright or on its side', async ({ page }) => {
  await page.goto('/')
  const { width, height } = page.viewportSize()!

  for (const size of [
    { width, height },
    { width: height, height: width },
    { width: 320, height },
  ]) {
    await page.setViewportSize(size)
    await expect(page.getByRole('heading')).toBeVisible()
    await expectFitsWidth(page)
  }
})

test('with large text the name grows and still fits', async ({ page }) => {
  await page.goto('/')
  const name = page.getByRole('heading', { level: 1 })
  await expect(name).toHaveCSS('font-size', '29px')

  // Stands in for a large text size setting on the device.
  await page.addStyleTag({ content: 'html { font-size: 300% !important }' })

  await expect(name).toHaveCSS('font-size', '87px')
  await expectFitsWidth(page)
})

test('the font comes with the app, not from another site', async ({ page, baseURL }) => {
  const elsewhere: string[] = []
  await page.route(
    (url) => url.origin !== new URL(baseURL!).origin,
    (route) => {
      elsewhere.push(route.request().url())
      return route.abort()
    },
  )
  await page.goto('/')
  // Fonts are only asked for once there is text to draw in them.
  await expect(page.getByRole('heading')).toBeVisible()

  const loaded = await page.evaluate(async () => {
    await document.fonts.ready
    return [...document.fonts]
      .filter((font) => font.status === 'loaded')
      .map((font) => font.family.replaceAll('"', ''))
  })
  expect(loaded).toContain('Besley Variable')
  expect(elsewhere).toEqual([])
})

// Zoom stays on until text is shown to follow the device's text size setting.
test('pinch zoom is not switched off', async ({ page }) => {
  await page.goto('/')

  const viewport = await page.locator('meta[name=viewport]').getAttribute('content')
  expect(viewport).not.toMatch(/user-scalable|maximum-scale/)
})
