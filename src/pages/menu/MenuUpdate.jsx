import { useEffect, useMemo, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { menuApi } from '../../api/menu.js'
import { Button, Empty, ErrorBox, Field, PageHeader, useAsync, useToast } from '../../components/ui.jsx'
import { rupees } from '../../lib.js'

const toForm = (m) => ({ name: m.name, description: m.description, price: m.price ?? '', is_available: m.is_available })

export default function MenuUpdate() {
  const { data, error, loading, reload, setData } = useAsync(() => menuApi.list())
  const [params, setParams] = useSearchParams()
  const id = params.get('id') || ''
  const [q, setQ] = useState('')
  const [form, setForm] = useState(null)
  const [saving, setSaving] = useState(false)
  const [saveError, setSaveError] = useState(null)
  const toast = useToast()

  const items = useMemo(() => [...(data || [])].sort((a, b) => a.name.localeCompare(b.name)), [data])
  const item = items.find((m) => m.id === id)
  useEffect(() => { setForm(item ? toForm(item) : null); setSaveError(null) }, [item?.id]) // eslint-disable-line react-hooks/exhaustive-deps

  const needle = q.trim().toLowerCase()
  const picks = items.filter((m) => !needle || m.name.toLowerCase().includes(needle))
  const set = (k) => (e) => setForm({ ...form, [k]: e.target.type === 'checkbox' ? e.target.checked : e.target.value })

  async function submit(e) {
    e.preventDefault()
    const patch = {}
    if (form.name.trim() !== item.name) patch.name = form.name.trim()
    if (form.description !== item.description) patch.description = form.description
    if (form.price !== '' && Number(form.price) !== Number(item.price)) patch.price = Number(form.price)
    if (form.is_available !== item.is_available) patch.is_available = form.is_available
    if (!Object.keys(patch).length) { setSaveError(new Error('Nothing changed.')); return }
    setSaving(true); setSaveError(null)
    try {
      const saved = await menuApi.update(item.id, patch)
      setData(data.map((m) => (m.id === item.id ? { ...m, ...saved } : m)))
      toast(`${saved.name} updated`)
    } catch (err) {
      setSaveError(err)
    } finally {
      setSaving(false)
    }
  }

  return (
    <>
      <PageHeader title="Update menu item">Pick a dish, then change its name, description, price or availability.</PageHeader>
      <ErrorBox error={error} onRetry={reload} />
      {loading && !data && <p className="muted">Loading menu…</p>}
      {data && items.length === 0 && <Empty>The menu is empty.</Empty>}
      {items.length > 0 && (
        <div className="grid-2 grid-pick">
          <div className="card picker">
            <input className="input" type="search" placeholder="Find a dish" value={q} onChange={(e) => setQ(e.target.value)} aria-label="Find a dish" />
            <ul>
              {picks.map((m) => (
                <li key={m.id}>
                  <button type="button" className={m.id === id ? 'pick active' : 'pick'} onClick={() => setParams({ id: m.id })}>
                    <span>{m.name}{!m.is_available && <span className="muted small"> · off</span>}</span>
                    <span className="muted small">{rupees(m.price)}</span>
                  </button>
                </li>
              ))}
              {picks.length === 0 && <li className="muted small pad">No dishes match.</li>}
            </ul>
          </div>

          {!item || !form ? (
            <Empty>{id ? 'That dish is no longer on the menu.' : 'Choose a dish on the left.'}</Empty>
          ) : (
            <form className="card form" onSubmit={submit}>
              <h2>{item.name}{item.is_chefs_special && <span className="star"> ★</span>}</h2>
              <p className="muted small" style={{ marginTop: '-.5rem' }}>{item.subtitle}</p>
              <Field label="Name" hint="At least 4 characters"><input className="input" required minLength={4} value={form.name} onChange={set('name')} /></Field>
              <Field label="Description"><textarea className="input" rows={4} value={form.description} onChange={set('description')} /></Field>
              <div className="row">
                <Field label="Price (₹)"><input className="input" type="number" min="0" step="0.5" value={form.price} onChange={set('price')} /></Field>
                <label className="switch field-switch"><input type="checkbox" checked={form.is_available} onChange={set('is_available')} /><span>Available to order</span></label>
              </div>
              <p className="muted small">Subtitle, type, spice level and chef's special can't be changed here: the update route only accepts name, description, price and availability.</p>
              <ErrorBox error={saveError} />
              <div className="row">
                <Button type="submit" disabled={saving}>{saving ? 'Saving…' : 'Save changes'}</Button>
                <Button type="button" variant="ghost" onClick={() => { setForm(toForm(item)); setSaveError(null) }}>Reset</Button>
              </div>
            </form>
          )}
        </div>
      )}
    </>
  )
}
