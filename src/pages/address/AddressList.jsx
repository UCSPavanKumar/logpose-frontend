import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { addressApi } from '../../api/address.js'
import { Button, Empty, ErrorBox, Field, PageHeader, useAsync } from '../../components/ui.jsx'

const byFlat = (a, b) =>
  a.tower.localeCompare(b.tower, undefined, { numeric: true }) || a.floor - b.floor || a.house_no - b.house_no

export default function AddressList() {
  const { data, error, loading, reload } = useAsync(() => addressApi.list())
  const [tower, setTower] = useState('')
  const [floor, setFloor] = useState('')

  const rows = useMemo(() => [...(data || [])].sort(byFlat), [data])
  // Filter options come from the loaded addresses; floors narrow to the chosen tower.
  const towers = useMemo(() => [...new Set(rows.map((a) => a.tower))], [rows])
  const floors = useMemo(
    () => [...new Set(rows.filter((a) => !tower || a.tower === tower).map((a) => a.floor))].sort((a, b) => a - b),
    [rows, tower],
  )
  const shown = rows.filter((a) => (!tower || a.tower === tower) && (floor === '' || a.floor === Number(floor)))

  function pickTower(t) {
    setTower(t)
    // Drop a floor that doesn't exist in the new tower.
    if (floor !== '' && !rows.some((a) => (!t || a.tower === t) && a.floor === Number(floor))) setFloor('')
  }

  return (
    <>
      <PageHeader title="Addresses" actions={<>
        <Button variant="ghost" onClick={reload} disabled={loading}>{loading ? 'Loading…' : 'Refresh'}</Button>
        <Link className="btn btn-primary" to="/address">Add address</Link>
      </>}>
        Every registered flat. Filters work on the loaded list.
      </PageHeader>

      <div className="card filter">
        <Field label="Tower">
          <select className="input" value={tower} onChange={(e) => pickTower(e.target.value)}>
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
        <Button variant="ghost" type="button" disabled={!tower && floor === ''} onClick={() => { setTower(''); setFloor('') }}>Clear filters</Button>
        {data && <span className="muted small" style={{ marginLeft: 'auto' }}>{shown.length} of {rows.length} addresses</span>}
      </div>

      <ErrorBox error={error} onRetry={reload} />
      {loading && !data && <p className="muted">Loading addresses…</p>}
      {data && rows.length === 0 && <Empty>No addresses yet. <Link to="/address">Add the first one</Link>.</Empty>}
      {data && rows.length > 0 && shown.length === 0 && <Empty>No addresses for that tower and floor.</Empty>}
      {shown.length > 0 && (
        <div className="card table-wrap">
          <table>
            <thead><tr><th>Flat</th><th>Tower</th><th className="num">Floor</th><th className="num">Flat no.</th><th>Name</th><th>Contact</th><th /></tr></thead>
            <tbody>
              {shown.map((a) => (
                <tr key={a.addr_id}>
                  <td><span className="door">{a.tower}-{a.floor}{String(a.house_no).padStart(2, '0')}</span></td>
                  <td>{a.tower}</td>
                  <td className="num">{a.floor}</td>
                  <td className="num">{a.house_no}</td>
                  <td><strong>{a.name}</strong></td>
                  <td>{a.contact_no ? <a className="link" href={`tel:${a.contact_no}`}>{a.contact_no}</a> : <span className="muted">–</span>}</td>
                  <td className="num"><Link className="link" to={`/address/update?id=${encodeURIComponent(a.addr_id)}`}>Edit</Link></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </>
  )
}
