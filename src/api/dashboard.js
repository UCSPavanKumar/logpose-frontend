import { http } from './http.js'

// Backend: src/dashboard/routes.py, mounted at /api/v1/dash
export const dashboardApi = {
  // GET /dash/dayWiseOrders -> [{order_date (yyyy-mm-dd), no_of_orders, total_amount}]
  dayWiseOrders: () => http('/dash/dayWiseOrders'),
}

// GET /dash/flatWiseOrders -> [{flat ("tower-floor-house_no"), no_of_orders, total_amount}], highest amount first
dashboardApi.flatWiseOrders = () => http('/dash/flatWiseOrders')

// GET /dash/ItemWiseCount -> [{recipe_name (menu item name), no_of_orders, amount}]
dashboardApi.itemWiseCount = () => http('/dash/ItemWiseCount')
