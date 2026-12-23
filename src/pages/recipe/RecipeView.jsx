import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { Button, Empty, ErrorBox, PageHeader, useAsync } from '../../components/ui.jsx'
import RecipeEdit from './RecipeEdit.jsx'
import { loadRecipeData as loadAll, groupRecipes as group } from '../../lib/recipes.js'
import { rupees } from '../../lib.js'

export default function RecipeView() {
  const { data, error, loading, reload } = useAsync(loadAll)
  const [q, setQ] = useState('')
  const [editing, setEditing] = useState(null)
  const recipes = useMemo(() => (data ? group(data.rows, data.menu, data.inv, data.purchases) : []), [data])
  const needle = q.trim().toLowerCase()
  const shown = recipes.filter((r) => !needle || (r.dish || '').toLowerCase().includes(needle) || r.items.some((i) => i.name.toLowerCase().includes(needle)))
  const unknownDish = recipes.some((r) => !r.dish)

  return (
    <>
      <PageHeader title="Recipes" actions={<>
        <Button variant="ghost" onClick={reload} disabled={loading}>{loading ? 'Loading…' : 'Refresh'}</Button>
        <Link className="btn btn-primary" to="/recipe/add">Add recipe</Link>
      </>}>
        What goes into one portion of each dish.
      </PageHeader>

      <div className="toolbar">
        <input className="input search" type="search" placeholder="Search dish or ingredient" value={q} onChange={(e) => setQ(e.target.value)} aria-label="Search recipes" />
        {data && <span className="muted small">{shown.length} of {recipes.length} recipes</span>}
      </div>
      {data && data.purchases === null && (
        <p className="error">Couldn't load purchases, so food costs can't be worked out right now.</p>
      )}
      {data && data.purchases !== null && (
        <p className="muted small">Costs use each item's most recent purchase price.</p>
      )}
      {unknownDish && (
        <p className="muted small">Some recipes show "Unknown dish" because the server doesn't send which menu item they belong to.</p>
      )}

      <ErrorBox error={error} onRetry={reload} />
      {loading && !data && <p className="muted">Loading recipes…</p>}
      {data && recipes.length === 0 && <Empty>No recipes yet. <Link to="/recipe/add">Add the first one</Link>.</Empty>}
      {data && recipes.length > 0 && shown.length === 0 && <Empty>No recipes match.</Empty>}
      <div className="recipe-grid">
        {shown.map((r) => (
          <div key={r.recipe_id} className="card recipe-card">
            <div className="recipe-card-head">
              <h2>{r.dish || <span className="muted">Unknown dish</span>}</h2>
              <Button variant="ghost" className="btn-sm" onClick={() => setEditing(r)}>Edit</Button>
            </div>
            <table>
              <thead><tr><th>Ingredient</th><th className="num">Quantity used</th><th className="num">Cost</th></tr></thead>
              <tbody>
                {r.items.map((i, k) => (
                  <tr key={k}>
                    <td>{i.name}</td>
                    <td className="num">{i.quantity} {i.metric}</td>
                    <td className="num">{i.cost == null ? <span className="muted small" title="No purchase found for this item, or its purchase unit doesn't match">no price</span> : rupees(i.cost)}</td>
                  </tr>
                ))}
              </tbody>
              <tfoot>
                <tr>
                  <td colSpan={2}>
                    <strong>Total food cost</strong>
                    {r.missing > 0 && <div className="muted small">{r.missing} item{r.missing === 1 ? '' : 's'} without a price not included</div>}
                  </td>
                  <td className="num">
                    <strong className="cost-total">{rupees(r.total)}</strong>
                    {r.price > 0 && <div className={`small ${r.total / r.price > 0.35 ? 'bad' : 'muted'}`}>{Math.round((r.total / r.price) * 100)}% of {rupees(r.price)}</div>}
                  </td>
                </tr>
              </tfoot>
            </table>
          </div>
        ))}
      </div>

      {editing && (
        <RecipeEdit recipe={editing} inventory={data?.inv || []} onClose={() => setEditing(null)} onSaved={reload} />
      )}
    </>
  )
}
