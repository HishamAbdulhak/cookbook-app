import { expect, type Page } from '@playwright/test'

/**
 * Every screen must fit the width and scroll only up and down.
 * Checking each box and line of text as well as the scroll width means that
 * content which is merely clipped still fails.
 */
export async function expectFitsWidth(page: Page) {
  const { scrollsSideways, outside } = await page.evaluate(() => {
    const root = document.documentElement
    const width = root.clientWidth
    const outside: string[] = []
    const check = (box: DOMRect, what: string) => {
      if (box.width > 0 && (box.left < -0.5 || box.right > width + 0.5)) outside.push(what)
    }
    for (const element of document.body.querySelectorAll('*')) {
      check(element.getBoundingClientRect(), element.outerHTML.slice(0, 80))
    }
    const texts = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT)
    for (let node = texts.nextNode(); node; node = texts.nextNode()) {
      const range = document.createRange()
      range.selectNodeContents(node)
      for (const box of range.getClientRects()) check(box, `text: ${node.textContent}`)
    }
    return { scrollsSideways: root.scrollWidth > width, outside }
  })
  expect(outside, 'content reaching past the sides of the screen').toEqual([])
  expect(scrollsSideways, 'the page scrolls sideways').toBe(false)
}
