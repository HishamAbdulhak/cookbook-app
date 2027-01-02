/** An exact number, so that thirds never turn into 0.333. */
export type Fraction = { top: number; bottom: number }

export function fraction(top: number, bottom = 1): Fraction {
  let [a, b] = [top, bottom]
  while (b) [a, b] = [b, a % b]
  return { top: top / a, bottom: bottom / a }
}

export const times = (a: Fraction, b: Fraction) => fraction(a.top * b.top, a.bottom * b.bottom)
export const valueOf = (a: Fraction) => a.top / a.bottom

const characters: Record<string, string> = {
  '1/2': '½', '1/3': '⅓', '2/3': '⅔', '1/4': '¼', '3/4': '¾',
  '1/5': '⅕', '2/5': '⅖', '3/5': '⅗', '4/5': '⅘', '1/6': '⅙', '5/6': '⅚',
  '1/8': '⅛', '3/8': '⅜', '5/8': '⅝', '7/8': '⅞',
}
const fractionCharacters = Object.values(characters).join('')

/** Any character used to write a number, including ones that readAmount does not read. */
export const digit = /\p{N}/u

const number = [
  `\\d+\\s*(?:(?:&|and)\\s*)?[${fractionCharacters}]`, // 1½, 1 & ½
  `\\d+(?:\\s*(?:&|and)\\s*|\\s+)\\d+[/⁄]\\d+`, // 1 1/2, 1 & 1/2
  `[${fractionCharacters}]`,
  `\\d+[/⁄]\\d+`,
  `\\d*\\.\\d+`,
  `\\d+`,
].join('|')
const wholeNumber = `(?:${number})(?![\\d${fractionCharacters}]|[/⁄.,]\\d)`
const amountAtStart = new RegExp(`^(${wholeNumber})(?:(\\s*[-–—]\\s*|\\s+to\\s+)(${wholeNumber}))?`, 'i')

// Others, such as "16/20 prawns", are more likely to be a size than a fraction.
const writtenBottoms = [2, 3, 4, 5, 6, 8, 16]

function readNumber(text: string): Fraction | null {
  const plain = text.replace(new RegExp(`[${fractionCharacters}]`), (character) => {
    const written = Object.keys(characters).find((key) => characters[key] === character)
    return ` ${written}`
  })
  const parts = plain.split(/&|and|\s/i).filter(Boolean)
  const last = parts.at(-1)!
  const whole = parts.length > 1 ? Number(parts[0]) : 0

  let read: Fraction
  if (/[/⁄]/.test(last)) {
    const [top, bottom] = last.split(/[/⁄]/).map(Number) as [number, number]
    // "11/2" is usually "1 1/2" that lost its space, so a fraction above one is not trusted.
    if (top >= bottom || !writtenBottoms.includes(bottom)) return null
    read = fraction(whole * bottom + top, bottom)
    if (read.bottom !== bottom) return null
  } else {
    const [units = '', decimals = ''] = last.split('.')
    if (units.length > 6 || decimals.length > 3) return null
    read = fraction(Number(units + decimals), 10 ** decimals.length)
  }
  return read.top > 0 && whole < 1e6 ? read : null
}

/** One number, or both ends of a range. */
export type Amount = { ends: Fraction[]; separator: string; isDecimal: boolean }

/** Reads the amount that `text` starts with, and returns it with the text after it. */
export function readAmount(text: string): { amount: Amount; rest: string } | null {
  const match = amountAtStart.exec(text)
  if (!match) return null
  const [all, low, separator = '', high] = match
  const ends = [low!, high].filter((end) => end !== undefined).map(readNumber)
  if (!ends.every((end) => end !== null)) return null
  // "1-1/2" may mean 1½ or a mistyped range.
  if (ends[1] && valueOf(ends[1]) <= valueOf(ends[0]!)) return null
  return {
    amount: { ends, separator, isDecimal: all.includes('.') },
    rest: text.slice(all.length),
  }
}

/** Shows the exact number, as a decimal if asked to and if that is exact too. */
export function showExact(exact: Fraction, asDecimal = false): string {
  if (asDecimal && 1000 % exact.bottom === 0) return String(valueOf(exact))
  const whole = Math.floor(valueOf(exact))
  const top = exact.top - whole * exact.bottom
  if (top === 0) return String(whole)
  const written = `${top}/${exact.bottom}`
  const character = characters[written]
  if (character) return `${whole || ''}${character}`
  return whole ? `${whole} ${written}` : written
}

export const scaleAmount = ({ ends, separator, isDecimal }: Amount, factor: Fraction) =>
  ends.map((end) => showExact(times(end, factor), isDecimal)).join(separator)

export function requireServings(...numbers: number[]) {
  if (!numbers.every((number) => Number.isSafeInteger(number) && number > 0)) {
    throw new RangeError('Servings must be whole numbers above zero')
  }
}
