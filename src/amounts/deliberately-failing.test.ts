import { expect, it } from 'vitest'
import { formatGrams } from './format-grams'

// Wrong on purpose, to show that a pull request with a failing test is marked as failing.
it('is expected to fail', () => {
  expect(formatGrams(187.5)).toBe('187.5 g')
})
