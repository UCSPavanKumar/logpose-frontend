import { http } from './http.js'

// Backend: src/menu/routes.py, mounted at /api/v1/menu
export const FOOD_TYPES = [['veg', 'Veg'], ['egg', 'Egg'], ['non_veg', 'Non-veg']] // Postgres enum food_type

export const menuApi = {
  // GET /menu/all -> [{id (uuid), name, subtitle, description, price, is_available, is_chefs_special}]
  list: () => http('/menu/all'),

  // POST /menu/add_menu  body {name (>=4 chars), subtitle, description, price, is_available, is_chefs_special,
  //                            section_id, food_type, spice_level, image_url?, sort_order}
  // Returns the new item (ItemSchema).
  add: (item) => http('/menu/add_menu', { method: 'POST', body: item }),

  // PATCH /menu/update_menu  body {id, name?, description?, price?, is_available?}
  // Only those four fields can be changed.
  update: (id, patch) => http('/menu/update_menu', { method: 'PATCH', body: { id, ...patch } }),
}
