import { useMemo, useState } from 'react'
import { inventoryApi } from '../api/inventory.js'
import { Button, Empty, ErrorBox, PageHeader, useAsync } from '../components/ui.jsx'

// Reorder thresholds per unit. Below this, the item shows as Low.
// g, ml and pcs are as specified. kg and L are GUESSES (same amounts as 1000 g / 1000 ml).
// Any other unit gets no threshold.
const THRESHOLDS = [
  { units: ['g', 'gm', 'gms', 'gram', 'grams'], min: 1000, label: '1000 g' },
  { units: ['ml', 'mls'], min: 1000, label: '1000 ml' },
  { units: ['pcs', 'pc', 'piece', 'pieces', 'nos'], min: 10, label: '10 pcs' },
  { units: ['kg', 'kgs'], min: 1, label: '1 kg' },
  { units: ['l', 'ltr', 'litre', 'liter', 'litres', 'liters'], min: 1, label: '1 L' },
]
export function thresholdFor(metric) {
  const u = (metric || '').trim().toLowerCase()
  return THRESHOLDS.find((t) => t.units.includes(u)) ?? null
}

// Bar: full width = 2x threshold, so the threshold line sits in the middle.
function ThresholdBar({ qty, metric }) {
  const t = thresholdFor(metric)
  if (!t) return <span className="muted small">No threshold for this unit</span>
  const low = qty < t.min
  const pct = Math.max(0, Math.min(100, (qty / (t.min * 2)) * 100))
  return (
    <div className="tbar-wrap" title={`Threshold ${t.label}`}>
      <div className="tbar" role="meter" aria-valuemin={0} aria-valuemax={t.min * 2} aria-valuenow={qty} aria-label={`Stock against ${t.label} threshold`}>
        <div className={`tbar-fill ${low ? 'tbar-low' : 'tbar-ok'}`} style={{ width: `${pct}%` }} />
        <div className="tbar-mark" />
      </div>
      <span className={`tbar-label ${low ? 'bad' : 'good'}`}>{low ? 'Low' : 'OK'}</span>
      <span className="muted small">min {t.label}</span>
    </div>
  )
}

// The backend currently inserts a new inventory row on every purchase (its upsert keys on inv_id),
// so the same item can come back several times. Merge rows with the same name and unit and add them up.
function merge(rows) {
  const map = new Map()
  for (const r of rows) {
    const key = `${r.name.trim().toLowerCase()}|${r.metric ?? ''}`
    const cur = map.get(key)
    if (cur) { cur.avl_qty += Number(r.avl_qty) || 0; cur.entries += 1 }
    else map.set(key, { ...r, name: r.name.trim(), avl_qty: Number(r.avl_qty) || 0, entries: 1 })
  }
  return [...map.values()].sort((a, b) => a.name.localeCompare(b.name))
}

export default function Inventory() {
  const { data, error, loading, reload } = useAsync(() => inventoryApi.list())
  const [q, setQ] = useState('')
  const items = useMemo(() => merge(data || []), [data])

  const lowCount = items.filter((i) => { const t = thresholdFor(i.metric); return t && i.avl_qty < t.min }).length

  // Search runs on the loaded table, not on the server.
  const needle = q.trim().toLowerCase()
  const shown = needle ? items.filter((i) => i.name.toLowerCase().includes(needle) || (i.metric || '').toLowerCase() === needle) : items

  return (
    <>
      <PageHeader title="Inventory" actions={<Button variant="ghost" onClick={reload} disabled={loading}>{loading ? 'Loading…' : 'Refresh'}</Button>}>
        Everything in the kitchen store, as the server tracks it. Recording a purchase adds to these quantities.
      </PageHeader>

      <div className="toolbar">
        <input className="input search" type="search" placeholder="Search items" value={q} onChange={(e) => setQ(e.target.value)} aria-label="Search inventory" />
        {data && <span className="muted small">{needle ? `${shown.length} of ${items.length} items` : `${items.length} items`}</span>}
        {lowCount > 0 && <span className="pill-low">{lowCount} below threshold</span>}
      </div>

      <ErrorBox error={error} onRetry={reload} />
      {loading && !data && <p className="muted">Loading inventory…</p>}
      {data && items.length === 0 && <Empty>No inventory yet. Record a purchase to add items.</Empty>}
      {data && items.length > 0 && shown.length === 0 && <Empty>Nothing matches "{q}".</Empty>}
      {shown.length > 0 && (
        <div className="card table-wrap">
          <table>
            <thead><tr><th>Item</th><th className="num">Available</th><th>Unit</th><th className="tcol">Threshold</th></tr></thead>
            <tbody>
              {shown.map((i) => (
                <tr key={i.inv_id}>
                  <td>
                    <strong>{i.name}</strong>
                    {i.entries > 1 && <span className="muted small" title="The server has several rows for this item; their quantities are added together here."> · {i.entries} entries</span>}
                  </td>
                  <td className={`num ${i.avl_qty <= 0 ? 'bad' : ''}`}><strong>{i.avl_qty}</strong></td>
                  <td>{i.metric || '–'}</td>
                  <td><ThresholdBar qty={i.avl_qty} metric={i.metric} /></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </>
  )
}
