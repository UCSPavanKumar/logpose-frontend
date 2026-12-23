import { useEffect, useMemo, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { addressApi } from '../../api/address.js'
import { Button, Empty, ErrorBox, Field, PageHeader, useAsync, useToast } from '../../components/ui.jsx'

const flat = (a) => `${a.tower}-${a.floor}${String(a.house_no).padStart(2, '0')}`
const byFlat = (a, b) =>
  a.tower.localeCompare(b.tower, undefined, { numeric: true }) || a.floor - b.floor || a.house_no - b.house_no
const toForm = (a) => ({ name: a.name ?? '', contact_no: a.contact_no ?? '', tower: a.tower ?? '', floor: String(a.floor ?? ''), house_no: String(a.house_no ?? '') })

export default function AddressUpdate() {
  const { data, error, loading, reload } = useAsync(() => addressApi.list())
  const [params, setParams] = useSearchParams()
  const id = params.get('id') || ''
  const [q, setQ] = useState('')
  const [form, setForm] = useState(null)
  const [saving, setSaving] = useState(false)
  const [saveError, setSaveError] = useState(null)
  const toast = useToast()

  const rows = useMemo(() => [...(data || [])].sort(byFlat), [data])
  const current = rows.find((a) => a.addr_id === id)
  useEffect(() => { setForm(current ? toForm(current) : null); setSaveError(null) }, [current])

  const needle = q.trim().toLowerCase()
  const options = rows.filter((a) => !needle || flat(a).toLowerCase().includes(needle) || (a.name || '').toLowerCase().includes(needle) || (a.contact_no || '').includes(needle))
  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value })

  const clean = (f) => ({
    name: f.name.trim(),
    contact_no: f.contact_no.replace(/\s+/g, ''),
    tower: f.tower.trim().toUpperCase(),
    floor: Number(f.floor),
    house_no: Number(f.house_no),
  })
  const before = current ? clean(toForm(current)) : null
  const after = form ? clean(form) : null
  const changed = before && after ? Object.keys(after).filter((k) => after[k] !== before[k]) : []

  async function submit(e) {
    e.preventDefault()
    if (changed.length === 0) { setSaveError(new Error('Nothing changed.')); return }
    setSaving(true); setSaveError(null)
    try {
      const patch = Object.fromEntries(changed.map((k) => [k, after[k]]))
      const saved = await addressApi.update(id, patch)
      toast(`Updated ${saved?.name ?? after.name} (${flat(saved?.tower ? saved : after)})`)
      reload()
    } catch (err) {
      setSaveError(err.status === 404 ? new Error('That address no longer exists.') : err)
    } finally {
      setSaving(false)
    }
  }

  return (
    <>
      <PageHeader title="Update address" actions={<Button variant="ghost" onClick={reload} disabled={loading}>{loading ? 'Loading…' : 'Refresh'}</Button>}>
        Pick a flat, change its details and save. Only the fields you change are sent.
      </PageHeader>
      <ErrorBox error={error} onRetry={reload} />
      {loading && !data && <p className="muted">Loading addresses…</p>}
      {data && rows.length === 0 && <Empty>No addresses yet. <Link to="/address">Add one</Link>.</Empty>}
      {rows.length > 0 && (
        <div className="grid-2">
          <div className="card form">
            <Field label="Find address">
              <input className="input" type="search" placeholder="Flat (A-101), name or phone" value={q} onChange={(e) => setQ(e.target.value)} />
            </Field>
            <Field label="Address">
              <select className="input" value={id} onChange={(e) => setParams(e.target.value ? { id: e.target.value } : {})}>
                <option value="">Choose an address…</option>
                {current && !options.includes(current) && <option value={current.addr_id}>{flat(current)} · {current.name}</option>}
                {options.map((a) => <option key={a.addr_id} value={a.addr_id}>{flat(a)} · {a.name}</option>)}
              </select>
            </Field>
            {id && !current && data && <p className="error small">No address with that ID.</p>}
          </div>

          {form && (
            <form className="card form" onSubmit={submit}>
              <h2>Edit {flat(current)}</h2>
              <Field label="Name"><input className="input" required value={form.name} onChange={set('name')} autoComplete="off" /></Field>
              <Field label="Contact number" hint="At least 10 digits">
                <input className="input" type="tel" required minLength={10} inputMode="tel" pattern="[0-9+\s\-]{10,}" value={form.contact_no} onChange={set('contact_no')} />
              </Field>
              <div className="row-3">
                <Field label="Tower" hint="1–2 characters"><input className="input" required minLength={1} maxLength={2} value={form.tower} onChange={set('tower')} /></Field>
                <Field label="Floor" hint="0 = ground"><input className="input" type="number" min="0" step="1" required value={form.floor} onChange={set('floor')} /></Field>
                <Field label="Flat no."><input className="input" type="number" min="0" step="1" required value={form.house_no} onChange={set('house_no')} /></Field>
              </div>
              <ErrorBox error={saveError} />
              <div className="row">
                <Button type="submit" disabled={saving || changed.length === 0}>{saving ? 'Saving…' : 'Save changes'}</Button>
                <Button type="button" variant="ghost" disabled={changed.length === 0} onClick={() => { setForm(toForm(current)); setSaveError(null) }}>Undo changes</Button>
              </div>
              {changed.length > 0 && <p className="muted small">Changed: {changed.join(', ').replace('house_no', 'flat no.').replace('contact_no', 'contact')}</p>}
            </form>
          )}
        </div>
      )}
    </>
  )
}
