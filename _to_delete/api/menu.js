import { http } from './http.js'

// Backend: src/menu/routes.py, mounted at /api/v1/menu
export const menuApi = {
  // GET /menu/all -> [{id (uuid), name, description, price, is_available, subtitle, is_chefs_special}]
  list: () => http('/menu/all'),

  // PATCH /menu/update_menu  body {id, name?, description?, price?, is_available?}
  // KNOWN BACKEND BUG: ItemUpdateSchema.id is `int` but Menu.id is a UUID,
  // so this returns 422 until the schema says `id: uuid.UUID`.
  update: (id, patch) => http('/menu/update_menu', { method: 'PATCH', body: { id, ...patch } }),
}

export const ingredientsApi = {
  // GET /menu/allIngredients -> [{id, ingredient}]
  // KNOWN BACKEND BUG: service uses an `Ingredients` model that isn't defined or imported -> 500.
  list: () => http('/menu/allIngredients'),

  // POST /menu/addIngredient  body {ingredient}. 403 if it already exists.
  add: (ingredient) => http('/menu/addIngredient', { method: 'POST', body: { ingredient } }),
}
