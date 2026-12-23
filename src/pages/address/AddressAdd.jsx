import { useState } from 'react'
import { addressApi } from '../../api/address.js'
import { Button, ErrorBox, Field, PageHeader, useToast } from '../../components/ui.jsx'

const blank = () => ({ name: '', contact_no: '', tower: '', floor: '', house_no: '' })

export default function Address() {
  const [form, setForm] = useState(blank)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState(null)
  const [added, setAdded] = useState([]) // addresses saved in this visit
  const toast = useToast()
  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value })

  async function submit(e) {
    e.preventDefault()
    setSaving(true); setError(null)
    try {
      const saved = await addressApi.add({
        name: form.name.trim(),
        contact_no: form.contact_no.replace(/\s+/g, ''),
        tower: form.tower.trim().toUpperCase(),
        floor: Number(form.floor),
        house_no: Number(form.house_no),
      })
      toast(`Address added for ${saved.name}`)
      setAdded([saved, ...added])
      setForm(blank())
    } catch (err) {
      setError(err)
    } finally {
      setSaving(false)
    }
  }

  return (
    <>
      <PageHeader title="Add address">Register a customer's flat so orders can be delivered to it.</PageHeader>
      <div className="grid-2">
        <form className="card form" onSubmit={submit}>
          <Field label="Name"><input className="input" required value={form.name} onChange={set('name')} autoComplete="off" /></Field>
          <Field label="Contact number" hint="At least 10 digits">
            <input className="input" type="tel" required minLength={10} inputMode="tel" pattern="[0-9+\s\-]{10,}" value={form.contact_no} onChange={set('contact_no')} placeholder="98xxxxxxxx" />
          </Field>
          <div className="row-3">
            <Field label="Tower" hint="1–2 characters, e.g. A">
              <input className="input" required minLength={1} maxLength={2} value={form.tower} onChange={set('tower')} />
            </Field>
            <Field label="Floor" hint="0 = ground">
              <input className="input" type="number" min="0" step="1" required value={form.floor} onChange={set('floor')} />
            </Field>
            <Field label="Flat no." hint="Number only">
              <input className="input" type="number" min="0" step="1" required value={form.house_no} onChange={set('house_no')} />
            </Field>
          </div>
          <ErrorBox error={error} />
          <div className="row">
            <Button type="submit" disabled={saving}>{saving ? 'Saving…' : 'Add address'}</Button>
            <Button type="button" variant="ghost" onClick={() => { setForm(blank()); setError(null) }}>Clear</Button>
          </div>
        </form>

        <div className="card form">
          <h2>Added just now</h2>
          {added.length === 0 ? <p className="muted small">Addresses you add here show up in this list. See all of them under List addresses.</p> : (
            <ul className="addr-list">
              {added.map((a) => (
                <li key={a.addr_id}>
                  <span className="door">{a.tower}-{a.floor}{String(a.house_no).padStart(2, '0')}</span>
                  <div><strong>{a.name}</strong><div className="muted small">Tower {a.tower}, floor {a.floor}, flat {a.house_no}{a.contact_no ? ` · ${a.contact_no}` : ''}</div></div>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </>
  )
}
