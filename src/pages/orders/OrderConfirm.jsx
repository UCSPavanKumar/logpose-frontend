import { useMemo, useState } from 'react'
import { ordersApi } from '../../api/orders.js'
import { Button, Empty, ErrorBox, Field, PageHeader, useAsync, useToast } from '../../components/ui.jsx'
import { dateShort, rupees, todayISO } from '../../lib.js'

const door = (o) => (o.tower == null ? 'Unknown flat' : `${o.tower}-${o.floor}${String(o.house_no).padStart(2, '0')}`)

function group(rows) {
  const byId = new Map()
  for (const r of rows) {
    let o = byId.get(r.order_id)
    if (!o) { o = { order_id: r.order_id, tower: r.tower, floor: r.floor, house_no: r.house_no, items: [] }; byId.set(r.order_id, o) }
    o.items.push({ name: r.name || 'Removed dish', quantity: r.quantity, amount: r.price == null ? null : Number(r.price) * r.quantity })
  }
  return [...byId.values()]
    .map((o) => ({ ...o, count: o.items.reduce((s, i) => s + i.quantity, 0), total: o.items.reduce((s, i) => s + (i.amount ?? 0), 0) }))
    .sort((a, b) => a.order_id - b.order_id)
}

export default function OrderConfirm() {
  const [date, setDate] = useState(todayISO())
  const { data, error, loading, reload } = useAsync(() => ordersApi.pending(date), [date])
  const [done, setDone] = useState({})     // order_id -> true once confirmed in this visit
  const [busy, setBusy] = useState(null)   // order_id being confirmed, or 'all'
  const [errors, setErrors] = useState({}) // order_id -> message
  const toast = useToast()

  const orders = useMemo(() => group(data || []).filter((o) => !done[o.order_id]), [data, done])
  const total = orders.reduce((s, o) => s + o.total, 0)
  const confirmedCount = Object.keys(done).length

  async function confirmOne(o) {
    setErrors((e) => { const n = { ...e }; delete n[o.order_id]; return n })
    try {
      const res = await ordersApi.confirm(o.order_id, date)
      setDone((d) => ({ ...d, [o.order_id]: true }))
      return res || true
    } catch (err) {
      setErrors((e) => ({ ...e, [o.order_id]: err.message }))
      return false
    }
  }

  async function confirm(o) {
    setBusy(o.order_id)
    const res = await confirmOne(o)
    if (res) {
      const n = res.deducted?.length ?? 0
      const missing = res.dishes_without_recipe?.length ? ` No recipe for ${res.dishes_without_recipe.join(', ')}, so nothing deducted for it.` : ''
      const negative = (res.deducted || []).filter((d) => d.avl_qty < 0).map((d) => d.name)
      toast(`Order #${o.order_id} confirmed: ${n} inventory item${n === 1 ? '' : 's'} deducted.${missing}${negative.length ? ` Now below zero: ${negative.join(', ')}.` : ''}`, missing || negative.length ? 'bad' : 'good')
    }
    setBusy(null)
  }

  async function confirmAll() {
    if (!window.confirm(`Confirm all ${orders.length} orders for ${dateShort(date)}? Stock will be deducted for every dish.`)) return
    setBusy('all')
    let ok = 0
    for (const o of orders) if (await confirmOne(o)) ok += 1
    setBusy(null)
    toast(ok === orders.length ? `All ${ok} orders confirmed` : `${ok} of ${orders.length} confirmed; see errors below`, ok === orders.length ? 'good' : 'bad')
  }

  return (
    <>
      <PageHeader title="Confirm orders" actions={<Button variant="ghost" onClick={() => { setDone({}); setErrors({}); reload() }} disabled={loading}>{loading ? 'Loading…' : 'Refresh'}</Button>}>
        End-of-day check. Confirming an order deducts each dish's recipe ingredients from inventory, so check it first.
      </PageHeader>

      <div className="card filter">
        <Field label="Order date">
          <input className="input" type="date" value={date} max={todayISO()} onChange={(e) => { setDate(e.target.value); setDone({}); setErrors({}) }} />
        </Field>
        {data && (
          <span className="muted small" style={{ alignSelf: 'center' }}>
            {orders.length} pending · {rupees(total)}{confirmedCount ? ` · ${confirmedCount} confirmed just now` : ''}
          </span>
        )}
        {orders.length > 1 && (
          <Button style={{ marginLeft: 'auto' }} disabled={busy != null} onClick={confirmAll}>{busy === 'all' ? 'Confirming…' : `Confirm all ${orders.length}`}</Button>
        )}
      </div>

      <ErrorBox error={error} onRetry={reload} />
      {loading && !data && <p className="muted">Loading orders…</p>}
      {data && orders.length === 0 && (
        <Empty>{confirmedCount ? `All orders for ${dateShort(date)} are confirmed.` : `No orders waiting for confirmation on ${dateShort(date)}.`}</Empty>
      )}

      <div className="confirm-list">
        {orders.map((o) => (
          <div key={o.order_id} className="card confirm-card">
            <div className="confirm-head">
              <div>
                <strong>Order #{o.order_id}</strong> <span className="door">{door(o)}</span>
              </div>
              <strong>{rupees(o.total)}</strong>
            </div>
            <ul className="order-lines">
              {o.items.map((i, k) => (
                <li key={k}><span>{i.quantity} × {i.name}</span><span className="muted">{i.amount == null ? '–' : rupees(i.amount)}</span></li>
              ))}
            </ul>
            {errors[o.order_id] && <div className="error">{errors[o.order_id]}</div>}
            <Button onClick={() => confirm(o)} disabled={busy != null}>{busy === o.order_id ? 'Confirming…' : 'Confirm'}</Button>
          </div>
        ))}
      </div>
    </>
  )
}
