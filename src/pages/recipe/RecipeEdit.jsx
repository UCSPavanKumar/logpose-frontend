import { useMemo, useState } from 'react'
import { recipeApi } from '../../api/recipe.js'
import { Button, ErrorBox, useToast } from '../../components/ui.jsx'

// Edit dialog for one recipe: change quantities of existing items and add items that were missed.
// Saves one PATCH per changed or added item.
export default function RecipeEdit({ recipe, inventory, onClose, onSaved }) {
  const [qty, setQty] = useState(() => Object.fromEntries(recipe.items.map((i) => [i.inv_id, String(i.quantity)])))
  const [added, setAdded] = useState({}) // inv_id -> qty string, for items not in the recipe yet
  const [q, setQ] = useState('')
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState(null)
  const toast = useToast()

  const inRecipe = useMemo(() => new Set(recipe.items.map((i) => i.inv_id)), [recipe])
  const candidates = useMemo(() => {
    const needle = q.trim().toLowerCase()
    return inventory
      .filter((i) => !inRecipe.has(i.inv_id) && (!needle || i.name.toLowerCase().includes(needle)))
      .sort((a, b) => a.name.localeCompare(b.name))
  }, [inventory, inRecipe, q])

  const changes = [
    ...recipe.items.filter((i) => qty[i.inv_id] !== String(i.quantity)).map((i) => ({ inv_id: i.inv_id, name: i.name, quantity: qty[i.inv_id] })),
    ...Object.entries(added).map(([inv_id, quantity]) => ({ inv_id, name: inventory.find((x) => x.inv_id === inv_id)?.name, quantity })),
  ]

  function toggleAdd(id) {
    setAdded((a) => { const n = { ...a }; if (id in n) delete n[id]; else n[id] = ''; return n })
  }

  async function save(e) {
    e.preventDefault()
    setError(null)
    if (!changes.length) { onClose(); return }
    const bad = changes.filter((c) => !(Number(c.quantity) > 0) || !Number.isInteger(Number(c.quantity)))
    if (bad.length) { setError(new Error(`Enter a whole-number quantity above 0 for ${bad.map((b) => b.name).join(', ')}.`)); return }
    setSaving(true)
    let done = 0
    try {
      for (const c of changes) {
        await recipeApi.updateItem(recipe.recipe_id, c.inv_id, c.quantity)
        done += 1
      }
      toast(`Updated ${recipe.dish || 'recipe'}: ${done} change${done === 1 ? '' : 's'}`)
      onSaved()
      onClose()
    } catch (err) {
      setError(new Error(`${done} of ${changes.length} saved. Stopped at ${changes[done]?.name}: ${err.message}`))
      if (done) onSaved()
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="overlay" onMouseDown={(e) => e.target === e.currentTarget && !saving && onClose()}>
      <form className="card form modal modal-wide" onSubmit={save}>
        <h2>Edit recipe: {recipe.dish || 'Unknown dish'}</h2>

        <div>
          <div className="field-label">Ingredients in this recipe</div>
          <table className="edit-table">
            <tbody>
              {recipe.items.map((i) => (
                <tr key={i.inv_id} className={qty[i.inv_id] !== String(i.quantity) ? 'row-on' : ''}>
                  <td>{i.name}</td>
                  <td className="num">
                    <div className="qty-box" style={{ justifyContent: 'flex-end' }}>
                      <input className="input input-sm" type="number" min="1" step="1" value={qty[i.inv_id]}
                        onChange={(e) => setQty({ ...qty, [i.inv_id]: e.target.value })} aria-label={`Quantity of ${i.name}`} />
                      <span className="muted small unit">{i.metric}</span>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div>
          <div className="section-head" style={{ margin: '0 0 .4rem' }}>
            <span className="field-label">Add missed inventory items</span>
            <span className="muted small">{Object.keys(added).length} to add</span>
          </div>
          <input className="input" type="search" placeholder="Search inventory" value={q} onChange={(e) => setQ(e.target.value)} aria-label="Search inventory to add" />
          <div className="recipe-inv" style={{ maxHeight: '30vh', marginTop: '.5rem' }}>
            <table className="edit-table">
              <tbody>
                {candidates.length === 0 && <tr><td className="muted small">{inventory.length ? 'Nothing else to add.' : 'Inventory could not be loaded.'}</td></tr>}
                {candidates.map((i) => {
                  const on = i.inv_id in added
                  return (
                    <tr key={i.inv_id} className={on ? 'row-on' : ''}>
                      <td style={{ width: 32 }}><input type="checkbox" className="check" checked={on} onChange={() => toggleAdd(i.inv_id)} aria-label={`Add ${i.name}`} /></td>
                      <td onClick={() => toggleAdd(i.inv_id)} style={{ cursor: 'pointer' }}>{i.name}</td>
                      <td className="num">
                        <div className="qty-box" style={{ justifyContent: 'flex-end' }}>
                          <input className="input input-sm" type="number" min="1" step="1" disabled={!on} placeholder={on ? 'Qty' : ''}
                            value={on ? added[i.inv_id] : ''} onChange={(e) => setAdded({ ...added, [i.inv_id]: e.target.value })} aria-label={`Quantity of ${i.name}`} />
                          <span className="muted small unit">{i.metric || ''}</span>
                        </div>
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        </div>

        <ErrorBox error={error} />
        <div className="row">
          <Button type="submit" disabled={saving}>{saving ? 'Saving…' : changes.length ? `Save ${changes.length} change${changes.length === 1 ? '' : 's'}` : 'Close'}</Button>
          <Button type="button" variant="ghost" disabled={saving} onClick={onClose}>Cancel</Button>
        </div>
        <p className="muted small">Removing an ingredient isn't possible yet: the update route only sets or adds items.</p>
      </form>
    </div>
  )
}
