import { useMemo, useState } from 'react'
import { menuApi } from '../api/menu.js'
import { Button, Empty, ErrorBox, Field, PageHeader, useAsync, useToast } from '../components/ui.jsx'
import { rupees } from '../lib.js'

const FILTERS = [['all', 'All'], ['on', 'Available'], ['off', 'Unavailable'], ['special', "Chef's specials"]]

function EditDish({ item, onClose, onSaved }) {
  const [form, setForm] = useState({ name: item.name, description: item.description, price: item.price ?? '', is_available: item.is_available })
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState(null)
  const toast = useToast()
  const set = (k) => (e) => setForm({ ...form, [k]: e.target.type === 'checkbox' ? e.target.checked : e.target.value })

  async function submit(e) {
    e.preventDefault()
    const patch = {}
    if (form.name.trim() !== item.name) patch.name = form.name.trim()
    if (form.description !== item.description) patch.description = form.description
    if (form.price !== '' && Number(form.price) !== Number(item.price)) patch.price = Number(form.price)
    if (form.is_available !== item.is_available) patch.is_available = form.is_available
    if (!Object.keys(patch).length) { onClose(); return }
    setSaving(true); setError(null)
    try {
      const saved = await menuApi.update(item.id, patch)
      toast(`${saved.name} updated`)
      onSaved({ ...item, ...saved })
      onClose()
    } catch (err) {
      setError(err)
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="overlay" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <form className="card form modal" onSubmit={submit}>
        <h2>Edit {item.name}</h2>
        {/* The backend requires names of at least 4 characters (ItemSchema). */}
        <Field label="Name" hint="At least 4 characters"><input className="input" required minLength={4} value={form.name} onChange={set('name')} /></Field>
        <Field label="Description"><textarea className="input" rows={3} value={form.description} onChange={set('description')} /></Field>
        <div className="row">
          <Field label="Price (₹)"><input className="input" type="number" min="0" step="0.5" value={form.price} onChange={set('price')} /></Field>
          <label className="switch field-switch"><input type="checkbox" checked={form.is_available} onChange={set('is_available')} /><span>Available to order</span></label>
        </div>
        <p className="muted small">Subtitle and chef's special can't be changed yet: the update route only accepts name, description, price and availability.</p>
        <ErrorBox error={error} />
        <div className="row">
          <Button type="submit" disabled={saving}>{saving ? 'Saving…' : 'Save changes'}</Button>
          <Button type="button" variant="ghost" onClick={onClose}>Cancel</Button>
        </div>
      </form>
    </div>
  )
}

export default function Menu() {
  const { data, error, loading, reload, setData } = useAsync(() => menuApi.list())
  const [q, setQ] = useState('')
  const [filter, setFilter] = useState('all')
  const [editing, setEditing] = useState(null)
  const [busy, setBusy] = useState(null)
  const toast = useToast()

  const items = useMemo(() => [...(data || [])].sort((a, b) => a.name.localeCompare(b.name)), [data])
  const needle = q.trim().toLowerCase()
  const shown = items.filter((m) =>
    (filter === 'all' || (filter === 'on' && m.is_available) || (filter === 'off' && !m.is_available) || (filter === 'special' && m.is_chefs_special)) &&
    (!needle || [m.name, m.subtitle, m.description].some((s) => (s || '').toLowerCase().includes(needle))))
  const offCount = items.filter((m) => !m.is_available).length

  const replace = (saved) => setData(data.map((m) => (m.id === saved.id ? saved : m)))

  async function toggle(m) {
    setBusy(m.id)
    try {
      const saved = await menuApi.update(m.id, { is_available: !m.is_available })
      replace({ ...m, ...saved })
      toast(`${m.name} is now ${saved.is_available ? 'available' : 'unavailable'}`)
    } catch (err) {
      toast(`Couldn't update ${m.name}: ${err.message}`, 'bad')
    } finally {
      setBusy(null)
    }
  }

  return (
    <>
      <PageHeader title="Menu" actions={<Button variant="ghost" onClick={reload} disabled={loading}>{loading ? 'Loading…' : 'Refresh'}</Button>}>
        Every dish on the menu. Switch dishes on or off, and edit names, descriptions and prices.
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
      {data && items.length === 0 && <Empty>The menu is empty.</Empty>}
      {data && items.length > 0 && shown.length === 0 && <Empty>No dishes match.</Empty>}
      {shown.length > 0 && (
        <div className="card table-wrap">
          <table>
            <thead><tr><th>Dish</th><th>Description</th><th className="num">Price</th><th>Available</th><th /></tr></thead>
            <tbody>
              {shown.map((m) => (
                <tr key={m.id} className={m.is_available ? '' : 'dim'}>
                  <td>
                    <strong>{m.name}</strong>{m.is_chefs_special && <span className="star" title="Chef's special"> ★</span>}
                    <div className="muted small">{m.subtitle}</div>
                  </td>
                  <td className="muted small"><div className="clamp">{m.description}</div></td>
                  <td className="num">{rupees(m.price)}</td>
                  <td>
                    <label className="switch">
                      <input type="checkbox" checked={!!m.is_available} disabled={busy === m.id} onChange={() => toggle(m)} />
                      <span>{m.is_available ? 'On' : 'Off'}</span>
                    </label>
                  </td>
                  <td className="num"><button className="link" onClick={() => setEditing(m)}>Edit</button></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {editing && <EditDish item={editing} onClose={() => setEditing(null)} onSaved={replace} />}
    </>
  )
}
