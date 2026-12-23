// Shared by Recipe > View and Costing: load recipes with menu, inventory and purchases,
// and group the flat recipe rows into one object per recipe with line costs.
import { recipeApi } from '../api/recipe.js'
import { menuApi } from '../api/menu.js'
import { inventoryApi } from '../api/inventory.js'
import { purchasesApi } from '../api/purchases.js'
import { latestUnitPrices, lineCost } from './cost.js'
import { todayISO } from '../lib.js'

// Menu/inventory failures don't block the page. purchases is null when it couldn't be loaded.
export async function loadRecipeData() {
  const [rows, menu, inv, purchases] = await Promise.all([
    recipeApi.list(),
    menuApi.list().catch(() => []),
    inventoryApi.list().catch(() => []),
    // All purchases ever, for unit prices. Fine at kitchen scale; a dedicated price route would be better later.
    purchasesApi.between('2000-01-01', todayISO()).catch(() => null),
  ])
  return { rows, menu, inv, purchases }
}

export function groupRecipes(rows, menu, inv, purchases) {
  const dishName = new Map(menu.map((m) => [m.id, m.name]))
  const dishPrice = new Map(menu.map((m) => [m.id, m.price]))
  const prices = latestUnitPrices(purchases || [])
  const invById = new Map(inv.map((i) => [i.inv_id, i]))
  const byRecipe = new Map()
  for (const r of rows) {
    let g = byRecipe.get(r.recipe_id)
    if (!g) {
      g = { recipe_id: r.recipe_id, menu_id: r.menu_id, dish: r.menu_name || dishName.get(r.menu_id) || null, price: dishPrice.get(r.menu_id) ?? null, items: [] }
      byRecipe.set(r.recipe_id, g)
    }
    const i = invById.get(r.inv_id)
    const name = r.inv_name || i?.name || 'Unknown item'
    const metric = r.metric ?? i?.metric ?? ''
    g.items.push({ inv_id: r.inv_id, name, metric, quantity: r.quantity, cost: lineCost(prices, name, r.quantity, metric) })
  }
  return [...byRecipe.values()]
    .map((g) => ({
      ...g,
      items: g.items.sort((a, b) => a.name.localeCompare(b.name)),
      total: g.items.reduce((s, i) => s + (i.cost ?? 0), 0),
      missing: g.items.filter((i) => i.cost == null).length,
    }))
    .sort((a, b) => (a.dish || '~').localeCompare(b.dish || '~'))
}
