import { expect, it } from 'vitest'
import { scaleLine } from './scale-line'

// Scales thousands of generated lines and checks each shown amount with ordinary
// decimal arithmetic, which shares no code with the exact fractions it checks.

const characters: Record<string, number> = {
  '½': 1 / 2, '⅓': 1 / 3, '⅔': 2 / 3, '¼': 1 / 4, '¾': 3 / 4, '⅕': 1 / 5, '⅖': 2 / 5, '⅗': 3 / 5, '⅘': 4 / 5,
  '⅙': 1 / 6, '⅚': 5 / 6, '⅛': 1 / 8, '⅜': 3 / 8, '⅝': 5 / 8, '⅞': 7 / 8,
}
const teaspoons: Record<string, number> = { cup: 48, cups: 48, tbsp: 3, tsp: 1 }

/** Reads "1 2/7" or "2½". */
function valueOf(shown: string): number {
  const last = shown.at(-1)!
  if (last in characters) return Number(shown.slice(0, -1)) + characters[last]!
  return shown.split(' ').reduce((sum, part) => {
    const [top, bottom = '1'] = part.split('/')
    return sum + Number(top) / Number(bottom)
  }, 0)
}

/** Reads "1 cup + 2 tbsp" as a number of `unit`. */
function amountIn(unit: string, shown: string): number {
  const size = (name: string) => teaspoons[name] ?? 1
  return shown.split(' + ').reduce((sum, part) => {
    const [, number, name] = /^(.+) ([a-z]+)$/.exec(part)!
    return sum + (valueOf(number!) * size(name!)) / size(unit)
  }, 0)
}

const wholes = [0, 1, 2, 3, 7]
const parts: [string, number][] = [
  ['', 0], ['1/2', 1 / 2], ['1/3', 1 / 3], ['2/3', 2 / 3], ['1/4', 1 / 4],
  ['3/4', 3 / 4], ['1/8', 1 / 8], ['3/8', 3 / 8], ['½', 1 / 2], ['⅔', 2 / 3],
]
const amounts = wholes
  .flatMap((whole) => parts.map(([text, value]) => ({ text: `${whole || ''} ${text}`.trim(), value: whole + value })))
  .filter(({ value }) => value > 0)
const servings = Array.from({ length: 12 }, (_, index) => index + 1)

it.each(['cup', 'tbsp', 'tsp', 'g', 'ml', 'eggs'])('shows the right number of %s for every change in servings', (unit) => {
  const wrong: string[] = []
  let scaled = 0
  let total = 0
  for (const { text, value } of amounts) {
    for (const from of servings) {
      for (const to of servings.filter((each) => each !== from)) {
        total += 1
        const result = scaleLine(`${text} ${unit}`, { from, to })
        if (result.status !== 'scaled') continue
        scaled += 1
        const isRounded = result.text.startsWith('≈')
        const error = Math.abs(amountIn(unit, result.text.replace('≈', '')) - (value * to) / from)
        // The widest gap between two kitchen fractions is a quarter, so rounding moves an amount by an eighth at most.
        const allowed = unit === 'g' ? 0.5 : isRounded ? 1 / 8 : 0
        if (error > allowed + 1e-9) wrong.push(`${text} ${unit}, ${from} to ${to}: ${result.text}`)
      }
    }
  }
  expect(wrong).toEqual([])
  // Refusing every line would also show nothing wrong. Many gram amounts here are too small to round, such as ⅛ g.
  expect(scaled / total).toBeGreaterThan(0.6)
})
