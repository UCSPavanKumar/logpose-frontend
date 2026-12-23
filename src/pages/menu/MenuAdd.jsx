import { useState } from 'react'
import { Link } from 'react-router-dom'
import { FOOD_TYPES, menuApi } from '../../api/menu.js'
import { Button, ErrorBox, Field, PageHeader, useToast } from '../../components/ui.jsx'

const blank = () => ({
  name: '', subtitle: '', description: '', price: '', food_type: 'veg', spice_level: '0',
  section_id: '1', sort_order: '0', image_url: '', is_available: true, is_chefs_special: false,
})

export default function MenuAdd() {
  const [form, setForm] = useState(blank)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState(null)
  const [last, setLast] = useState(null)
  const toast = useToast()
  const set = (k) => (e) => setForm({ ...form, [k]: e.target.type === 'checkbox' ? e.target.checked : e.target.value })

  async function submit(e) {
    e.preventDefault()
    setSaving(true); setError(null)
    try {
      const body = {
        ...form,
        name: form.name.trim(),
        price: Number(form.price),
        spice_level: Number(form.spice_level),
        section_id: Number(form.section_id),
        sort_order: Number(form.sort_order),
        image_url: form.image_url.trim() || null,
      }
      const saved = await menuApi.add(body)
      toast(`${saved.name} added to the menu`)
      setLast(saved)
      setForm({ ...blank(), section_id: form.section_id, food_type: form.food_type })
    } catch (err) {
      setError(err.status === 404 || err.status === 405
        ? new Error("The backend doesn't have an add route yet (POST /menu/add_menu).")
        : err)
    } finally {
      setSaving(false)
    }
  }

  return (
    <>
      <PageHeader title="Add menu item">New dishes appear on the menu straight away if marked available.</PageHeader>
      {last && <div className="notice">Added <strong>{last.name}</strong>. <Link to="/menu">View the menu</Link></div>}
      <form className="card form narrow-wide" onSubmit={submit}>
        <Field label="Name" hint="At least 4 characters"><input className="input" required minLength={4} value={form.name} onChange={set('name')} placeholder="e.g. Paneer Butter Masala" /></Field>
        <Field label="Subtitle"><input className="input" required value={form.subtitle} onChange={set('subtitle')} placeholder="e.g. Rich tomato gravy, served with 2 rotis" /></Field>
        <Field label="Description"><textarea className="input" rows={3} required value={form.description} onChange={set('description')} /></Field>
        <div className="row">
          <Field label="Price (₹)"><input className="input" type="number" min="0" step="0.5" required value={form.price} onChange={set('price')} /></Field>
          <Field label="Type">
            <select className="input" value={form.food_type} onChange={set('food_type')}>{FOOD_TYPES.map(([v, l]) => <option key={v} value={v}>{l}</option>)}</select>
          </Field>
          <Field label="Spice level" hint="0 = none, 3 = hot">
            <select className="input" value={form.spice_level} onChange={set('spice_level')}>{[0, 1, 2, 3].map((n) => <option key={n}>{n}</option>)}</select>
          </Field>
        </div>
        <div className="row">
          {/* GUESS: there's no sections route, so the section is a plain number (menu.section_id). */}
          <Field label="Section ID" hint="menu_sections.id"><input className="input" type="number" min="1" required value={form.section_id} onChange={set('section_id')} /></Field>
          <Field label="Sort order" hint="Lower shows first"><input className="input" type="number" value={form.sort_order} onChange={set('sort_order')} /></Field>
        </div>
        <Field label="Image URL" hint="Optional"><input className="input" type="url" value={form.image_url} onChange={set('image_url')} placeholder="https://…" /></Field>
        <div className="row">
          <label className="switch"><input type="checkbox" checked={form.is_available} onChange={set('is_available')} /><span>Available to order</span></label>
          <label className="switch"><input type="checkbox" checked={form.is_chefs_special} onChange={set('is_chefs_special')} /><span>Chef's special</span></label>
        </div>
        <ErrorBox error={error} />
        <div className="row">
          <Button type="submit" disabled={saving}>{saving ? 'Adding…' : 'Add to menu'}</Button>
          <Button type="button" variant="ghost" onClick={() => { setForm(blank()); setError(null) }}>Clear</Button>
        </div>
      </form>
    </>
  )
}
