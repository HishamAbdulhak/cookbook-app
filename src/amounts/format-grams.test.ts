import { describe, expect, it } from 'vitest'
import { formatGrams } from './format-grams'

describe('grams', () => {
  it.each([
    [260, '260 g'],
    [187.5, '188 g'],
    [62.4, '62 g'],
  ])('shows %d g as a whole number', (grams, shown) => {
    expect(formatGrams(grams)).toBe(shown)
  })
})
