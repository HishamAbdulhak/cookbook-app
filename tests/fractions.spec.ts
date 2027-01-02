import { expect, test, type Page } from '@playwright/test'

const fractions = [...'¼½¾⅐⅑⅒⅓⅔⅕⅖⅗⅘⅙⅚⅛⅜⅝⅞']
const otherText = 'Flour 250 g, 1/2 cup'

/** Draws each text in each font list and returns the widths, which tell the fonts apart. */
async function measure(page: Page, style: string, texts: string[], fonts: string[]) {
  return page.evaluate(
    async ({ style, texts, fonts }) => {
      const widths: number[][] = []
      for (const text of texts) {
        const row: number[] = []
        for (const font of fonts) {
          const span = document.createElement('span')
          span.textContent = text
          span.style.cssText = `position:absolute;white-space:pre;font:${style} 200px ${font}`
          document.body.append(span)
          await document.fonts.load(`${style} 200px ${getComputedStyle(span).fontFamily}`, text)
          row.push(span.getBoundingClientRect().width)
          span.remove()
        }
        widths.push(row)
      }
      return widths
    },
    { style, texts, fonts },
  )
}

for (const style of ['normal 400', 'normal 800', 'italic 400']) {
  test(`fractions are drawn in Noto Serif and other text in Besley, ${style}`, async ({ page }) => {
    await page.goto('/')
    await expect(page.getByRole('heading')).toBeVisible()

    const drawn = await measure(page, style, fractions, [
      'var(--font)',
      '"Noto Serif Fractions", monospace',
      'monospace',
    ])
    for (const [index, [app, noto, missing]] of drawn.entries()) {
      expect(noto, `${fractions[index]} is in the fraction font`).not.toBeCloseTo(missing!, 1)
      expect(app, `${fractions[index]} in the app`).toBeCloseTo(noto!, 0)
    }

    const [[app, besley, missing]] = (await measure(page, style, [otherText], [
      'var(--font)',
      '"Besley Variable", monospace',
      '"Noto Serif Fractions", monospace',
    ])) as [number[]]
    expect(app).toBeCloseTo(besley!, 0)
    expect(besley).not.toBeCloseTo(missing!, 1)
  })
}

test('the fraction font comes with the app, with its licence', async ({ page, baseURL }) => {
  const elsewhere: string[] = []
  await page.route(
    (url) => url.origin !== new URL(baseURL!).origin,
    (route) => {
      elsewhere.push(route.request().url())
      return route.abort()
    },
  )
  await page.goto('/')
  await expect(page.getByRole('heading')).toBeVisible()

  const loaded = await page.evaluate(async (text) => {
    const span = document.createElement('span')
    span.textContent = text
    document.body.append(span)
    await document.fonts.load(`16px ${getComputedStyle(span).fontFamily}`, text)
    return [...document.fonts]
      .filter((font) => font.status === 'loaded')
      .map((font) => font.family.replaceAll('"', ''))
  }, fractions.join(''))

  expect(loaded).toContain('Noto Serif Fractions')
  expect(elsewhere).toEqual([])
  const licence = await page.request.get('/licences/NotoSerif-OFL.txt')
  expect(await licence.text()).toContain('SIL OPEN FONT LICENSE')
})
