// API stubs for screens whose backend routes don't exist yet.
// Each function names the endpoint it is GUESSING at. When the route exists,
// replace the body with the http(...) call shown and the screen keeps working.
import { local } from './localStore.js'
// import { http } from './http.js'

const delay = (v) => new Promise((r) => setTimeout(() => r(v), 80))

export const inventoryApi = {
  // GUESS: GET /inventory/all -> [{inv_id, name, avl_qty, last_updated_date}]
  // The Inventory model exists (src/inventory/models.py) but inv_router has no routes and isn't mounted.
  list: async () => { throw new Error('No inventory endpoint yet') },
  // return http('/inventory/all')
}

export const salesApi = {
  // GUESS: GET /sales/all?from=&to=  and  POST /sales/add {menu_id, item_name, qty, unit_price, sold_on, channel}
  list: () => delay(local.list('sales')),
  add: (row) => delay(local.add('sales', row)),
  remove: (id) => delay(local.remove('sales', id)),
}

export const wastageApi = {
  // GUESS: GET /wastage/all  and  POST /wastage/add {name, quantity, metric, reason, wasted_on}
  // On the server this should also call InventoryService.decrement_inventory(name, quantity).
  list: () => delay(local.list('wastage')),
  add: (row) => delay(local.add('wastage', row)),
  remove: (id) => delay(local.remove('wastage', id)),
}
