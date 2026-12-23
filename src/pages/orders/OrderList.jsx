import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { ordersApi } from '../../api/orders.js'
import { menuApi } from '../../api/menu.js'
import { Button, Empty, ErrorBox, Field, PageHeader, useAsync } from '../../components/ui.jsx'
import { dateShort, rupees, todayISO } from '../../lib.js'

const door = (o) => (o.tower == null ? 'Unknown flat' : `${o.tower}-${o.floor}${String(o.house_no).padStart(2, '0')}`)

// The route returns one row per dish; group them into orders. Amount = price × quantity, using the price the
// server sends (the dish's menu price) or, failing that, the current menu price looked up by menu_id.
const load = async () => {
  const [rows, menu] = await Promise.all([ordersApi.list(), menuApi.list().catch(() => [])])
  return { rows, menu }
}

function group(rows, menu) {
  const menuById = new Map(menu.map((m) => [m.id, m]))
  const byId = new Map()
  for (const r of rows) {
    let o = byId.get(r.order_id)
    if (!o) { o = { order_id: r.order_id, order_dt: r.order_dt ?? null, tower: r.tower, floor: r.floor, house_no: r.house_no, items: [] }; byId.set(r.order_id, o) }
    const m = menuById.get(r.menu_id)
    const p = r.price ?? m?.price
    o.items.push({ name: r.name || m?.name || 'Removed dish', quantity: r.quantity, amount: p == null ? null : Number(p) * r.quantity })
  }
  return [...byId.values()]
    .map((o) => ({
      ...o,
      count: o.items.reduce((s, i) => s + i.quantity, 0),
      total: o.items.reduce((s, i) => s + (i.amount ?? 0), 0),
      unpriced: o.items.some((i) => i.amount == null),
    }))
    .sort((a, b) => b.order_id - a.order_id) // newest first
}

export default function OrderList() {
  const { data, error, loading, reload } = useAsync(load)
  const [tower, setTower] = useState('')
  const [floor, setFloor] = useState('')
  const [q, setQ] = useState('')
  const [from, setFrom] = useState('')
  const [to, setTo] = useState('')

  const orders = useMemo(() => (data ? group(data.rows, data.menu) : []), [data])
  const towers = useMemo(() => [...new Set(orders.map((o) => o.tower).filter((t) => t != null))].sort(), [orders])
  const floors = useMemo(() => [...new Set(orders.filter((o) => !tower || o.tower === tower).map((o) => o.floor).filter((f) => f != null))].sort((a, b) => a - b), [orders, tower])
  const needle = q.trim().toLowerCase()
  const shown = orders.filter((o) =>
    (!tower || o.tower === tower) &&
    (floor === '' || o.floor === Number(floor)) &&
    (!from || (o.order_dt && o.order_dt >= from)) &&
    (!to || (o.order_dt && o.order_dt <= to)) &&
    (!needle || String(o.order_id).includes(needle) || door(o).toLowerCase().includes(needle) || o.items.some((i) => i.name.toLowerCase().includes(needle))))
  const shownTotal = shown.reduce((s, o) => s + o.total, 0)

  return (
    <>
      <PageHeader title="Orders" actions={<>
        <Button variant="ghost" onClick={reload} disabled={loading}>{loading ? 'Loading…' : 'Refresh'}</Button>
        <Link className="btn btn-primary" to="/orders">Create order</Link>
      </>}>
        Every order, newest first. Amounts are menu price × quantity.
      </PageHeader>

      <div className="card filter">
        <Field label="Tower">
          <select className="input" value={tower} onChange={(e) => { setTower(e.target.value); setFloor('') }}>
            <option value="">All towers</option>
            {towers.map((t) => <option key={t} value={t}>Tower {t}</option>)}
          </select>
        </Field>
        <Field label="Floor">
          <select className="input" value={floor} onChange={(e) => setFloor(e.target.value)}>
            <option value="">All floors</option>
            {floors.map((f) => <option key={f} value={f}>{f === 0 ? 'Ground (0)' : `Floor ${f}`}</option>)}
          </select>
        </Field>
        <Field label="From"><input className="input" type="date" value={from} max={to || undefined} onChange={(e) => setFrom(e.target.value)} /></Field>
        <Field label="To"><input className="input" type="date" value={to} min={from || undefined} onChange={(e) => setTo(e.target.value)} /></Field>
        <div className="presets" style={{ marginLeft: 0, alignSelf: 'flex-end' }}>
          <button type="button" className={`chip ${from === todayISO() && to === todayISO() ? 'chip-on' : ''}`} onClick={() => { setFrom(todayISO()); setTo(todayISO()) }}>Today</button>
          {(from || to || tower || floor !== '' || q) && <button type="button" className="chip" onClick={() => { setFrom(''); setTo(''); setTower(''); setFloor(''); setQ('') }}>Clear</button>}
        </div>
        <Field label="Search">
          <input className="input" type="search" placeholder="Order no., flat or dish" value={q} onChange={(e) => setQ(e.target.value)} />
        </Field>
        {data && <span className="muted small" style={{ marginLeft: 'auto' }}>{shown.length} of {orders.length} orders · {rupees(shownTotal)}</span>}
      </div>

      <ErrorBox error={error} onRetry={reload} />
      {loading && !data && <p className="muted">Loading orders…</p>}
      {data && orders.length === 0 && <Empty>No orders yet. <Link to="/orders">Create the first one</Link>.</Empty>}
      {data && orders.length > 0 && shown.length === 0 && <Empty>No orders match.</Empty>}
      {shown.length > 0 && (
        <div className="card table-wrap">
          <table>
            <thead><tr><th>Order</th><th>Date</th><th>Flat</th><th>Dishes</th><th className="num">Items</th><th className="num">Amount</th></tr></thead>
            <tbody>
              {shown.map((o) => (
                <tr key={o.order_id}>
                  <td><strong>#{o.order_id}</strong></td>
                  <td>{dateShort(o.order_dt)}</td>
                  <td><span className="door">{door(o)}</span></td>
                  <td>
                    <ul className="order-lines">
                      {o.items.map((i, k) => <li key={k}>{i.quantity} × {i.name}</li>)}
                    </ul>
                  </td>
                  <td className="num">{o.count}</td>
                  <td className="num">
                    <strong>{rupees(o.total)}</strong>
                    {o.unpriced && <div className="muted small" title="A dish in this order has no price on the menu">partial</div>}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </>
  )
}
