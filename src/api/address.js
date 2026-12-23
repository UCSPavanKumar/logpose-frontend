import { http } from './http.js'

// Backend: src/address/routes.py, mounted at /api/v1/address
export const addressApi = {
  // POST /address/addAddress  body {name, tower (1-2 chars), floor (>=0), house_no (>=0), contact_no (>=10 chars)}
  // -> {addr_id, name, tower, floor, house_no, contact_no}
  add: (a) => http('/address/addAddress', { method: 'POST', body: a }),
}

// GET /address/addresses -> [{addr_id, name, tower, floor, house_no, contact_no}]
addressApi.list = () => http('/address/addresses')

// PATCH /address/updateAddress/{addr_id}/  body: any of {name, tower, floor, house_no, contact_no}
// The route is declared with a trailing slash.
addressApi.update = (addr_id, a) => http(`/address/updateAddress/${encodeURIComponent(addr_id)}/`, { method: 'PATCH', body: a })
