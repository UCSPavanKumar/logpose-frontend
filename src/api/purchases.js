import { http } from './http.js'

// Backend: src/purchases/routes.py, mounted at /api/v1/purchases
// Fields: name (2-50 chars), quantity (int), metric (str), price (float), purchased_on (datetime)

const toDateTime = (d) => (d && d.length === 10 ? `${d}T00:00:00` : d)
const clean = (p) => {
  const out = {}
  if (p.inv_id) out.inv_id = p.inv_id
  if (p.name !== undefined) out.name = p.name.trim()
  if (p.quantity !== undefined) out.quantity = Number(p.quantity)
  if (p.metric !== undefined) out.metric = p.metric
  if (p.price !== undefined) out.price = Number(p.price)
  if (p.purchased_on !== undefined) out.purchased_on = toDateTime(p.purchased_on)
  return out
}

export const purchasesApi = {
  // POST /purchases/addPurchase. With inv_id the quantity is added to that inventory item;
  // without it the server creates a new inventory item.
  add: (p) => http('/purchases/addPurchase', { method: 'POST', body: clean(p) }),

  // PATCH /purchases/updatePurchase/{pur_id}. Only the fields sent are changed.
  update: (u_id, patch) => http(`/purchases/updatePurchase/${encodeURIComponent(u_id)}`, { method: 'PATCH', body: clean(patch) }),

  // GET /purchases/dateWisePurchases/{from_date}/{to_date}  (dates as yyyy-mm-dd, both inclusive)
  between: (from, to) => http(`/purchases/dateWisePurchases/${from}/${to}`),

  // GET /purchases/getLatestPurchases/ -> 10 most recent by purchased_on, newest first.
  // The route is declared with a trailing slash; calling it without one costs a redirect.
  latest: () => http('/purchases/getLatestPurchases/'),
}
