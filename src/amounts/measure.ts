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
export type Kind = keyof typeof names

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
type Measure = { amount: Amount; gap: string; unit: string; kind: Kind }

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

/**
 * Scales the measures `text` starts with: one, or the same amount in several units ("250g / 8 oz").
 * Two measures of one kind, such as "150g/600g", are not the same amount, so they are refused.
 * `seen` holds the kinds already used, and gains the ones read here.
 */
export function scaleMeasures(
  text: string,
  factor: Fraction,
  seen = new Set<Kind>(),
  separator = slash,
): { shown: string; rest: string } | null {
  let shown = ''
  let rest = text
  for (;;) {
    const read = readMeasure(rest, scalableUnit)
    const scaled = read && showMeasure(read.measure, factor)
    if (!scaled || seen.has(read.measure.kind)) return null
    seen.add(read.measure.kind)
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
