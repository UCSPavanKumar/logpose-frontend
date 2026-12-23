import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { menuApi } from '../../api/menu.js'
import { inventoryApi } from '../../api/inventory.js'
import { recipeApi } from '../../api/recipe.js'
import { Button, Empty, ErrorBox, Field, PageHeader, useAsync, useToast } from '../../components/ui.jsx'

const shortId = (id) => String(id).slice(0, 8)

export default function RecipeAdd() {
  const menu = useAsync(() => menuApi.list())
  const inv = useAsync(() => inventoryApi.list())
  const [menuId, setMenuId] = useState('')
  const [picked, setPicked] = useState({}) // inv_id -> quantity string
  const [q, setQ] = useState('')
  const [onlyPicked, setOnlyPicked] = useState(false)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState(null)
  const [saved, setSaved] = useState(null)
  const toast = useToast()

  const dishes = useMemo(() => [...(menu.data || [])].sort((a, b) => a.name.localeCompare(b.name)), [menu.data])
  const items = useMemo(() => [...(inv.data || [])].sort((a, b) => a.name.localeCompare(b.name)), [inv.data])
  const needle = q.trim().toLowerCase()
  const shown = items.filter((i) => (!onlyPicked || i.inv_id in picked) && (!needle || i.name.toLowerCase().includes(needle)))
  const pickedIds = Object.keys(picked)
  const dish = dishes.find((d) => d.id === menuId)

  function toggle(id) {
    setPicked((p) => {
      const next = { ...p }
      if (id in next) delete next[id]
      else next[id] = ''
      return next
    })
  }

  async function submit(e) {
    e.preventDefault()
    setError(null)
    if (!menuId) { setError(new Error('Choose a menu item.')); return }
    if (!pickedIds.length) { setError(new Error('Select at least one inventory item.')); return }
    const bad = pickedIds.filter((id) => !(Number(picked[id]) > 0) || !Number.isInteger(Number(picked[id])))
    if (bad.length) { setError(new Error('Enter a whole-number quantity above 0 for every selected item.')); return }
    setSaving(true)
    try {
      const res = await recipeApi.add(menuId, pickedIds.map((id) => ({ inv_id: id, quantity: picked[id] })))
      setSaved({ recipe_id: res?.recipe_id, dish: dish?.name, count: pickedIds.length })
      toast(`Recipe saved for ${dish?.name}`)
      setPicked({}); setMenuId(''); setQ(''); setOnlyPicked(false)
    } catch (err) {
      setError(err)
    } finally {
      setSaving(false)
    }
  }

  return (
    <>
      <PageHeader title="Add recipe">Pick a dish, tick the inventory items it uses, and enter how much of each goes into one portion.</PageHeader>
      {saved && (
        <div className="notice">
          Saved a recipe for <strong>{saved.dish}</strong> with {saved.count} item{saved.count === 1 ? '' : 's'}.
          {' '}<Link to="/recipe">View recipes</Link>
        </div>
      )}

      <form className="stack" onSubmit={submit}>
        <div className="card form">
          <h2>1. Menu item</h2>
          <ErrorBox error={menu.error} onRetry={menu.reload} />
          <Field label="Dish" hint={dish ? `Menu ID: ${dish.id}` : 'Each option shows the start of its menu ID'}>
            <select className="input" value={menuId} onChange={(e) => setMenuId(e.target.value)} disabled={!menu.data}>
              <option value="">{menu.loading ? 'Loading menu…' : 'Choose a dish'}</option>
              {dishes.map((d) => <option key={d.id} value={d.id}>{d.name} · {shortId(d.id)}</option>)}
            </select>
          </Field>
        </div>

        <div className="card form">
          <div className="section-head" style={{ margin: 0 }}>
            <h2 style={{ margin: 0 }}>2. Ingredients from inventory</h2>
            <span className="muted small">{pickedIds.length} selected</span>
          </div>
          <div className="toolbar" style={{ margin: 0 }}>
            <input className="input search" type="search" placeholder="Search inventory" value={q} onChange={(e) => setQ(e.target.value)} aria-label="Search inventory" />
            <label className="switch"><input type="checkbox" checked={onlyPicked} onChange={(e) => setOnlyPicked(e.target.checked)} /><span>Show selected only</span></label>
          </div>
          <ErrorBox error={inv.error} onRetry={inv.reload} />
          {inv.loading && !inv.data && <p className="muted">Loading inventory…</p>}
          {inv.data && items.length === 0 && <Empty>No inventory items yet. Record a purchase first.</Empty>}
          {inv.data && items.length > 0 && shown.length === 0 && <Empty>No items match.</Empty>}
          {shown.length > 0 && (
            <div className="table-wrap recipe-inv">
              <table>
                <thead><tr><th style={{ width: 40 }} /><th>Item</th><th className="num">In stock</th><th style={{ width: 200 }}>Quantity per portion</th></tr></thead>
                <tbody>
                  {shown.map((i) => {
                    const on = i.inv_id in picked
                    return (
                      <tr key={i.inv_id} className={on ? 'row-on' : ''}>
                        <td><input type="checkbox" className="check" checked={on} onChange={() => toggle(i.inv_id)} aria-label={`Use ${i.name}`} /></td>
                        <td onClick={() => toggle(i.inv_id)} style={{ cursor: 'pointer' }}><strong>{i.name}</strong> <span className="muted small">· {shortId(i.inv_id)}</span></td>
                        <td className="num muted">{i.avl_qty} {i.metric || ''}</td>
                        <td>
                          <div className="qty-box">
                            <input className="input input-sm" type="number" min="1" step="1" disabled={!on}
                              value={on ? picked[i.inv_id] : ''} placeholder={on ? 'Qty' : ''}
                              onChange={(e) => setPicked({ ...picked, [i.inv_id]: e.target.value })} aria-label={`Quantity of ${i.name}`} />
                            <span className="muted small">{i.metric || ''}</span>
                          </div>
                        </td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>

        <ErrorBox error={error} />
        <div className="row">
          <Button type="submit" disabled={saving}>{saving ? 'Saving…' : 'Save recipe'}</Button>
          <Button type="button" variant="ghost" onClick={() => { setPicked({}); setMenuId(''); setError(null) }}>Clear</Button>
        </div>
      </form>
    </>
  )
}
