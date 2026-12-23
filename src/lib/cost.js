// Food cost from purchase history.
// Unit price of an item = price ÷ quantity of its MOST RECENT purchase (matched by item name, case-insensitive).
// Units are converted between kg↔g and L↔ml; any other mismatch leaves the line without a price.

const UNIT = {
  g: ['g', 1], gm: ['g', 1], gms: ['g', 1], gram: ['g', 1], grams: ['g', 1], kg: ['g', 1000], kgs: ['g', 1000],
  ml: ['ml', 1], l: ['ml', 1000], ltr: ['ml', 1000], litre: ['ml', 1000], liter: ['ml', 1000],
  pcs: ['pcs', 1], pc: ['pcs', 1], piece: ['pcs', 1], pieces: ['pcs', 1], nos: ['pcs', 1], dozen: ['pcs', 12],
}
const norm = (u) => UNIT[(u || '').trim().toLowerCase()] ?? [(u || '').trim().toLowerCase(), 1]

/** Map of item name (lowercase) -> {perBase, base, date}: rupees per base unit, from the latest purchase. */
export function latestUnitPrices(purchases) {
  const map = new Map()
  for (const p of purchases) {
    const qty = Number(p.quantity), price = Number(p.price)
    if (!(qty > 0) || !Number.isFinite(price)) continue
    const key = p.name.trim().toLowerCase()
    const prev = map.get(key)
    if (prev && String(prev.date) >= String(p.purchased_on)) continue
    const [base, factor] = norm(p.metric)
    map.set(key, { perBase: price / (qty * factor), base, date: p.purchased_on })
  }
  return map
}

/** Cost in rupees of `quantity` of `metric` of item `name`, or null if there's no usable price. */
export function lineCost(prices, name, quantity, metric) {
  const p = prices.get((name || '').trim().toLowerCase())
  if (!p) return null
  const [base, factor] = norm(metric)
  if (base !== p.base) return null
  return Number(quantity) * factor * p.perBase
}

/**
 * Suggest whole-number quantities that bring a recipe's food cost to at most `target`
 * (a fraction of the menu price, e.g. 0.35).
 * Every priced ingredient is scaled down by the same factor, so the dish keeps its proportions,
 * then rounded down to a whole number (recipe quantities are integers), never below 1.
 * Lines without a price are left as they are, because their cost is unknown.
 */
export function optimizeRecipe(recipe, target) {
  const price = Number(recipe.price)
  if (!(price > 0)) return { status: 'no-price' }
  const priced = recipe.total
  const limit = price * target
  if (priced <= 0) return { status: 'no-cost' }
  if (priced <= limit) return { status: 'ok', limit, priceNeeded: priced / target }
  const factor = limit / priced
  const items = recipe.items.map((i) => {
    if (i.cost == null) return { ...i, suggested: i.quantity, suggestedCost: null }
    const q = Number(i.quantity)
    const suggested = Math.max(1, Math.floor(q * factor))
    return { ...i, suggested, suggestedCost: q > 0 ? (i.cost / q) * suggested : 0 }
  })
  const newTotal = items.reduce((s, i) => s + (i.suggestedCost ?? 0), 0)
  return {
    status: newTotal <= limit + 1e-9 ? 'trimmed' : 'cannot',
    limit, factor, items, newTotal,
    priceNeeded: priced / target,      // menu price at which the CURRENT recipe would hit the target
  }
}
