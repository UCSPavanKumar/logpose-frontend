import { useLocal } from '../api/localStore.js'
import { Banner, Empty, PageHeader } from '../components/ui.jsx'
import { dateShort } from '../lib.js'

// Until GET /inventory/all exists, estimate stock from what this browser has recorded:
// purchases (in) minus wastage (out). Sales don't reduce stock because there are no recipes linking dishes to ingredients yet.
function estimate(purchases, wastage) {
  const map = new Map()
  const key = (name, unit) => `${name.trim().toLowerCase()}|${unit}`
  for (const p of purchases) {
    const k = key(p.name, p.metric)
    const row = map.get(k) ?? { name: p.name, unit: p.metric, bought: 0, wasted: 0, last: p.purchased_on }
    row.bought += Number(p.quantity) || 0
    if (p.purchased_on > row.last) row.last = p.purchased_on
    map.set(k, row)
  }
  for (const w of wastage) {
    const k = key(w.name, w.metric)
    const row = map.get(k) ?? { name: w.name, unit: w.metric, bought: 0, wasted: 0, last: w.wasted_on }
    row.wasted += Number(w.quantity) || 0
    if (w.wasted_on > row.last) row.last = w.wasted_on
    map.set(k, row)
  }
  return [...map.values()].map((r) => ({ ...r, left: r.bought - r.wasted })).sort((a, b) => a.left - b.left)
}

export default function Inventory() {
  const purchases = useLocal('purchases')
  const wastage = useLocal('wastage')
  const rows = estimate(purchases, wastage)

  return (
    <>
      <PageHeader title="Inventory">What's in the store room right now.</PageHeader>
      <Banner kind="local">
        The server already keeps stock in the <code>inventory</code> table (each purchase adds to it), but there's no route to read it:
        <code> inv_router</code> in <code>src/inventory/routes.py</code> is empty and not mounted. Until then this page estimates stock
        from purchases and wastage recorded in this browser. Proposed route: <code>GET /inventory/all</code>.
      </Banner>
      {rows.length === 0 ? <Empty>Record a purchase to see stock here.</Empty> : (
        <div className="card table-wrap">
          <table>
            <thead><tr><th>Item</th><th className="num">Bought</th><th className="num">Wasted</th><th className="num">Estimated left</th><th>Last movement</th></tr></thead>
            <tbody>
              {rows.map((r) => (
                <tr key={r.name + r.unit}>
                  <td><strong>{r.name}</strong></td>
                  <td className="num">{r.bought} {r.unit}</td>
                  <td className="num">{r.wasted ? `${r.wasted} ${r.unit}` : '–'}</td>
                  <td className={`num ${r.left <= 0 ? 'bad' : ''}`}><strong>{r.left} {r.unit}</strong></td>
                  <td className="muted">{dateShort(r.last)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </>
  )
}
