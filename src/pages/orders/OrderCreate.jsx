import { useMemo, useState } from 'react'
import { addressApi } from '../../api/address.js'
import { menuApi } from '../../api/menu.js'
import { ordersApi } from '../../api/orders.js'
import { Button, Empty, ErrorBox, Field, PageHeader, useAsync, useToast } from '../../components/ui.jsx'
import { rupees, todayISO } from '../../lib.js'

const door = (a) => `${a.tower}-${a.floor}${String(a.house_no).padStart(2, '0')}`
const byFlat = (a, b) => a.tower.localeCompare(b.tower, undefined, { numeric: true }) || a.floor - b.floor || a.house_no - b.house_no

export default function OrderCreate() {
  const addrs = useAsync(() => addressApi.list())
  const menu = useAsync(() => menuApi.list())
  const [tower, setTower] = useState('')
  const [flat, setFlat] = useState('')
  const [orderDt, setOrderDt] = useState(todayISO())
  const [cart, setCart] = useState({}) // menu_id -> qty
  const [q, setQ] = useState('')
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState(null)
  const [placed, setPlaced] = useState(null)
  const toast = useToast()

  const flats = useMemo(() => [...(addrs.data || [])].sort(byFlat), [addrs.data])
  const towers = useMemo(() => [...new Set(flats.map((a) => a.tower))], [flats])
  const flatChoices = flats.filter((a) => !tower || a.tower === tower)
  const chosenFlat = flats.find((a) => a.addr_id === flat)

  const dishes = useMemo(() => [...(menu.data || [])].filter((m) => m.is_available).sort((a, b) => a.name.localeCompare(b.name)), [menu.data])
  const needle = q.trim().toLowerCase()
  const shownDishes = dishes.filter((m) => !needle || m.name.toLowerCase().includes(needle) || (m.subtitle || '').toLowerCase().includes(needle))

  const lines = Object.entries(cart).filter(([, n]) => n > 0).map(([id, qty]) => {
    const m = dishes.find((d) => d.id === id) || (menu.data || []).find((d) => d.id === id)
    return { menu_id: id, qty, name: m?.name ?? 'Unknown dish', price: Number(m?.price ?? 0) }
  })
  const total = lines.reduce((s, l) => s + l.qty * l.price, 0)
  const count = lines.reduce((s, l) => s + l.qty, 0)

  const setQty = (id, n) => setCart((c) => { const next = { ...c }; if (n > 0) next[id] = Math.min(n, 99); else delete next[id]; return next })

  async function submit(e) {
    e.preventDefault()
    setError(null)
    if (!flat) { setError(new Error('Choose the flat this order is for.')); return }
    if (!lines.length) { setError(new Error('Add at least one dish.')); return }
    setSaving(true)
    try {
      const res = await ordersApi.create({ flat, order_dt: orderDt, lines })
      setPlaced({ order_id: res?.order_id ?? res?.recipe_id, flat: chosenFlat, count, total })
      toast(`Order created for ${chosenFlat ? door(chosenFlat) : 'flat'}`)
      setCart({}); setQ('')
    } catch (err) {
      setError(err)
    } finally {
      setSaving(false)
    }
  }

  return (
    <>
      <PageHeader title="Create order">One order per flat, with as many dishes as needed.</PageHeader>
      {placed && (
        <div className="notice">
          Order{placed.order_id != null ? <> <strong>#{placed.order_id}</strong></> : ''} created for{' '}
          <strong>{placed.flat ? `${door(placed.flat)} (${placed.flat.name})` : 'the flat'}</strong>: {placed.count} dish{placed.count === 1 ? '' : 'es'}, {rupees(placed.total)}.
        </div>
      )}

      <form className="order-grid" onSubmit={submit}>
        <div className="stack">
          <div className="card form">
            <h2>1. Flat and date</h2>
            <ErrorBox error={addrs.error} onRetry={addrs.reload} />
            <div className="row-3">
              <Field label="Tower">
                <select className="input" value={tower} onChange={(e) => { setTower(e.target.value); setFlat('') }} disabled={!addrs.data}>
                  <option value="">All towers</option>
                  {towers.map((t) => <option key={t} value={t}>Tower {t}</option>)}
                </select>
              </Field>
              <Field label="Flat" hint={chosenFlat ? `${chosenFlat.name}${chosenFlat.contact_no ? ` · ${chosenFlat.contact_no}` : ''}` : undefined}>
                <select className="input" value={flat} onChange={(e) => setFlat(e.target.value)} disabled={!addrs.data} required>
                  <option value="">{addrs.loading ? 'Loading…' : flats.length ? 'Choose a flat' : 'No addresses yet'}</option>
                  {flatChoices.map((a) => <option key={a.addr_id} value={a.addr_id}>{door(a)} · {a.name}</option>)}
                </select>
              </Field>
              <Field label="Order date">
                <input className="input" type="date" required value={orderDt} onChange={(e) => setOrderDt(e.target.value)} />
              </Field>
            </div>
          </div>

          <div className="card form">
            <div className="section-head" style={{ margin: 0 }}>
              <h2 style={{ margin: 0 }}>2. Dishes</h2>
              <span className="muted small">Only available dishes are listed</span>
            </div>
            <input className="input" type="search" placeholder="Search dishes" value={q} onChange={(e) => setQ(e.target.value)} aria-label="Search dishes" />
            <ErrorBox error={menu.error} onRetry={menu.reload} />
            {menu.loading && !menu.data && <p className="muted">Loading menu…</p>}
            {menu.data && dishes.length === 0 && <Empty>No dishes are available right now.</Empty>}
            {menu.data && dishes.length > 0 && shownDishes.length === 0 && <Empty>No dishes match.</Empty>}
            <ul className="dish-list">
              {shownDishes.map((m) => {
                const n = cart[m.id] || 0
                return (
                  <li key={m.id} className={n ? 'row-on' : ''}>
                    <div className="dish-info">
                      <strong>{m.name}</strong>{m.is_chefs_special && <span className="star"> ★</span>}
                      <div className="muted small">{m.subtitle}</div>
                    </div>
                    <span className="dish-price">{rupees(m.price)}</span>
                    {n === 0 ? (
                      <Button type="button" variant="ghost" className="btn-sm" onClick={() => setQty(m.id, 1)}>Add</Button>
                    ) : (
                      <div className="stepper" role="group" aria-label={`Quantity of ${m.name}`}>
                        <button type="button" onClick={() => setQty(m.id, n - 1)} aria-label="One less">−</button>
                        <span>{n}</span>
                        <button type="button" onClick={() => setQty(m.id, n + 1)} aria-label="One more">+</button>
                      </div>
                    )}
                  </li>
                )
              })}
            </ul>
          </div>
        </div>

        <aside className="card form order-summary">
          <h2>Order summary</h2>
          <div className="muted small">
            {chosenFlat ? <>For <strong className="door">{door(chosenFlat)}</strong> {chosenFlat.name}</> : 'No flat chosen'}
          </div>
          {lines.length === 0 ? <p className="muted small">No dishes added yet.</p> : (
            <table className="edit-table">
              <tbody>
                {lines.map((l) => (
                  <tr key={l.menu_id}>
                    <td>{l.qty} × {l.name}</td>
                    <td className="num">{rupees(l.qty * l.price)}</td>
                    <td className="num" style={{ width: 28 }}>
                      <button type="button" className="link danger" onClick={() => setQty(l.menu_id, 0)} aria-label={`Remove ${l.name}`}>✕</button>
                    </td>
                  </tr>
                ))}
              </tbody>
              <tfoot>
                <tr><td><strong>Total ({count})</strong></td><td className="num"><strong className="cost-total">{rupees(total)}</strong></td><td /></tr>
              </tfoot>
            </table>
          )}
          <ErrorBox error={error} />
          <Button type="submit" disabled={saving || !lines.length || !flat}>{saving ? 'Creating…' : 'Create order'}</Button>
          {lines.length > 0 && <Button type="button" variant="ghost" onClick={() => setCart({})}>Clear dishes</Button>}
        </aside>
      </form>
    </>
  )
}
