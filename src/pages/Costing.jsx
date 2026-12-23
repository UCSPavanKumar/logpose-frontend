import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { Button, Empty, ErrorBox, PageHeader, Stat, useAsync } from '../components/ui.jsx'
import { loadRecipeData, groupRecipes } from '../lib/recipes.js'
import { optimizeRecipe } from '../lib/cost.js'
import { rupees } from '../lib.js'

const pct = (x) => `${Math.round(x * 100)}%`
const STATUS = {
  ok: ['Within target', 'good'],
  trimmed: ['Over target', 'bad'],
  cannot: ['Over target', 'bad'],
  'no-price': ['No menu price', 'muted'],
  'no-cost': ['No cost data', 'muted'],
}

function RecipeCosting({ r, target }) {
  const [open, setOpen] = useState(r.opt.status === 'trimmed' || r.opt.status === 'cannot')
  const { opt } = r
  const [label, tone] = STATUS[opt.status]
  const showSuggestion = opt.status === 'trimmed' || opt.status === 'cannot'
  return (
    <div className="card recipe-card">
      <div className="recipe-card-head">
        <h2>{r.dish || <span className="muted">Unknown dish</span>}</h2>
        <span className={`small ${tone}`}><strong>{label}</strong></span>
      </div>
      <div className="cost-summary">
        <div><span className="muted small">Menu price</span><strong>{r.price > 0 ? rupees(r.price) : '–'}</strong></div>
        <div><span className="muted small">Food cost</span><strong>{rupees(r.total)}</strong></div>
        <div><span className="muted small">Food cost %</span><strong className={tone}>{r.price > 0 ? pct(r.total / r.price) : '–'}</strong></div>
        {showSuggestion && <div><span className="muted small">Optimized cost</span><strong>{rupees(opt.newTotal)} ({pct(opt.newTotal / r.price)})</strong></div>}
      </div>
      {r.missing > 0 && <p className="muted small pad">{r.missing} ingredient{r.missing === 1 ? ' has' : 's have'} no purchase price, so {r.missing === 1 ? 'it is' : 'they are'} not in the cost and kept unchanged.</p>}
      {showSuggestion && (
        <p className="small pad">
          Cutting every ingredient by about {pct(1 - opt.factor)} brings cost to {pct(target)} or less of the price.
          Or keep the recipe and raise the price to at least <strong>{rupees(Math.ceil(opt.priceNeeded))}</strong>.
        </p>
      )}
      {opt.status === 'cannot' && <p className="bad small pad">Whole-number quantities can't go lower than this, so the target isn't reached by trimming alone. Raise the price or swap an ingredient.</p>}
      {opt.status === 'no-price' && <p className="muted small pad">This dish has no menu price, so the % can't be worked out. Set it under Menu &gt; Update menu.</p>}
      <div className="pad"><button className="link" onClick={() => setOpen(!open)}>{open ? 'Hide ingredients' : 'Show ingredients'}</button></div>
      {open && (
        <table className="cost-table">
          <thead>
            <tr>
              <th>Ingredient</th>
              <th className="num">{showSuggestion ? 'Current' : 'Qty / cost'}</th>
              {showSuggestion && <th className="num">Optimized</th>}
            </tr>
          </thead>
          <tbody>
            {(showSuggestion ? opt.items : r.items).map((i, k) => (
              <tr key={k}>
                <td>{i.name}</td>
                <td className="num">
                  {i.quantity} {i.metric}
                  <div className="muted small">{i.cost == null ? 'no price' : rupees(i.cost)}</div>
                </td>
                {showSuggestion && (
                  <td className="num">
                    <strong>{i.suggested} {i.metric}</strong>
                    <div className="muted small">{i.suggestedCost == null ? '–' : rupees(i.suggestedCost)}{i.suggested !== i.quantity && ` · −${i.quantity - i.suggested}`}</div>
                  </td>
                )}
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </div>
  )
}

export default function Costing() {
  const { data, error, loading, reload } = useAsync(loadRecipeData)
  const [targetPct, setTargetPct] = useState(35)
  const [onlyOver, setOnlyOver] = useState(false)
  const target = Math.min(Math.max(Number(targetPct) || 35, 1), 100) / 100

  const recipes = useMemo(() => {
    if (!data) return []
    return groupRecipes(data.rows, data.menu, data.inv, data.purchases)
      .map((r) => ({ ...r, opt: optimizeRecipe(r, target) }))
      .sort((a, b) => (b.price > 0 ? b.total / b.price : -1) - (a.price > 0 ? a.total / a.price : -1))
  }, [data, target])

  const over = recipes.filter((r) => r.opt.status === 'trimmed' || r.opt.status === 'cannot')
  const withPrice = recipes.filter((r) => r.price > 0 && r.total > 0)
  const avg = withPrice.length ? withPrice.reduce((s, r) => s + r.total / r.price, 0) / withPrice.length : null
  const shown = onlyOver ? over : recipes

  return (
    <>
      <PageHeader title="Costing" actions={<Button variant="ghost" onClick={reload} disabled={loading}>{loading ? 'Loading…' : 'Refresh'}</Button>}>
        Food cost of each recipe against its menu price, with quantities that keep it under target.
      </PageHeader>

      <div className="toolbar">
        <label className="small">Target food cost&nbsp;
          <input className="input" style={{ width: '5rem' }} type="number" min="1" max="100" value={targetPct} onChange={(e) => setTargetPct(e.target.value)} /> %
        </label>
        <label className="small"><input type="checkbox" checked={onlyOver} onChange={(e) => setOnlyOver(e.target.checked)} /> Only recipes over target</label>
      </div>

      <ErrorBox error={error} onRetry={reload} />
      {data && data.purchases === null && <p className="error">Couldn't load purchases, so food costs can't be worked out right now.</p>}
      {loading && !data && <p className="muted">Loading recipes…</p>}

      {data && (
        <div className="stats">
          <Stat label="Recipes" value={recipes.length} />
          <Stat label={`Over ${pct(target)}`} value={over.length} sub={over.length ? 'Optimized quantities below' : 'All within target'} />
          <Stat label="Average food cost" value={avg == null ? '–' : pct(avg)} sub="Recipes with a menu price" />
        </div>
      )}
      {data && <p className="muted small">Costs use each item's most recent purchase price. Optimized quantities scale every priced ingredient down by the same share, rounded down to whole numbers.</p>}

      {data && recipes.length === 0 && <Empty>No recipes yet. <Link to="/recipe/add">Add one</Link>.</Empty>}
      {data && recipes.length > 0 && shown.length === 0 && <Empty>No recipe is over {pct(target)}.</Empty>}
      <div className="recipe-grid costing-grid">
        {shown.map((r) => <RecipeCosting key={r.recipe_id} r={r} target={target} />)}
      </div>
    </>
  )
}
