import { digit, type Fraction, fraction, readAmount, scaleAmount } from './fraction'
import { type Kind, lengthUnits, numberWord, scaleMeasures, sizeNext, skipSize, unitWord } from './measure'
import { requireServings } from './servings'

export type ScaledLine = {
  text: string
  /** `not-scaled` means the line has an amount that could not be read safely. */
  status: 'scaled' | 'no-amount' | 'not-scaled'
}

const containerNames =
  'cans?|tins?|jars?|packages?|packets?|packs?|pkgs?|boxe?s?|bags?|bottles?|cartons?|tubs?|containers?|pouche?s?|' +
  'sachets?|envelopes?|blocks?|sticks?|tubes?|punnets?|bars?|loaf|loaves|sheets?|balls?|logs?|piece|' +
  'bricks?|trays?|rolls?|slabs?|baskets?|wedges?|chunks?|pots?'
const container = new RegExp(`\\b(?:${containerNames})\\b`, 'i')
const containerNext = new RegExp(`^\\s*(?:${containerNames})\\b`, 'i')

const roughly = '(?:(?:about|around|roughly|approx(?:imately|\\.)?)\\s+|[~≈]\\s*)?'
const beforeAmount = new RegExp(`^\\s*(?:(?:[a-z]+ )*(?:juice|zest|rind) of\\s+)?${roughly}`, 'i')
const beforeTotal = new RegExp(`^\\s*(?:or\\s+)?${roughly}`, 'i')

/** Parts of a line that look like amounts and are not. */
const notAmounts = [
  /\b\d+(?:\.\d+)?\s?%/g,
  /\bnotes?\s+#?\d+/gi,
  /\bhalf[- ]and[- ]half\b/gi,
  /\b(?:in|into) (?:half|halves|thirds|quarters|two)\b/gi,
  // "cut into 1-inch cubes", but not "sliced, and 2cm ginger"
  new RegExp(
    `\\b(?:cut|sliced|diced|chopped|cubed|rolled|broken|torn|trimmed)(?: (?!and\\b|plus\\b)[a-z]+)* (?:\\d+ )?[^\\sa-z(),;]+[\\s-]?(?:${lengthUnits})\\b`,
    'gi',
  ),
]
/** "An onion" is one onion, but "a pinch" has no number in it. */
const singleItem =
  /(?:^\s*|\b(?:of|from|plus|and|or) |[,&+] ?)an? (?!(?:(?:good|large|small|generous|big) )?(?:pinch|handful|splash|dash|drizzle|knob|little|few|bit|sprinkl|squeeze|glug))/i
const anotherContainer = new RegExp(`\\b(?:an?|another|extra) (?:${containerNames})\\b`, 'i')
/** "Can of tomatoes" and "large bunch parsley" mean one of them. "Rolls, to serve" has no number. */
const startsWithItem = new RegExp(
  `^\\s*(?:(?:small|medium|large|big) )?(?:single (?!cream)|(?!tin foil)(?:${containerNames}|pair|bunch|head|bulb|clove|slice|stalk|sprig)(?<!s) [a-z])`,
  'i',
)
/** "5 spice powder" and "2 percent milk": the number belongs to the name. */
const nameNext = /^\s+(?:spice|grain|seed|bean|cheese|percent|per cent)\b/i
/**
 * "2 large eggs (100g)" is a total. After any other count, as in "4 salmon fillets (6 oz)",
 * the amount in brackets may be for each one.
 */
const eggs = /^\s+(?:(?:extra|large|medium|small|free-range|organic|whole) )*eggs?(?: (?:whites?|yolks?))?(?![ -]?\p{L})/iu
/** Words that may follow a total in brackets. Others, such as "15 oz can", may make it a size. */
const afterTotal = /^(?:[\s,]+(?:\p{L}+ed|\p{L}+ly|in|total|weight|dry|fresh|frozen|raw|ground|without|shells?))*\s*$/iu

function mayHaveAmount(text: string): boolean {
  const left = notAmounts.reduce((current, pattern) => current.replace(pattern, ' '), text)
  return [digit, numberWord, unitWord, singleItem, anotherContainer].some((pattern) => pattern.test(left))
}

/** Shows an ingredient line for a different number of servings. */
export function scaleLine(line: string, servings: { from: number; to: number }): ScaledLine {
  const { from, to } = servings
  requireServings(from, to)
  if (!mayHaveAmount(line) && !startsWithItem.test(line)) return { text: line, status: 'no-amount' }
  const text = scaleAmounts(line, fraction(to, from))
  if (text === null) return { text: line, status: 'not-scaled' }
  // Unchanged servings show what the recipe says, without rounding it.
  return { text: from === to ? line : text, status: 'scaled' }
}

/** Returns null for a line that cannot be read safely. */
function scaleAmounts(line: string, factor: Fraction): string | null {
  const [before] = beforeAmount.exec(line)!
  if (mayHaveAmount(before)) return null
  const text = line.slice(before.length)

  const kinds = new Set<Kind>()
  const measures = scaleMeasures(text, factor, kinds)
  if (measures) {
    // "400g can" says how big the can is, not how much to use.
    const [ingredient = ''] = withoutBrackets(measures.rest).split(',')
    if (container.test(ingredient)) return null
    // "1 lb (16 oz) pasta" repeats the amount. "2 lb fillets (6 oz)" may give the size of each one.
    if (/^\s*\(/.test(measures.rest)) kinds.clear()
    const rest = scaleRest(measures.rest, factor, false, kinds)
    return rest === null ? null : withMark(before, measures.shown) + rest
  }

  const count = readAmount(text)
  if (!count) return null
  const size = readPackSize(count.rest)
  if (size === null) return null
  const afterSize = count.rest.slice(size.length)
  // A letter must follow, so "7up", "5-spice" and "2." are not counts. "1 T" and "1 c" are unclear spoons and cups.
  if (!/^\s+\p{L}/u.test(afterSize) || /^\s+[ct]\b/i.test(afterSize)) return null
  if (sizeNext.test(afterSize) || nameNext.test(afterSize)) return null
  const rest = scaleRest(afterSize, factor, !eggs.test(afterSize) || /\)\s*\p{L}/u.test(afterSize))
  return rest === null ? null : before + scaleAmount(count.amount, factor) + size + rest
}

/** Keeps one "≈" if the recipe already had its own. */
const withMark = (before: string, shown: string) => (before + shown).replace(/≈\s*≈/, '≈')

const withoutBrackets = (text: string) => text.replace(/\([^()]*\)/g, ' ')

/** The size between a count and what is counted, such as " x 400g" or " (16-ounce/454g)". Null if unclear. */
function readPackSize(text: string): string | null {
  const upTo = (rest: string) => text.slice(0, text.length - rest.length)

  const cross = /^\s*[x×]\s*(?=\S)/i.exec(text)?.[0]
  if (cross) {
    const rest = text.slice(cross.length)
    if (digit.test(rest.charAt(0))) {
      // A length here would be a shape: "20 x 30cm".
      const after = skipSize(rest, false)
      return after === null ? null : upTo(after)
    }
    return /\s$/.test(cross) ? cross.trimEnd() : ''
  }

  const bracket = /^\s*\(([^()]*)\)/.exec(text)
  if (bracket) {
    const [all, inside = ''] = bracket
    if (mayHaveAmount(inside) && !/^(?:\s*each)?\s*$/i.test(skipSize(inside.trim(), true) ?? 'unclear')) return null
    return all
  }

  const space = /^\s+/.exec(text)?.[0] ?? ''
  const rest = text.slice(space.length)
  if (space && digit.test(rest.charAt(0))) {
    const after = skipSize(rest, true)
    if (after === null) return null
    const hasHyphen = /^[^\s/]+-\p{L}/u.test(rest)
    return hasHyphen || containerNext.test(after) ? upTo(after) : null
  }
  return ''
}

/** Scales the totals in brackets. Null if anything else in the text may be an amount. */
function scaleRest(text: string, factor: Fraction, mayBeSize: boolean, kinds = new Set<Kind>()): string | null {
  const outside = withoutBrackets(text)
  if (mayHaveAmount(outside)) return null
  // In "1 cup each blueberries and raspberries (150g each)", the 150g is for each ingredient.
  if (/\beach\b/i.test(outside) && /\([^()]*\beach\b/i.test(text)) return null
  let isSafe = true
  const scaled = text.replace(/\(([^()]*)\)/g, (all, inside: string) => {
    const shown = scaleBracket(inside, factor, mayBeSize, kinds)
    isSafe &&= shown !== null
    return shown === null ? all : `(${shown})`
  })
  return isSafe ? scaled : null
}

function scaleBracket(inside: string, factor: Fraction, mayBeSize: boolean, kinds: Set<Kind>): string | null {
  if (!mayHaveAmount(inside)) return inside
  const [before] = beforeTotal.exec(inside)!
  const text = inside.slice(before.length)

  const isEach = /^\s*(?:each|apiece)\s*$/i.test(skipSize(text, true) ?? '')
  if (isEach) return inside
  const isTotal = /\btotal\b/i.test(inside)
  if (mayBeSize && !isTotal) return null

  // In "(400g, 480g total)" only the last amount is the total.
  const separator = isTotal ? undefined : /^(?:\s*[/,;]\s*|\s+or\s+)(?=\p{N})/iu
  const measures = scaleMeasures(text, factor, new Set(kinds), separator) ?? scaleContainers(text, factor)
  if (!measures || !afterTotal.test(measures.rest)) return null
  return withMark(before, measures.shown) + measures.rest
}

/** "1 packet" or "2 sticks". */
function scaleContainers(text: string, factor: Fraction): { shown: string; rest: string } | null {
  const count = readAmount(text)
  const name = count && containerNext.exec(count.rest)?.[0]
  if (!name) return null
  return { shown: scaleAmount(count.amount, factor) + name, rest: count.rest.slice(name.length) }
}
