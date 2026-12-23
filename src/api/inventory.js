import { http } from './http.js'

// Backend: src/inventory/routes.py, mounted at /api/v1/inventory
export const inventoryApi = {
  // GET /inventory/avInventory -> [{inv_id, name, avl_qty, metric}]
  list: () => http('/inventory/avInventory'),
}
