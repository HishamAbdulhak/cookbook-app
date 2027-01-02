import { describe, expect, it } from 'vitest'
import { scaleLine } from './scale-line'

const double = { from: 2, to: 4 }
const half = { from: 4, to: 2 }

describe('reading amounts', () => {
  it.each([
    ['2 onions', '4 onions'],
    ['1.5 onions', '3 onions'],
    ['1/2 onion', '1 onion'],
    ['1¾ onions', '3½ onions'],
    ['1 & 1/2 onions', '3 onions'],
    ['1 and 1/2 onions', '3 onions'],
    ['1 1/2 onions', '3 onions'],
    ['2-3 onions', '4-6 onions'],
    ['2–3 onions', '4–6 onions'],
    ['2 to 3 onions', '4 to 6 onions'],
    ['1/2 - 3/4 onion', '1 - 1½ onion'],
  ])('doubles "%s" to "%s"', (line, shown) => {
    expect(scaleLine(line, double)).toEqual({ text: shown, status: 'scaled' })
  })

  it('does not round eggs', () => {
    expect(scaleLine('3 eggs', half).text).toBe('1½ eggs')
  })
})

describe('lines without an amount', () => {
  it.each(['salt to taste', 'Flour, for dusting', 'A pinch of salt', '2% milk', 'Cloves, to taste', 'Single cream, to serve', 'Rolls, to serve', 'Tin foil', ''])('leaves "%s" alone', (line) => {
    expect(scaleLine(line, double)).toEqual({ text: line, status: 'no-amount' })
  })
})

describe('cups, spoons and grams', () => {
  it.each([
    ['1 cup sugar', { from: 8, to: 1 }, '⅛ cup sugar'],
    ['1 cup sugar', { from: 4, to: 1 }, '¼ cup sugar'],
    ['1 cup sugar', { from: 3, to: 1 }, '⅓ cup sugar'],
    ['1 tsp salt', { from: 2, to: 1 }, '½ tsp salt'],
    ['1/3 cup sugar', { from: 1, to: 2 }, '⅔ cup sugar'],
    ['1.5 tbsp oil', { from: 2, to: 1 }, '¾ tbsp oil'],
    ['0.75 cups milk', { from: 2, to: 4 }, '1½ cups milk'],
  ])('shows "%s" in kitchen fractions', (line, servings, shown) => {
    expect(scaleLine(line, servings)).toEqual({ text: shown, status: 'scaled' })
  })

  it.each([
    ['1/3 cup sugar', half, '2 tbsp + 2 tsp sugar'],
    ['3/4 cup sugar', half, '6 tbsp sugar'],
    ['2 3/4 cups sugar', half, '1 cup + 6 tbsp sugar'],
    ['1 tbsp oil', { from: 6, to: 5 }, '2½ tsp oil'],
  ])('shows "%s" in smaller spoons when that is exact', (line, servings, shown) => {
    expect(scaleLine(line, servings).text).toBe(shown)
  })

  it.each([
    ['1 cup sugar', { from: 10, to: 3 }, '≈⅓ cup sugar'],
    ['1 cup sugar', { from: 5, to: 7 }, '≈1⅓ cups sugar'],
    ['1 cup sugar', { from: 50, to: 99 }, '≈2 cups sugar'],
    ['1 tsp salt', { from: 5, to: 3 }, '≈⅔ tsp salt'],
    ['≈1 cup sugar', { from: 10, to: 3 }, '≈⅓ cup sugar'],
  ])('rounds "%s" and marks it when nothing is exact', (line, servings, shown) => {
    expect(scaleLine(line, servings).text).toBe(shown)
  })

  it.each([
    ['375g flour', half, '188g flour'],
    ['125 grams flour', { from: 3, to: 1 }, '42 grams flour'],
    ['100-150 g flour', half, '50-75 g flour'],
  ])('shows "%s" as whole grams', (line, servings, shown) => {
    expect(scaleLine(line, servings).text).toBe(shown)
  })

  it.each([
    ['250 ml milk', { from: 4, to: 3 }, '187.5 ml milk'],
    ['250 ml milk', { from: 3, to: 1 }, '83⅓ ml milk'],
    ['1.5 kg potatoes', half, '0.75 kg potatoes'],
    ['1 lb beef', { from: 2, to: 3 }, '1½ lb beef'],
  ])('shows "%s" exactly, because only cups, spoons and grams round', (line, servings, shown) => {
    expect(scaleLine(line, servings).text).toBe(shown)
  })

  it.each([
    ['1 cup milk', double, '2 cups milk'],
    ['2 cups milk', half, '1 cup milk'],
    ['1 tablespoon oil', double, '2 tablespoons oil'],
    ['2 tablespoons oil', { from: 4, to: 1 }, '½ tablespoon oil'],
    ['1-2 tbsp. oil', double, '2-4 tbsp. oil'],
    ['1/3-1/2 cup milk', half, '2 tbsp + 2 tsp to ¼ cup milk'],
    ['1/2-1 cup milk', { from: 5, to: 3 }, '≈⅓-⅔ cup milk'],
  ])('keeps the unit of "%s" readable', (line, servings, shown) => {
    expect(scaleLine(line, servings).text).toBe(shown)
  })

  it.each([
    ['1 g saffron', { from: 4, to: 1 }],
    ['1 g saffron', { from: 2, to: 3 }],
    ['2.5 g salt', { from: 2, to: 1 }],
    ['1/4 tsp salt', { from: 10, to: 3 }],
  ])('does not scale "%s" when rounding would change it a lot', (line, servings) => {
    expect(scaleLine(line, servings)).toEqual({ text: line, status: 'not-scaled' })
  })
})

describe('pack sizes', () => {
  it.each([
    ['2 x 400g cans chickpeas', '4 x 400g cans chickpeas'],
    ['2x400 g cans chickpeas', '4x400 g cans chickpeas'],
    ['2 × 400g/14oz cans chickpeas', '4 × 400g/14oz cans chickpeas'],
    ['1 (16-ounce/454g) package pasta', '2 (16-ounce/454g) package pasta'],
    ['1 (14 1/2 oz) can tomatoes', '2 (14 1/2 oz) can tomatoes'],
    ['2 400g cans chickpeas', '4 400g cans chickpeas'],
    ['1 14.5 oz can tomatoes', '2 14.5 oz can tomatoes'],
    ['2 6-ounce salmon fillets', '4 6-ounce salmon fillets'],
    ['1 (2-inch) piece ginger', '2 (2-inch) piece ginger'],
    ['2 chicken breasts (200g each)', '4 chicken breasts (200g each)'],
    ['2 cans (400g each) chickpeas', '4 cans (400g each) chickpeas'],
  ])('doubles how many, not how big: "%s"', (line, shown) => {
    expect(scaleLine(line, double)).toEqual({ text: shown, status: 'scaled' })
  })
})

describe('second amounts', () => {
  it.each([
    ['2 large eggs (100g)', '4 large eggs (200g)'],
    ['1 cup (120g) flour, sifted', '2 cups (240g) flour, sifted'],
    ['1 cup flour (120g / 4.2 oz)', '2 cups flour (240g / 8.4 oz)'],
    ['250g / 8 oz butter', '500g / 16 oz butter'],
    ['1/2 cup/120ml milk', '1 cup/240ml milk'],
    ['2 egg whites, beaten (70g)', '4 egg whites, beaten (140g)'],
    ['4 salmon fillets (600g in total)', '8 salmon fillets (1200g in total)'],
    ['4 salmon fillets (about 1.5 lb/680g total)', '8 salmon fillets (about 3 lb/1360g total)'],
    ['1 pint (350g) berries', '2 pint (700g) berries'],
    ['5 millilitres (6g) glycerine', '10 millilitres (12g) glycerine'],
    ['50ml/2fl oz milk', '100ml/4fl oz milk'],
    ['1/2 tsp (2 ml) vanilla', '1 tsp (4 ml) vanilla'],
    ['1 oz (25g) butter', '2 oz (50g) butter'],
    ['1 lb/450g beef (16 oz)', '2 lb/900g beef (32 oz)'],
    ['1 cup (240ml/8 fl oz) milk', '2 cups (480ml/16 fl oz) milk'],
    ['1 pint (568ml) milk', '2 pint (1136ml) milk'],
    ['1 pint (473ml) cream', '2 pint (946ml) cream'],
    ['1-1.5 kg (2-3 lb) lamb', '2-3 kg (4-6 lb) lamb'],
    ['1 lb (16 oz) pasta', '2 lb (32 oz) pasta'],
    ['1 lb chicken breasts (8 oz each)', '2 lb chicken breasts (8 oz each)'],
    ['2 cans chickpeas (800g total)', '4 cans chickpeas (1600g total)'],
    ['2 1/4 tsp (1 packet) yeast', '4½ tsp (2 packet) yeast'],
    ['2 eggs (100g in total)', '4 eggs (200g in total)'],
    ['10 cherries, stoned', '20 cherries, stoned'],
    ['1 tsp salt, plus a pinch', '2 tsp salt, plus a pinch'],
    ['1 cup (2 sticks) butter', '2 cups (4 sticks) butter'],
  ])('doubles every amount in "%s"', (line, shown) => {
    expect(scaleLine(line, double)).toEqual({ text: shown, status: 'scaled' })
  })
})

describe('numbers that are not amounts', () => {
  it.each([
    ['100g dark chocolate (70% cocoa)', '200g dark chocolate (70% cocoa)'],
    ['1 cup 2% milk', '2 cups 2% milk'],
    ['1 lb beef, cut into 1-inch cubes', '2 lb beef, cut into 1-inch cubes'],
    ['2 carrots, sliced 1/2 cm thick', '4 carrots, sliced 1/2 cm thick'],
    ['1 cup butter, softened (see Note 1)', '2 cups butter, softened (see Note 1)'],
    ['1 lb beef, cut into 1 1/2-inch cubes', '2 lb beef, cut into 1 1/2-inch cubes'],
    ['1 lb chicken, cut into pieces', '2 lb chicken, cut into pieces'],
    ['400g chicken pieces', '800g chicken pieces'],
    ['1 lemon, cut in half', '2 lemon, cut in half'],
    ['1 cup half and half', '2 cups half and half'],
  ])('leaves them alone in "%s"', (line, shown) => {
    expect(scaleLine(line, double)).toEqual({ text: shown, status: 'scaled' })
  })
})

describe('lines that cannot be read safely', () => {
  it.each([
    // Two amounts, or an amount that only part of the line would show
    '1 cup plus 2 tbsp flour', '1 cup flour, plus 1 tbsp for dusting', '1 cup flour, plus a tablespoon',
    '1 lb 2 oz beef', '2 tbsp butter or 1 tbsp oil', '1 or 2 chillies', '2 (or 3) eggs', '1 onion and 2cm ginger',
    '1 egg plus an egg yolk', '2 eggs and a yolk', '1 lemon and a lime', '1 onion, sliced, and 2cm ginger', '2 lemons, juice of one', '1 onion, half sliced', '1 tbsp butter per egg',
    // A size, or a total that may be a size
    '400g can tomatoes', '14-ounce can tomatoes', '200g block of feta', '2cm piece ginger', '20 x 30cm sheet pastry',
    '1 can (400g) tomatoes', '2 cans chickpeas (800g)', '2 8 oz cream cheese', '1 1/2-ounce package yeast', '16/20 prawns',
    '2 inch piece ginger', '2 in piece ginger', '8 1/2 inch slices bread', '2 salmon (150g) fillets', '2 1/4 ounce envelopes yeast',
    '1½ cups pumpkin puree (15 oz can)', '3 cups shredded cheese (12 oz bag)', '6 sausages (454g pack)',
    '2 lb salmon (6 oz fillets)', '4 chicken thighs (150 g each, skin on)', '2 eggs (60g ea.)',
    '4 salmon fillets (6 oz)', '4 potatoes (200g)', '2 cloves garlic (about 1 tsp minced)', '1 bunch spinach (about 4 cups)',
    '2 cans chickpeas (400g, 480g total drained)', '4 salmon fillets (150g/600g total)', '2 eggs (50g, 100g total)',
    '1 cup each blueberries and raspberries (150g each)', '2 lb salmon fillets (6 oz)',
    '1kg salmon fillets (150g)', '2 lb salmon fillets (170g)', '2 lb (900g) salmon fillets (6 oz)', '1 litre juice (250ml)',
    '4 chicken breasts (6 oz/680g total)', '1 cup each blueberries and raspberries (5 oz apiece)',
    '2 egg noodle nests (100g)', '2 eggplants (600g)',
    '8 oz brick cream cheese', '250g tray mushrooms', '9 oz roll puff pastry',
    // A number that is part of the name
    '2 minute noodles', '1 day-old baguette', '5 spice powder', '7 grain bread', '2 percent milk',
    // Numbers written in an unclear way
    '11/2 cups flour', '1-1/2 cups flour', '3-2 eggs', '1,000g flour', '1,5 kg flour', '1/0 cup flour', '2/4 cup flour',
    '0 eggs', '1/2/3 cups flour', '1-2-3 eggs', '2+ cups flour',
    // No amount at the start, or something else there
    'Flour 200g', 'One onion', 'An onion', 'Half an onion', 'Juice of a lemon', 'Two (400g) cans tomatoes', '2. 1 cup flour',
    '5-spice powder', '7up', '180°C water', '2', '1 T sugar', '1 c. sugar',
    'Two cups sugar and juice of 1 lemon', 'Fifteen basil leaves', '⅐ onion', '２ onions', '1 egg, 1 yolk',
    'Juice from a lemon', 'Salt and an egg', 'Can of tomatoes', 'Single egg', 'Pair of chicken breasts', 'Bunch of parsley',
    'Cans of tomatoes', 'Medium-sized bunch of basil', 'Thumb-sized piece of ginger', 'Small tin of tomatoes', 'Large bunch of basil', 'Bunch parsley', 'Clove garlic',
    // A heaped spoon is not an exact part of a cup
    '1 heaped tbsp flour', '2 eggs [100g]', '1 cup flour (120g', '1 onion (size 10)',
  ])('returns "%s" as written', (line) => {
    expect(scaleLine(line, double)).toEqual({ text: line, status: 'not-scaled' })
  })
})

describe('other lines', () => {
  it.each([
    ['about 2 cups flour', 'about 4 cups flour'],
    ['Juice of 1 lemon', 'Juice of 2 lemon'],
    ['Finely grated zest and juice of 1/2 lemon', 'Finely grated zest and juice of 1 lemon'],
  ])('reads the amount in "%s"', (line, shown) => {
    expect(scaleLine(line, double)).toEqual({ text: shown, status: 'scaled' })
  })

  it('shows lines as written when the servings are unchanged', () => {
    const same = { from: 4, to: 4 }
    expect(scaleLine('0.4 cup milk', same)).toEqual({ text: '0.4 cup milk', status: 'scaled' })
    expect(scaleLine('1 or 2 chillies', same)).toEqual({ text: '1 or 2 chillies', status: 'not-scaled' })
  })

  it.each([0, -1, 1.5, NaN, Infinity])('refuses %d servings', (to) => {
    expect(() => scaleLine('1 egg', { from: 4, to })).toThrow(RangeError)
  })
})
