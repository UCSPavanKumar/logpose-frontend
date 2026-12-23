import { useState } from 'react'
import { wastageApi } from '../api/stubs.js'
import { useLocal } from '../api/localStore.js'
import { Banner, Button, Empty, Field, PageHeader, Stat, useToast } from '../components/ui.jsx'
import { UNITS, dateShort, rupees, todayISO } from '../lib.js'

// GUESS: common reasons. Edit to match how the kitchen talks about it.
const REASONS = ['Spoiled', 'Expired', 'Overcooked / burnt', 'Customer return', 'Spilled', 'Other']
const blank = () => ({ name: '', quantity: '', metric: 'kg', reason: 'Spoiled', est_cost: '', wasted_on: todayISO(), note: '' })

export default function Wastage() {
  const rows = useLocal('wastage')
  const purchases = useLocal('purchases')
  const [form, setForm] = useState(blank)
  const toast = useToast()
  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value })
  const knownItems = [...new Set(purchases.map((p) => p.name))]

  async function submit(e) {
    e.preventDefault()
    await wastageApi.add({ ...form, quantity: Number(form.quantity), est_cost: form.est_cost === '' ? null : Number(form.est_cost) })
    toast(`Logged ${form.quantity} ${form.metric} of ${form.name} as wasted`)
    setForm({ ...blank(), wasted_on: form.wasted_on })
  }

  const month = new Date().toISOString().slice(0, 7)
  const monthRows = rows.filter((r) => r.wasted_on.startsWith(month))
  const byReason = Object.entries(monthRows.reduce((m, r) => ({ ...m, [r.reason]: (m[r.reason] || 0) + 1 }), {})).sort((a, b) => b[1] - a[1])

  return (
    <>
      <PageHeader title="Wastage">Log what gets thrown away and why.</PageHeader>
      <Banner kind="local">
        No wastage route on the backend yet, so entries stay in this browser. Proposed: <code>POST /wastage/add</code> that also calls
        <code> InventoryService.decrement_inventory</code> (it already exists), and <code>GET /wastage/all</code>.
      </Banner>

      <div className="grid-2">
        <form className="card form" onSubmit={submit}>
          <h2>Log wastage</h2>
          <Field label="Item">
            <input className="input" list="known-items" required value={form.name} onChange={set('name')} placeholder="e.g. Paneer" />
            <datalist id="known-items">{knownItems.map((n) => <option key={n} value={n} />)}</datalist>
          </Field>
          <div className="row">
            <Field label="Quantity"><input className="input" type="number" min="0" step="any" required value={form.quantity} onChange={set('quantity')} /></Field>
            <Field label="Unit"><select className="input" value={form.metric} onChange={set('metric')}>{UNITS.map((u) => <option key={u}>{u}</option>)}</select></Field>
          </div>
          <div className="row">
            <Field label="Reason"><select className="input" value={form.reason} onChange={set('reason')}>{REASONS.map((r) => <option key={r}>{r}</option>)}</select></Field>
            <Field label="Date"><input className="input" type="date" required value={form.wasted_on} onChange={set('wasted_on')} /></Field>
          </div>
          <Field label="Estimated cost (₹)" hint="Optional"><input className="input" type="number" min="0" step="0.01" value={form.est_cost} onChange={set('est_cost')} /></Field>
          <Button type="submit">Log wastage</Button>
        </form>
        <div className="stack">
          <Stat label="Wasted this month" value={rupees(monthRows.reduce((s, r) => s + (r.est_cost || 0), 0))} sub={`${monthRows.length} entries, estimated cost`} />
          <Stat label="Top reason this month" value={byReason[0]?.[0] ?? '–'} sub={byReason[0] ? `${byReason[0][1]} times` : 'Nothing logged'} />
        </div>
      </div>

      <h2 className="section">Wastage log</h2>
      {rows.length === 0 ? <Empty>Nothing logged yet.</Empty> : (
        <div className="card table-wrap">
          <table>
            <thead><tr><th>Date</th><th>Item</th><th className="num">Qty</th><th>Reason</th><th className="num">Est. cost</th><th /></tr></thead>
            <tbody>
              {rows.map((r) => (
                <tr key={r.id}>
                  <td>{dateShort(r.wasted_on)}</td><td><strong>{r.name}</strong></td><td className="num">{r.quantity} {r.metric}</td>
                  <td>{r.reason}</td><td className="num">{r.est_cost != null ? rupees(r.est_cost) : '–'}</td>
                  <td className="num"><button className="link danger" onClick={() => wastageApi.remove(r.id)}>Delete</button></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </>
  )
}
