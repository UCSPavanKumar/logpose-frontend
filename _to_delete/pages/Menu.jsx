import { useState } from 'react'
import { menuApi } from '../api/menu.js'
import { Banner, Button, Empty, ErrorBox, PageHeader, useAsync, useToast } from '../components/ui.jsx'
import { rupees } from '../lib.js'

export default function Menu() {
  const { data, error, loading, reload, setData } = useAsync(() => menuApi.list())
  const [editing, setEditing] = useState(null) // {id, price}
  const [filter, setFilter] = useState('')
  const toast = useToast()

  async function patch(item, changes) {
    try {
      const updated = await menuApi.update(item.id, changes)
      setData(data.map((m) => (m.id === item.id ? { ...m, ...updated } : m)))
      toast(`${item.name} updated`)
    } catch (e) {
      toast(`Couldn't update ${item.name}: ${e.message}`, 'bad')
    }
  }

  const rows = (data || []).filter((m) => m.name.toLowerCase().includes(filter.toLowerCase()))

  return (
    <>
      <PageHeader title="Menu" actions={<Button variant="ghost" onClick={reload}>Refresh</Button>}>
        Turn dishes on and off and change prices.
      </PageHeader>
      <Banner kind="broken">
        Reading the menu is live (<code>GET /menu/all</code>). Saving changes calls <code>PATCH /menu/update_menu</code>,
        which returns 422 until <code>ItemUpdateSchema.id</code> in <code>src/menu/schemas.py</code> is changed from <code>int</code> to <code>uuid.UUID</code>.
        There's no route to add a dish yet.
      </Banner>

      <input className="input search" placeholder="Search dishes" value={filter} onChange={(e) => setFilter(e.target.value)} />
      <ErrorBox error={error} onRetry={reload} />
      {loading && !data && <p className="muted">Loading menu…</p>}
      {data && rows.length === 0 && <Empty>No dishes{filter ? ' match that search' : ' on the menu yet'}.</Empty>}
      {rows.length > 0 && (
        <div className="card table-wrap">
          <table>
            <thead><tr><th>Dish</th><th>Description</th><th className="num">Price</th><th>Chef's special</th><th>Available</th></tr></thead>
            <tbody>
              {rows.map((m) => (
                <tr key={m.id} className={m.is_available ? '' : 'dim'}>
                  <td><strong>{m.name}</strong><div className="muted small">{m.subtitle}</div></td>
                  <td className="muted small clamp">{m.description}</td>
                  <td className="num">
                    {editing?.id === m.id ? (
                      <form className="row" onSubmit={(e) => { e.preventDefault(); patch(m, { price: Number(editing.price) }); setEditing(null) }}>
                        <input className="input input-sm" type="number" min="0" step="0.5" autoFocus value={editing.price}
                          onChange={(e) => setEditing({ ...editing, price: e.target.value })} />
                        <Button type="submit">Save</Button>
                        <Button type="button" variant="ghost" onClick={() => setEditing(null)}>Cancel</Button>
                      </form>
                    ) : (
                      <button className="link" onClick={() => setEditing({ id: m.id, price: m.price ?? '' })}>{rupees(m.price)}</button>
                    )}
                  </td>
                  <td>{m.is_chefs_special ? '★' : ''}</td>
                  <td>
                    <label className="switch">
                      <input type="checkbox" checked={!!m.is_available} onChange={(e) => patch(m, { is_available: e.target.checked })} />
                      <span>{m.is_available ? 'On' : 'Off'}</span>
                    </label>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </>
  )
}
