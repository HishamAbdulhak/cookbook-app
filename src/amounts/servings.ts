import { fraction, readAmount, scaleAmount, type Amount } from './fraction'
import { numberWord, sizeNext } from './measure'

/** How much a recipe makes, such as "36 macarons" or "6–8 people". */
export type Servings = {
  /** The number the user changes. For a range, the higher one follows. */
  low: number
  amount: Amount
  before: string
  after: string
}

/** Any other word may hide a number ("serves four to 6") or mean something else ("ready in 30 minutes"). */
const beforeServings =
  /^\s*(?:(?:serves|makes|yields?|servings?|for|about|around|roughly|approx(?:imately|\.)?)\b[\s:.]*|[~≈]\s*)*/i

/** Returns null for servings that cannot be read safely. */
export function readServings(text: string): Servings | null {
  const before = beforeServings.exec(text)![0]
  const read = readAmount(text.slice(before.length))
  if (!read || !/^\.?(?:\s[^\p{N}]*)?$/u.test(read.rest)) return null
  if (sizeNext.test(read.rest) || numberWord.test(read.rest)) return null
  if (read.amount.isDecimal || read.amount.ends.some((end) => end.bottom !== 1)) return null
  return { low: read.amount.ends[0]!.top, amount: read.amount, before, after: read.rest }
}

/** Shows saved servings with the lower number changed to `low`. */
export function showServings(saved: Servings, low: number): string {
  requireServings(low)
  return saved.before + scaleAmount(saved.amount, fraction(low, saved.low)) + saved.after
}

export function requireServings(...numbers: number[]) {
  if (!numbers.every((number) => Number.isSafeInteger(number) && number > 0)) {
    throw new RangeError('Servings must be whole numbers above zero')
  }
}
