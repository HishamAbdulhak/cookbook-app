import { describe, expect, it } from 'vitest'
import { readServings, showServings } from './servings'

describe('servings', () => {
  it.each([
    ['36 macarons', 36, 72, '72 macarons'],
    ['6–8 people', 6, 9, '9–12 people'],
    ['6 - 8 people', 6, 3, '3 - 4 people'],
    ['6 to 8 people', 6, 12, '12 to 16 people'],
    ['6–8 people', 6, 7, '7–9⅓ people'],
    ['Serves 4', 4, 5, 'Serves 5'],
    ['4', 4, 2, '2'],
    ['Serves 4.', 4, 6, 'Serves 6.'],
    ['Makes about 12 rolls', 12, 24, 'Makes about 24 rolls'],
    ['Servings: 4', 4, 6, 'Servings: 6'],
  ])('reads "%s" as %d and shows it for %d as "%s"', (text, low, chosen, shown) => {
    const servings = readServings(text)
    expect(servings?.low).toBe(low)
    expect(showServings(servings!, chosen)).toBe(shown)
  })

  it.each([
    '', 'a crowd', 'Serves four', '0 people', '8-6 people', '1,000 sweets', '2.5 people', '1½ loaves', '4-inch cake',
    '20 cm cake', '1 9-inch cake', '1 loaf (12 slices)', '4 or 5 people', '4+ people', '6-8-10 people',
    'Serves four to 6', 'Serves 4 to six', 'Makes one 2 lb loaf', '2 lb loaf', 'Ready in 30 minutes', '30 minutes',
  ])('does not guess at "%s"', (text) => {
    expect(readServings(text)).toBeNull()
  })

  it.each([0, 1.5, NaN])('refuses %d as the chosen servings', (chosen) => {
    expect(() => showServings(readServings('6–8 people')!, chosen)).toThrow(RangeError)
  })
})
