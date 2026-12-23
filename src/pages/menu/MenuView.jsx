import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { menuApi } from '../../api/menu.js'
import { Button, Empty, ErrorBox, PageHeader, useAsync } from '../../components/ui.jsx'
import { rupees } from '../../lib.js'

const FILTERS = [['all', 'All'], ['on', 'Available'], ['off', 'Unavailable'], ['special', "Chef's specials"]]

export default function MenuView() {
  const { data, error, loading, reload } = useAsync(() => menuApi.list())
  const [q, setQ] = useState('')
  const [filter, setFilter] = useState('all')

  const items = useMemo(() => [...(data || [])].sort((a, b) => a.name.localeCompare(b.name)), [data])
  const needle = q.trim().toLowerCase()
  const shown = items.filter((m) =>
    (filter === 'all' || (filter === 'on' && m.is_available) || (filter === 'off' && !m.is_available) || (filter === 'special' && m.is_chefs_special)) &&
    (!needle || [m.name, m.subtitle, m.description].some((s) => (s || '').toLowerCase().includes(needle))))
  const offCount = items.filter((m) => !m.is_available).length

  return (
    <>
      <PageHeader title="Menu" actions={<>
        <Button variant="ghost" onClick={reload} disabled={loading}>{loading ? 'Loading…' : 'Refresh'}</Button>
        <Link className="btn btn-primary" to="/menu/add">Add menu item</Link>
      </>}>
        Every dish on the menu. Search and filter work on the loaded list.
      </PageHeader>

      <div className="toolbar">
        <input className="input search" type="search" placeholder="Search dishes" value={q} onChange={(e) => setQ(e.target.value)} aria-label="Search menu" />
        <div className="presets" style={{ marginLeft: 0 }}>
          {FILTERS.map(([k, label]) => (
            <button key={k} type="button" className={`chip ${filter === k ? 'chip-on' : ''}`} onClick={() => setFilter(k)}>{label}</button>
          ))}
        </div>
        {data && <span className="muted small">{shown.length} of {items.length} dishes{offCount ? ` · ${offCount} off` : ''}</span>}
      </div>

      <ErrorBox error={error} onRetry={reload} />
      {loading && !data && <p className="muted">Loading menu…</p>}
      {data && items.length === 0 && <Empty>The menu is empty. <Link to="/menu/add">Add the first dish</Link>.</Empty>}
      {data && items.length > 0 && shown.length === 0 && <Empty>No dishes match.</Empty>}
      {shown.length > 0 && (
        <div className="card table-wrap">
          <table>
            <thead><tr><th>Dish</th><th>Description</th><th className="num">Price</th><th>Status</th><th /></tr></thead>
            <tbody>
              {shown.map((m) => (
                <tr key={m.id} className={m.is_available ? '' : 'dim'}>
                  <td>
                    <strong>{m.name}</strong>{m.is_chefs_special && <span className="star" title="Chef's special"> ★</span>}
                    <div className="muted small">{m.subtitle}</div>
                  </td>
                  <td className="muted small"><div className="clamp">{m.description}</div></td>
                  <td className="num">{rupees(m.price)}</td>
                  <td>{m.is_available ? <span className="good">Available</span> : <span className="muted">Unavailable</span>}</td>
                  <td className="num"><Link className="link" to={`/menu/update?id=${m.id}`}>Update</Link></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </>
  )
}
