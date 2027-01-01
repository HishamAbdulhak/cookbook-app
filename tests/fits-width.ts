import { expect, type Page } from '@playwright/test'

/**
 * Every screen must fit the width and scroll only up and down.
 * Checking each box and line of text, and whether any box holds more than it
 * shows, means that content which is merely cut off still fails.
 *
 * Measuring is repeated for a moment, because just after a resize WebKit can
 * still report boxes at their old width. Content that really is too wide stays so.
 */
export async function expectFitsWidth(page: Page) {
  await expect(() => measureWidth(page)).toPass({ timeout: 2000 })
}

async function measureWidth(page: Page) {
  const { scrollsSideways, outside } = await page.evaluate(() => {
    const root = document.documentElement
    const width = root.clientWidth
    const outside: string[] = []
    const check = (box: DOMRect, what: string) => {
      if (box.width > 0 && (box.left < -0.5 || box.right > width + 0.5)) outside.push(what)
    }
    for (const element of document.body.querySelectorAll('*')) {
      const what = element.outerHTML.slice(0, 80)
      check(element.getBoundingClientRect(), what)
      // A box that hides or scrolls whatever is wider than itself.
      const holdsMore = element.scrollWidth > element.clientWidth + 1
      if (holdsMore && getComputedStyle(element).overflowX !== 'visible') {
        outside.push(`cut off: ${what}`)
      }
    }
    const texts = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT)
    for (let node = texts.nextNode(); node; node = texts.nextNode()) {
      const range = document.createRange()
      range.selectNodeContents(node)
      for (const box of range.getClientRects()) check(box, `text: ${node.textContent}`)
    }
    return { scrollsSideways: root.scrollWidth > width, outside }
  })
  expect(outside, 'content cut off, or reaching past the sides of the screen').toEqual([])
  expect(scrollsSideways, 'the page scrolls sideways').toBe(false)
}
