import { useEffect, useState } from 'react'
import { salesApi } from '../api/stubs.js'
import { menuApi } from '../api/menu.js'
import { useLocal } from '../api/localStore.js'
import { Banner, Button, Empty, Field, PageHeader, Stat, useToast } from '../components/ui.jsx'
import { dateShort, rupees, todayISO } from '../lib.js'

// GUESS: the channels a cloud kitchen sells through. Edit freely.
const CHANNELS = ['Direct', 'Swiggy', 'Zomato', 'Other']
const blank = () => ({ item_name: '', menu_id: '', qty: 1, unit_price: '', channel: 'Direct', sold_on: todayISO() })

export default function Sales() {
  const sales = useLocal('sales')
  const [menu, setMenu] = useState([])
  const [form, setForm] = useState(blank)
  const toast = useToast()
  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value })

  // Use the live menu for the dish picker when the backend is up; free text otherwise.
  useEffect(() => { menuApi.list().then(setMenu, () => setMenu([])) }, [])

  function pickDish(e) {
    const m = menu.find((x) => x.id === e.target.value)
    setForm({ ...form, menu_id: m?.id ?? '', item_name: m?.name ?? '', unit_price: m?.price ?? form.unit_price })
  }

  async function submit(e) {
    e.preventDefault()
    await salesApi.add({ ...form, qty: Number(form.qty), unit_price: Number(form.unit_price) })
    toast(`Recorded ${form.qty} × ${form.item_name}`)
    setForm({ ...blank(), sold_on: form.sold_on, channel: form.channel })
  }

  const today = todayISO()
  const total = (rows) => rows.reduce((s, r) => s + r.qty * r.unit_price, 0)
  const todayRows = sales.filter((s) => s.sold_on === today)

  return (
    <>
      <PageHeader title="Sales">Log orders and see daily revenue.</PageHeader>
      <Banner kind="local">
        The backend has no sales or orders module yet, so entries are kept in this browser only. Proposed routes:
        <code> POST /sales/add</code> and <code>GET /sales/all?from=&amp;to=</code>. The stub is in <code>src/api/stubs.js</code>.
      </Banner>

      <div className="grid-2">
        <form className="card form" onSubmit={submit}>
          <h2>Record a sale</h2>
          {menu.length > 0 ? (
            <Field label="Dish">
              <select className="input" required value={form.menu_id} onChange={pickDish}>
                <option value="">Choose a dish</option>
                {menu.map((m) => <option key={m.id} value={m.id}>{m.name}</option>)}
              </select>
            </Field>
          ) : (
            <Field label="Dish" hint="Menu couldn't be loaded, so type the name"><input className="input" required value={form.item_name} onChange={set('item_name')} /></Field>
          )}
          <div className="row">
            <Field label="Quantity"><input className="input" type="number" min="1" required value={form.qty} onChange={set('qty')} /></Field>
            <Field label="Price each (₹)"><input className="input" type="number" min="0" step="0.5" required value={form.unit_price} onChange={set('unit_price')} /></Field>
          </div>
          <div className="row">
            <Field label="Channel"><select className="input" value={form.channel} onChange={set('channel')}>{CHANNELS.map((c) => <option key={c}>{c}</option>)}</select></Field>
            <Field label="Date"><input className="input" type="date" required value={form.sold_on} onChange={set('sold_on')} /></Field>
          </div>
          <Button type="submit">Record sale</Button>
        </form>
        <div className="stack">
          <Stat label="Today" value={rupees(total(todayRows))} sub={`${todayRows.reduce((s, r) => s + r.qty, 0)} dishes`} />
          <Stat label="All recorded" value={rupees(total(sales))} sub={`${sales.length} entries`} />
        </div>
      </div>

      <h2 className="section">Sales log</h2>
      {sales.length === 0 ? <Empty>No sales recorded yet.</Empty> : (
        <div className="card table-wrap">
          <table>
            <thead><tr><th>Date</th><th>Dish</th><th>Channel</th><th className="num">Qty</th><th className="num">Amount</th><th /></tr></thead>
            <tbody>
              {sales.map((s) => (
                <tr key={s.id}>
                  <td>{dateShort(s.sold_on)}</td><td><strong>{s.item_name}</strong></td><td>{s.channel}</td>
                  <td className="num">{s.qty}</td><td className="num">{rupees(s.qty * s.unit_price)}</td>
                  <td className="num"><button className="link danger" onClick={() => salesApi.remove(s.id)}>Delete</button></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </>
  )
}
