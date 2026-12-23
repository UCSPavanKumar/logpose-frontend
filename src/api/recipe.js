import { http } from './http.js'

// Backend: src/recipe/routes.py, mounted at /api/v1/recipe
export const recipeApi = {
  // POST /recipe/addRecipe
  // body {menu_id, inv_ids: [{inv_id}], qtys: [int]}  (qtys[i] is the quantity for inv_ids[i])
  // -> {detail, recipe_id}. The server saves menu_id in `recipe`, then one `recipe_items` row per inventory item.
  add: (menu_id, items) =>
    http('/recipe/addRecipe', {
      method: 'POST',
      body: {
        menu_id,
        // InventoryListSchema now also requires quantity, so send it alongside inv_id as well as in qtys
        inv_ids: items.map((i) => ({ inv_id: i.inv_id, quantity: Number(i.quantity) })),
        qtys: items.map((i) => Number(i.quantity)),
      },
    }),
}

// GET /recipe/allRecipes -> one row per ingredient line:
// [{recipe_id, inv_id, quantity, menu_id?, menu_name?, inv_name?, metric?}]
// The names are filled in by the frontend from the menu and inventory lists when the server leaves them out.
recipeApi.list = () => http('/recipe/allRecipes')

// PATCH /recipe/updateRecipe/{recipe_id}  body {inv_id, quantity}
// Sets the quantity of one inventory item in the recipe, adding the item if it isn't in it yet.
// One call per item.
recipeApi.updateItem = (recipe_id, inv_id, quantity) =>
  http(`/recipe/updateRecipe/${encodeURIComponent(recipe_id)}`, { method: 'PATCH', body: { inv_id, quantity: Number(quantity) } })
