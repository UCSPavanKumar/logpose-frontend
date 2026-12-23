import { useEffect, useMemo, useState } from 'react'
import { purchasesApi } from '../api/purchases.js'
import { inventoryApi } from '../api/inventory.js'
import { Button, Empty, ErrorBox, Field, PageHeader, Stat, useToast } from '../components/ui.jsx'
import { UNITS, dateOnly, dateShort, monthStartISO, rupees, todayISO } from '../lib.js'

const blank = () => ({ name: '', quantity: '', metric: 'kg', price: '', purchased_on: todayISO() })
const daysAgo = (n) => { const d = new Date(); d.setDate(d.getDate() - n); return d.toLocaleDateString('en-CA') }
const PRESETS = [
  ['Today', () => [todayISO(), todayISO()]],
  ['Last 7 days', () => [daysAgo(6), todayISO()]],
  ['This month', () => [monthStartISO(), todayISO()]],
]

function PurchaseFields({ form, setForm, required = true, hideItem = false }) {
  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value })
  return (
    <>
      {!hideItem && <Field label="Item"><input className="input" required={required} minLength={2} maxLength={50} value={form.name} onChange={set('name')} placeholder="e.g. Onion" /></Field>}
      <div className="row">
        <Field label="Quantity" hint="Whole numbers (backend stores an integer)">
          <input className="input" type="number" min="1" step="1" required={required} value={form.quantity} onChange={set('quantity')} />
        </Field>
        {hideItem ? (
          <Field label="Unit"><input className="input" readOnly value={form.metric} /></Field>
        ) : (
          <Field label="Unit">
            <select className="input" value={form.metric} onChange={set('metric')}>
              {!required && <option value="">(unchanged)</option>}
              {UNITS.map((u) => <option key={u}>{u}</option>)}
              {form.metric && !UNITS.includes(form.metric) && <option>{form.metric}</option>}
            </select>
          </Field>
        )}
      </div>
      <div className="row">
        <Field label="Total price (₹)"><input className="input" type="number" min="0" step="0.01" required={required} value={form.price} onChange={set('price')} /></Field>
        <Field label="Purchased on"><input className="input" type="date" required={required} value={form.purchased_on} onChange={set('purchased_on')} /></Field>
      </div>
    </>
  )
}

/* ---------- new purchase ---------- */
const NEW = '__new__'
const keyOf = (name, metric) => `${String(name).trim().toLowerCase()}|${String(metric).trim().toLowerCase()}`

function NewPurchase({ onSaved }) {
  const [form, setForm] = useState(blank)
  const [pick, setPick] = useState('')          // '' = nothing chosen, NEW = new item, else inv_id
  const [inventory, setInventory] = useState([])
  const [invError, setInvError] = useState(null)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState(null)
  const toast = useToast()

  const loadInventory = () =>
    inventoryApi.list().then((rows) => { setInventory(rows ?? []); setInvError(null) }).catch(setInvError)
  useEffect(() => { loadInventory() }, [])

  // One option per item+unit (older data can hold duplicate rows), sorted by name.
  const items = useMemo(() => {
    const seen = new Map()
    for (const r of inventory) {
      const k = keyOf(r.name, r.metric)
      if (!seen.has(k)) seen.set(k, { ...r })
      else seen.get(k).avl_qty += Number(r.avl_qty || 0)
    }
    return [...seen.values()].sort((a, b) => a.name.localeCompare(b.name))
  }, [inventory])

  const chosen = items.find((i) => i.inv_id === pick)
  const isNew = pick === NEW
  // A "new" item whose name and unit already exist in inventory.
  const clash = isNew && form.name.trim() && items.find((i) => keyOf(i.name, i.metric) === keyOf(form.name, form.metric))

  function choose(e) {
    const v = e.target.value
    setPick(v); setError(null)
    const it = items.find((i) => i.inv_id === v)
    if (it) setForm({ ...form, name: it.name, metric: it.metric })
    else if (v === NEW) setForm({ ...form, name: '', metric: 'kg' })
  }

  async function submit(e) {
    e.preventDefault()
    if (!pick) { setError(new Error('Choose an inventory item, or "New item".')); return }
    setSaving(true); setError(null)
    try {
      const body = chosen ? { ...form, inv_id: chosen.inv_id, name: chosen.name, metric: chosen.metric } : form
      const saved = await purchasesApi.add(body)
      toast(`Saved ${saved.quantity} ${saved.metric} of ${saved.name}`)
      setForm({ ...blank(), purchased_on: form.purchased_on })
      setPick('')
      onSaved(saved)
      loadInventory()
    } catch (err) {
      setError(err)
    } finally {
      setSaving(false)
    }
  }

  return (
    <form className="card form" onSubmit={submit}>
      <h2>New purchase</h2>
      <Field label="Inventory item" hint={isNew ? 'Not in the list? Enter its details below.' : 'Pick the item you bought. Its stock goes up by the quantity.'}>
        <select className="input" value={pick} onChange={choose} required>
          <option value="" disabled>Choose an item…</option>
          <option value={NEW}>+ New item (not in inventory)</option>
          {items.map((i) => (
            <option key={i.inv_id} value={i.inv_id}>{i.name} ({i.metric}), in stock {i.avl_qty}</option>
          ))}
        </select>
      </Field>
      {invError && <p className="muted small">Could not load inventory ({invError.message}). You can still add a new item.</p>}
      {pick && <PurchaseFields form={form} setForm={setForm} hideItem={!isNew} />}
      {clash && (
        <p className="muted small">
          {clash.name} ({clash.metric}) is already in inventory.{' '}
          <button type="button" className="link" onClick={() => setPick(clash.inv_id)}>Use the existing item</button>
        </p>
      )}
      <ErrorBox error={error} />
      <Button type="submit" disabled={saving || !pick}>{saving ? 'Saving…' : 'Save purchase'}</Button>
    </form>
  )
}

/* ---------- update purchase (modal) ---------- */
function EditPurchase({ row, onClose, onSaved }) {
  // row is null when updating by ID from scratch
  const [id, setId] = useState(row?.u_id ?? '')
  const [form, setForm] = useState(row
    ? { name: row.name, quantity: row.quantity, metric: row.metric, price: row.price, purchased_on: dateOnly(row.purchased_on) }
    : { name: '', quantity: '', metric: '', price: '', purchased_on: '' })
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState(null)
  const toast = useToast()

  async function submit(e) {
    e.preventDefault()
    // Send only what changed (or, with no row, only what was filled in).
    const patch = {}
    for (const k of Object.keys(form)) {
      const was = row ? (k === 'purchased_on' ? dateOnly(row[k]) : row[k]) : ''
      if (form[k] !== '' && String(form[k]) !== String(was)) patch[k] = form[k]
    }
    if (Object.keys(patch).length === 0) { setError(new Error('Nothing changed.')); return }
    setSaving(true); setError(null)
    try {
      const saved = await purchasesApi.update(id.trim(), patch)
      toast(`Updated ${saved.name}`)
      onSaved({ ...row, ...saved, u_id: saved.u_id ?? id.trim() })
      onClose()
    } catch (err) {
      setError(err.status === 404 ? new Error('No purchase with that ID.') : err)
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="overlay" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <form className="card form modal" onSubmit={submit}>
        <h2>{row ? `Update ${row.name}` : 'Update a purchase'}</h2>
        <Field label="Purchase ID" hint={row?.u_id ? undefined : 'Easier: use Edit on a row in the list below. Otherwise paste the u_id.'}>
          <input className="input mono" required readOnly={!!row?.u_id} value={id} onChange={(e) => setId(e.target.value)} placeholder="uuid" />
        </Field>
        {!row && <p className="muted small">Fill in only the fields you want to change.</p>}
        <PurchaseFields form={form} setForm={setForm} required={false} />
        <ErrorBox error={error} />
        <div className="row">
          <Button type="submit" disabled={saving}>{saving ? 'Saving…' : 'Save changes'}</Button>
          <Button type="button" variant="ghost" onClick={onClose}>Cancel</Button>
        </div>
        <p className="muted small">Changing a quantity here does not adjust stock on the server.</p>
      </form>
    </div>
  )
}

/* ---------- table ---------- */
function PurchaseTable({ rows, onEdit, showTotal }) {
  const total = rows.reduce((s, p) => s + Number(p.price || 0), 0)
  return (
    <div className="card table-wrap">
      <table>
        <thead><tr><th>Date</th><th>Item</th><th className="num">Qty</th><th className="num">Price</th><th className="num">Per unit</th><th /></tr></thead>
        <tbody>
          {rows.map((p, i) => (
            <tr key={p.u_id ?? i}>
              <td>{dateShort(p.purchased_on)}</td>
              <td><strong>{p.name}</strong></td>
              <td className="num">{p.quantity} {p.metric}</td>
              <td className="num">{rupees(p.price)}</td>
              <td className="num muted">{p.quantity ? `${rupees(p.price / p.quantity)}/${p.metric}` : '–'}</td>
              <td className="num"><button className="link" onClick={() => onEdit(p)}>Edit</button></td>
            </tr>
          ))}
        </tbody>
        {showTotal && <tfoot><tr><td colSpan={3}><strong>Total</strong></td><td className="num"><strong>{rupees(total)}</strong></td><td colSpan={2} /></tr></tfoot>}
      </table>
    </div>
  )
}

/* ---------- page ---------- */
export default function Purchases() {
  const [range, setRange] = useState([monthStartISO(), todayISO()])
  const [rows, setRows] = useState(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState(null)
  const [editing, setEditing] = useState(undefined) // undefined = closed, null = by ID, row = that row
  const [latest, setLatest] = useState(null)
  const [latestError, setLatestError] = useState(null)

  async function loadLatest() {
    setLatestError(null)
    try {
      const data = await purchasesApi.latest()
      // Server already sorts newest first; sort again so the order holds even if that changes.
      setLatest([...data].sort((a, b) => String(b.purchased_on).localeCompare(String(a.purchased_on))).slice(0, 10))
    } catch (err) {
      setLatest(null)
      setLatestError(err)
    }
  }
  function refreshAll() { loadLatest(); if (rows) search() }

  async function search(from = range[0], to = range[1]) {
    if (from > to) { setError(new Error('"From" date is after "To" date.')); return }
    setLoading(true); setError(null)
    try {
      const data = await purchasesApi.between(from, to)
      setRows([...data].sort((a, b) => String(b.purchased_on).localeCompare(String(a.purchased_on))))
    } catch (err) {
      setRows(null)
      setError(err.status === 404
        ? new Error("The backend doesn't have the date-range route switched on yet. It's commented out at the bottom of src/purchases/routes.py.")
        : err)
    } finally {
      setLoading(false)
    }
  }
  useEffect(() => { search(); loadLatest() }, []) // eslint-disable-line react-hooks/exhaustive-deps

  function preset(fn) { const r = fn(); setRange(r); search(...r) }
  const inRange = (d) => { const x = dateOnly(d); return x >= range[0] && x <= range[1] }

  const total = (rows || []).reduce((s, p) => s + Number(p.price || 0), 0)

  return (
    <>
      <PageHeader title="Purchases" actions={<Button variant="ghost" onClick={() => setEditing(null)}>Update by ID</Button>}>
        Record what you bought, look up purchases between two dates, and correct mistakes.
      </PageHeader>

      <div className="grid-2">
        <NewPurchase onSaved={(saved) => { loadLatest(); if (rows && inRange(saved.purchased_on)) search() }} />
        <div className="stack">
          <Stat label="Spent in selected dates" value={rows ? rupees(total) : '–'} sub={`${dateShort(range[0])} to ${dateShort(range[1])}`} />
          <Stat label="Purchases in selected dates" value={rows ? rows.length : '–'} />
        </div>
      </div>

      <div className="section-head">
        <h2 className="section">Latest 10 purchases</h2>
        <Button variant="ghost" onClick={loadLatest}>Refresh</Button>
      </div>
      <ErrorBox error={latestError} onRetry={loadLatest} />
      {latest && latest.length === 0 && <Empty>No purchases recorded yet.</Empty>}
      {latest && latest.length > 0 && <PurchaseTable rows={latest} onEdit={setEditing} />}

      <h2 className="section">Purchases between dates</h2>
      <form className="card filter" onSubmit={(e) => { e.preventDefault(); search() }}>
        <Field label="From"><input className="input" type="date" required value={range[0]} onChange={(e) => setRange([e.target.value, range[1]])} /></Field>
        <Field label="To"><input className="input" type="date" required value={range[1]} onChange={(e) => setRange([range[0], e.target.value])} /></Field>
        <Button type="submit" disabled={loading}>{loading ? 'Loading…' : 'Show purchases'}</Button>
        <div className="presets">
          {PRESETS.map(([label, fn]) => <button type="button" key={label} className="chip" onClick={() => preset(fn)}>{label}</button>)}
        </div>
      </form>

      <ErrorBox error={error} onRetry={() => search()} />
      {rows && rows.length === 0 && <Empty>No purchases between these dates.</Empty>}
      {rows && rows.length > 0 && <PurchaseTable rows={rows} onEdit={setEditing} showTotal />}

      {editing !== undefined && (
        <EditPurchase
          row={editing}
          onClose={() => setEditing(undefined)}
          onSaved={() => refreshAll()}
        />
      )}
    </>
  )
}
