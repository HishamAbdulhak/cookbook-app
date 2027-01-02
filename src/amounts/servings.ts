import { fraction, readAmount, requireServings, scaleAmount, type Amount } from './fraction'
import { lengthNext } from './measure'

/** How much a recipe makes, such as "36 macarons" or "6–8 people". */
export type Servings = {
  /** The number the user changes. For a range, the higher one follows. */
  low: number
  amount: Amount
  before: string
  after: string
}

/** Returns null for servings that cannot be read safely. */
export function readServings(text: string): Servings | null {
  const before = /^[\p{L}\s:]*/u.exec(text)![0]
  const read = readAmount(text.slice(before.length))
  if (!read || !/^(?:\s[^\p{N}]*)?$/u.test(read.rest) || lengthNext.test(read.rest)) return null
  if (read.amount.isDecimal || read.amount.ends.some((end) => end.bottom !== 1)) return null
  return { low: read.amount.ends[0]!.top, amount: read.amount, before, after: read.rest }
}

/** Shows saved servings with the lower number changed to `low`. */
export function showServings(saved: Servings, low: number): string {
  requireServings(low)
  return saved.before + scaleAmount(saved.amount, fraction(low, saved.low)) + saved.after
}
