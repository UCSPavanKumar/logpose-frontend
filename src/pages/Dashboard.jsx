import { useMemo, useState } from 'react'
import { dashboardApi } from '../api/dashboard.js'
import { Button, Empty, ErrorBox, PageHeader, Stat, useAsync } from '../components/ui.jsx'
import LineChart from '../components/LineChart.jsx'
import PairedBars from '../components/PairedBars.jsx'
import Pie3D from '../components/Pie3D.jsx'
import { dateShort, rupees, todayISO } from '../lib.js'

const RANGES = [['7', 'Last 7 days'], ['30', 'Last 30 days'], ['90', 'Last 90 days'], ['all', 'All time']]
const addDays = (iso, n) => { const d = new Date(iso + 'T00:00:00'); d.setDate(d.getDate() + n); return d.toLocaleDateString('en-CA') }
const compactRupees = (v) => (v >= 100000 ? `₹${(v / 100000).toFixed(v % 100000 ? 1 : 0)}L` : v >= 1000 ? `₹${(v / 1000).toFixed(v % 1000 ? 1 : 0)}k` : `₹${Math.round(v)}`)

// Flat-wise orders: one row per flat, items and amount side by side. Shows exactly what the API returns.
function FlatWise({ showTable }) {
  const { data, error, loading, reload } = useAsync(() => dashboardApi.flatWiseOrders())
  const [limit, setLimit] = useState(10)
  const rows = (data || [])
    .map((r) => ({ key: r.flat, label: r.flat, a: Number(r.no_of_orders), b: Number(r.total_amount) }))
    .sort((x, y) => y.b - x.b)
  const shown = rows.slice(0, limit)

  return (
    <div className="card chart-card">
      <div className="section-head" style={{ margin: '0 0 .5rem' }}>
        <h2 style={{ margin: 0 }}>Orders by flat</h2>
        {rows.length > 10 && (
          <button type="button" className="chip" onClick={() => setLimit(limit === 10 ? rows.length : 10)}>
            {limit === 10 ? `Show all ${rows.length}` : 'Top 10 only'}
          </button>
        )}
      </div>
      <ErrorBox error={error} onRetry={reload} />
      {loading && !data && <p className="muted">Loading…</p>}
      {data && rows.length === 0 && <Empty>No orders yet.</Empty>}
      {rows.length > 0 && (showTable ? (
        <table>
          <thead><tr><th>Flat</th><th className="num">Items</th><th className="num">Amount</th></tr></thead>
          <tbody>{rows.map((r) => <tr key={r.key}><td>{r.label}</td><td className="num">{r.a}</td><td className="num">{rupees(r.b)}</td></tr>)}</tbody>
        </table>
      ) : (
        <PairedBars label="Items and amount by flat" rows={shown} measures={[
          { key: 'a', title: 'Items', color: '#f47230', format: (v) => v.toLocaleString('en-IN') },
          { key: 'b', title: 'Amount', color: '#257de0', format: rupees },
        ]} />
      ))}
    </div>
  )
}

// Item-wise count as a tilted pie: slices sized by portions; amount shown in the legend and tooltip.
// Up to 7 items get their own slice (fixed palette order); the rest fold into "Other".
const PIE_COLORS = ['#257de0', '#f47230', '#00b894', '#f2a600', '#ee7fac', '#008a17', '#6a4ce2']
const OTHER_COLOR = '#9c9c9c'
function ItemWise({ showTable }) {
  const { data, error, loading, reload } = useAsync(() => dashboardApi.itemWiseCount())
  const rows = (data || [])
    .map((r) => ({ key: r.recipe_name, label: r.recipe_name, a: Number(r.no_of_orders) || 0, b: Number(r.amount) || 0 }))
    .filter((r) => r.a > 0)
    .sort((x, y) => y.a - x.a || y.b - x.b)
  const head = rows.length > 8 ? rows.slice(0, 7) : rows
  const rest = rows.length > 8 ? rows.slice(7) : []
  const slices = head.map((r, i) => ({ key: r.key, label: r.label, value: r.a, color: PIE_COLORS[i % PIE_COLORS.length], detail: rupees(r.b) }))
  if (rest.length) slices.push({ key: '__other', label: `Other (${rest.length} items)`, value: rest.reduce((s, r) => s + r.a, 0), color: OTHER_COLOR, detail: rupees(rest.reduce((s, r) => s + r.b, 0)) })

  return (
    <div className="card chart-card">
      <h2>Portions by menu item</h2>
      <ErrorBox error={error} onRetry={reload} />
      {loading && !data && <p className="muted">Loading…</p>}
      {data && rows.length === 0 && <Empty>No orders yet.</Empty>}
      {rows.length > 0 && (showTable ? (
        <table>
          <thead><tr><th>Menu item</th><th className="num">Portions</th><th className="num">Share</th><th className="num">Amount</th></tr></thead>
          <tbody>{rows.map((r) => {
            const tot = rows.reduce((s, x) => s + x.a, 0)
            return <tr key={r.key}><td>{r.label}</td><td className="num">{r.a}</td><td className="num">{Math.round((r.a / tot) * 100)}%</td><td className="num">{rupees(r.b)}</td></tr>
          })}</tbody>
        </table>
      ) : (
        <Pie3D label="Share of portions by menu item" slices={slices} format={(v) => `${v.toLocaleString('en-IN')} portion${v === 1 ? '' : 's'}`} />
      ))}
    </div>
  )
}

export default function Dashboard() {
  const { data, error, loading, reload } = useAsync(() => dashboardApi.dayWiseOrders())
  const [range, setRange] = useState('30')
  const [showTable, setShowTable] = useState(false)

  // Only the dates the API returns are shown; the range picker just limits how far back they go.
  const days = useMemo(() => {
    if (!data) return []
    const from = range === 'all' ? '' : addDays(todayISO(), -(Number(range) - 1))
    return [...data]
      .map((r) => ({ date: String(r.order_date).slice(0, 10), orders: Number(r.no_of_orders), revenue: Number(r.total_amount) }))
      .filter((d) => d.date >= from)
      .sort((a, b) => a.date.localeCompare(b.date))
  }, [data, range])

  const revenue = days.reduce((s, d) => s + d.revenue, 0)
  const orders = days.reduce((s, d) => s + d.orders, 0)
  const best = days.reduce((b, d) => (d.revenue > (b?.revenue ?? -1) ? d : b), null)
  const today = days.find((d) => d.date === todayISO())

  return (
    <>
      <PageHeader title="Dashboard" actions={<Button variant="ghost" onClick={reload} disabled={loading}>{loading ? 'Loading…' : 'Refresh'}</Button>}>
        Sales and revenue across the kitchen.
      </PageHeader>

      <div className="toolbar">
        <div className="presets" style={{ marginLeft: 0 }} role="group" aria-label="Date range">
          {RANGES.map(([k, l]) => <button key={k} type="button" className={`chip ${range === k ? 'chip-on' : ''}`} onClick={() => setRange(k)}>{l}</button>)}
        </div>
        <label className="switch" style={{ marginLeft: 'auto' }}><input type="checkbox" checked={showTable} onChange={(e) => setShowTable(e.target.checked)} /><span>Show as table</span></label>
      </div>

      <ErrorBox error={error} onRetry={reload} />
      {loading && !data && <p className="muted">Loading…</p>}
      {data && data.length === 0 && <Empty>No orders yet, so there's nothing to chart.</Empty>}
      {data && data.length > 0 && days.length === 0 && <Empty>No orders in this date range. Try a longer range.</Empty>}

      {days.length > 0 && (
        <>
          <div className="stats" style={{ marginTop: 0 }}>
            <Stat label="Revenue" value={rupees(revenue)} sub={`${dateShort(days[0].date)} to ${dateShort(days.at(-1).date)}`} />
            <Stat label="Orders" value={orders.toLocaleString('en-IN')} sub={`over ${days.length} day${days.length === 1 ? '' : 's'} with orders`} />
            <Stat label="Average order value" value={orders ? rupees(revenue / orders) : '–'} />
            <Stat label="Today" value={today ? rupees(today.revenue) : '–'} sub={today ? `${today.orders} orders` : 'No orders yet today'} />
            <Stat label="Best day" value={best && best.revenue > 0 ? rupees(best.revenue) : '–'} sub={best && best.revenue > 0 ? dateShort(best.date) : ''} />
          </div>

          {showTable ? (
            <div className="card table-wrap">
              <table>
                <thead><tr><th>Date</th><th className="num">Orders</th><th className="num">Revenue</th></tr></thead>
                <tbody>
                  {[...days].reverse().map((d) => (
                    <tr key={d.date}><td>{dateShort(d.date)}</td><td className="num">{d.orders}</td><td className="num">{rupees(d.revenue)}</td></tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <div className="chart-grid">
              <div className="card chart-card">
                <h2>Revenue per day</h2>
                <LineChart label="Revenue per day" format={compactRupees}
                  points={days.map((d) => ({ x: d.date, y: d.revenue, extra: `${d.orders} order${d.orders === 1 ? '' : 's'}` }))} />
              </div>
              <div className="card chart-card">
                <h2>Orders per day</h2>
                <LineChart label="Orders per day" format={(v) => (Number.isInteger(v) ? String(v) : v.toFixed(1))}
                  points={days.map((d) => ({ x: d.date, y: d.orders, extra: rupees(d.revenue) }))} />
              </div>
            </div>
          )}
        </>
      )}

      <div style={{ marginTop: '1rem' }}><ItemWise showTable={showTable} /></div>
      <div style={{ marginTop: '1rem' }}><FlatWise showTable={showTable} /></div>
    </>
  )
}
