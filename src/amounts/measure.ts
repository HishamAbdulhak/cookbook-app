import { type Amount, type Fraction, fraction, readAmount, showExact, times, valueOf } from './fraction'

const names = {
  cup: 'cups?',
  tbsp: 'tablespoons?|tbsps?|tbs|tblsp|tbls?',
  tsp: 'teaspoons?|tsps?',
  gram: 'grams?|grammes?|gr|gms?|g',
  metric:
    'kilograms?|kilos?|kgs?|milligrams?|mg|millilit(?:er|re)s?|mls?|centilit(?:er|re)s?|cl|decilit(?:er|re)s?|dl|lit(?:er|re)s?|l',
  imperial:
    'fluid ounces?|fl\\.? ?oz|ounces?|oz|pounds?|lbs?|pints?|pts?|quarts?|qts?|gallons?|gal',
  length: 'inch(?:es)?|cms?|centimet(?:er|re)s?|mms?|millimet(?:er|re)s?',
}
type Kind = keyof typeof names

const unitAtStart = (gap: string, kinds: Kind[]) =>
  new RegExp(
    `^(${gap})(?:${kinds.map((kind) => `(?<${kind}>${names[kind]})`).join('|')})(?![\\p{L}\\d-])\\.?`,
    'iu',
  )

const scalable: Kind[] = ['cup', 'tbsp', 'tsp', 'gram', 'metric', 'imperial']
const scalableUnit = unitAtStart('\\s*', scalable)
const sizeUnit = unitAtStart('\\s*-?\\s*', scalable)
const sizeOrLengthUnit = unitAtStart('\\s*-?\\s*', [...scalable, 'length'])

/** Units written as words, which are amounts even without a number: "plus a tablespoon". */
export const unitWord = new RegExp(
  `(?<!\\p{L})(?:${scalable.map((kind) => names[kind]).join('|')})(?!\\p{L})`,
  'iu',
)
export const lengthUnits = names.length
/** " cm", " lb" or " minute" after a number, which makes it a size or a time and not a count. */
export const sizeNext = new RegExp(
  `^\\s*(?:${names.length}|in|${names.gram}|${names.metric}|${names.imperial}|(?:minute|hour|day|week|month|year)s?)(?!\\p{L})`,
  'iu',
)
export const numberWord =
  /\b(?:one|two|three|four|five|six|seven|eight|nine|ten|eleven|twelve|\w+teen|twenty|thirty|forty|fifty|hundred|dozen|half|quarters?|thirds?|couple|per)\b/i

const slash = /^\s*\/\s*/

/** An amount with its unit, such as "1/2 cup" or "200-250g". */
export type Measure = { amount: Amount; gap: string; unit: string; kind: Kind }

function readMeasure(text: string, unitPattern: RegExp): { measure: Measure; rest: string } | null {
  const read = readAmount(text)
  const match = read && unitPattern.exec(read.rest)
  if (!match) return null
  const [all, gap = ''] = match
  const kind = Object.entries(match.groups!).find(([, unit]) => unit !== undefined)![0] as Kind
  return {
    measure: { amount: read.amount, gap, unit: all.slice(gap.length), kind },
    rest: read.rest.slice(all.length),
  }
}

/** Rough sizes in grams and millilitres. Pints and larger are between the US and UK ones. */
const weights: [RegExp, number][] = [
  [/^(?:mg|millig)/i, 0.001], [/^k/i, 1000], [/^g(?!al)/i, 1], [/^o/i, 28.35], [/^(?:lb|pound)/i, 453.6],
]
const volumes: [RegExp, number][] = [
  [/^cup/i, 240], [/^(?:tb|tablesp)/i, 15], [/^(?:ts|teasp)/i, 5],
  [/^(?:ml|millil)/i, 1], [/^(?:cl|centil)/i, 10], [/^(?:dl|decil)/i, 100], [/^l(?!b)/i, 1000],
  [/^fl/i, 29.6], [/^(?:pt|pint)/i, 520], [/^(?:qt|quart)/i, 1040], [/^gal/i, 4160],
]

/**
 * False if both are weights, or both volumes, and they differ. Then one is not the other in another unit:
 * in "1kg fillets (150g)" the 150g may be the size of each. Recipes round their own conversions, so 21% is allowed ("50ml/2fl oz", "½ tsp (2 ml)").
 */
function mayBeSameAmount(a: Measure, b: Measure): boolean {
  const sizes = [weights, volumes].map((table) =>
    [a, b].map(({ amount, unit }) => {
      const size = table.find(([name]) => name.test(unit))?.[1]
      return size && size * valueOf(amount.ends[0]!)
    }),
  )
  const [one, other] = sizes.find((pair) => pair.every((size) => size !== undefined)) ?? []
  return !one || !other || Math.abs(one - other) <= 0.21 * Math.max(one, other)
}

/**
 * Scales the measures `text` starts with: one, or the same amount in several units ("250g / 8 oz").
 * They must also agree with the ones already `seen` in the line, and are added to it.
 */
export function scaleMeasures(
  text: string,
  factor: Fraction,
  seen: Measure[] = [],
  separator = slash,
): { shown: string; rest: string } | null {
  let shown = ''
  let rest = text
  for (;;) {
    const read = readMeasure(rest, scalableUnit)
    const scaled = read && showMeasure(read.measure, factor)
    if (!scaled || !seen.every((each) => mayBeSameAmount(each, read.measure))) return null
    seen.push(read.measure)
    shown += scaled
    rest = read.rest
    const between = separator.exec(rest)?.[0]
    if (between === undefined) return { shown, rest }
    shown += between
    rest = rest.slice(between.length)
  }
}

/** The text after the size `text` starts with, such as "400g" or "16-ounce/454g". */
export function skipSize(text: string, allowLength: boolean): string | null {
  const read = readMeasure(text, allowLength ? sizeOrLengthUnit : sizeUnit)
  if (!read) return null
  const between = slash.exec(read.rest)?.[0]
  return between === undefined ? read.rest : skipSize(read.rest.slice(between.length), allowLength)
}

/** One end of a measure, ready to show. `unit` is null if the number already includes its units. */
type Shown = { number: string; unit: string | null; isRounded: boolean; value: Fraction }

const kitchenFractions = [
  fraction(0), fraction(1, 8), fraction(1, 4), fraction(1, 3),
  fraction(1, 2), fraction(2, 3), fraction(3, 4), fraction(1),
]

const isKitchenAmount = (amount: Fraction) =>
  kitchenFractions.some((each) => each.bottom === amount.bottom && each.top === amount.top % amount.bottom)

const minus = (a: Fraction, b: number) => fraction(a.top - b * a.bottom, a.bottom)

/** "2 tbsp + 2 tsp", or null if no kitchen spoons add up to exactly this many teaspoons. */
function inSpoons(teaspoons: Fraction): string | null {
  const tablespoons = Math.floor(valueOf(teaspoons) / 3)
  const left = minus(teaspoons, tablespoons * 3)
  if (!isKitchenAmount(left)) return null
  return [tablespoons && `${tablespoons} tbsp`, left.top && `${showExact(left)} tsp`]
    .filter(Boolean)
    .join(' + ')
}

function showKitchen(amount: Fraction, unit: string, kind: 'cup' | 'tbsp' | 'tsp'): Shown | null {
  const exact = { isRounded: false, value: amount }
  if (isKitchenAmount(amount)) return { ...exact, number: showExact(amount), unit }

  const whole = Math.floor(valueOf(amount))
  const left = minus(amount, whole)
  if (kind !== 'tsp') {
    const spoons = inSpoons(times(left, fraction(kind === 'cup' ? 48 : 3)))
    const wholePart = whole ? `${whole} ${unitFor(fraction(whole), unit)} + ` : ''
    if (spoons) return { ...exact, number: wholePart + spoons, unit: null }
  }

  // Below the smallest fraction, rounding could double the amount.
  if (valueOf(amount) < 1 / 8) return null
  const distance = (each: Fraction) => Math.abs(valueOf(each) - valueOf(left))
  // When two are equally near, the later and larger one is used.
  const nearest = kitchenFractions.reduce((best, each) => (distance(each) <= distance(best) ? each : best))
  const value = fraction(whole * nearest.bottom + nearest.top, nearest.bottom)
  return { number: showExact(value), unit, isRounded: true, value }
}

function showGrams(amount: Fraction, unit: string): Shown | null {
  const rounded = Math.round(valueOf(amount))
  // 187.5 to 188 is harmless. 1.5 to 2 is a third more than the recipe asks for.
  if (Math.abs(rounded - valueOf(amount)) > valueOf(amount) / 6) return null
  return { number: String(rounded), unit, isRounded: false, value: fraction(rounded) }
}

/** "cup" or "cups". Only units written in full change; "tbsp" stays as it is. */
function unitFor(amount: Fraction, unit: string): string {
  const full = /^(cup|tablespoon|teaspoon)s?(\.?)$/i.exec(unit)
  return full ? `${full[1]}${valueOf(amount) > 1 ? 's' : ''}${full[2]}` : unit
}

/** Shows a measure scaled by `factor`, or null if no safe way to show it exists. */
function showMeasure({ amount, gap, unit, kind }: Measure, factor: Fraction): string | null {
  const ends = amount.ends.map((end) => {
    const scaled = times(end, factor)
    if (kind === 'gram') return showGrams(scaled, unit)
    if (kind === 'cup' || kind === 'tbsp' || kind === 'tsp') return showKitchen(scaled, unit, kind)
    return {
      number: showExact(scaled, amount.isDecimal || kind === 'metric'),
      unit, isRounded: false, value: scaled,
    }
  })
  if (!ends.every((end) => end !== null)) return null

  const mark = ends.some((end) => end.isRounded) ? '≈' : ''
  const last = ends.at(-1)!
  if (ends.every((end) => end.unit !== null)) {
    const numbers = [...new Set(ends.map((end) => end.number))].join(amount.separator)
    return `${mark}${numbers}${gap}${unitFor(last.value, unit)}`
  }
  const withUnits = ends.map((end) =>
    end.unit === null ? end.number : `${end.number}${gap}${unitFor(end.value, end.unit)}`,
  )
  return mark + withUnits.join(' to ')
}
