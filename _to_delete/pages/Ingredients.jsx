import { useState } from 'react'
import { ingredientsApi } from '../api/menu.js'
import { Banner, Button, Empty, ErrorBox, PageHeader, useAsync, useToast } from '../components/ui.jsx'

export default function Ingredients() {
  const { data, error, loading, reload, setData } = useAsync(() => ingredientsApi.list())
  const [name, setName] = useState('')
  const [saving, setSaving] = useState(false)
  const toast = useToast()

  async function add(e) {
    e.preventDefault()
    if (!name.trim()) return
    setSaving(true)
    try {
      const row = await ingredientsApi.add(name.trim())
      setData([...(data || []), row])
      setName('')
      toast(`${row.ingredient} added`)
    } catch (err) {
      toast(err.status === 403 ? `${name} is already in the list` : `Couldn't add: ${err.message}`, 'bad')
    } finally {
      setSaving(false)
    }
  }

  return (
    <>
      <PageHeader title="Ingredients">The master list of raw ingredients used in recipes.</PageHeader>
      <Banner kind="broken">
        Wired to <code>GET /menu/allIngredients</code> and <code>POST /menu/addIngredient</code>. Both return 500 today because
        <code> src/menu/service.py</code> uses an <code>Ingredients</code> model that isn't defined anywhere. Add the model and these work with no frontend change.
      </Banner>

      <form className="card form-inline" onSubmit={add}>
        <input className="input" placeholder="New ingredient, e.g. Basmati rice" value={name} onChange={(e) => setName(e.target.value)} />
        <Button type="submit" disabled={saving || !name.trim()}>{saving ? 'Adding…' : 'Add ingredient'}</Button>
      </form>

      <ErrorBox error={error} onRetry={reload} />
      {loading && !data && <p className="muted">Loading…</p>}
      {data && data.length === 0 && <Empty>No ingredients yet.</Empty>}
      {data && data.length > 0 && (
        <ul className="card chips">
          {[...data].sort((a, b) => a.ingredient.localeCompare(b.ingredient)).map((i) => <li key={i.id}>{i.ingredient}</li>)}
        </ul>
      )}
    </>
  )
}
