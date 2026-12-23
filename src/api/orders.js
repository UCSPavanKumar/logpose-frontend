import { http } from './http.js'

// Backend: src/orders/routes.py, mounted at /api/v1/orders
export const ordersApi = {
  // POST /orders/addOrder  body {flat (address addr_id), order_dt (yyyy-mm-dd), menu_id: [uuid], quantity: [int]}
  // quantity[i] is for menu_id[i]. Returns {detail, order_id}.
  create: ({ flat, order_dt, lines }) =>
    http('/orders/addOrder', {
      method: 'POST',
      body: {
        flat,
        order_dt,
        menu_id: lines.map((l) => l.menu_id),
        quantity: lines.map((l) => Number(l.qty)),
      },
    }),
}

// GET /orders/allOrders -> one row per dish line:
// [{order_id, order_dt, menu_id, name (dish), price (menu price), quantity, tower, floor, house_no}]
ordersApi.list = () => http('/orders/allOrders')

// GET /orders/allOrders/{yyyy-mm-dd}/ -> rows (same shape as list) for orders on that date not yet confirmed
ordersApi.pending = (date) => http(`/orders/allOrders/${date}/`)

// POST /orders/confirmOrders/{order_id}/{yyyy-mm-dd}/ -> confirms the order and deducts its recipe ingredients from inventory
ordersApi.confirm = (order_id, date) => http(`/orders/confirmOrders/${order_id}/${date}/`, { method: 'POST' })
