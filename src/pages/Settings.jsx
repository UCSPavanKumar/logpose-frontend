import { useState } from 'react'
import { DEFAULT_API_BASE, getApiBase, setApiBase } from '../api/config.js'
import { ping } from '../api/http.js'
import { Button, Field, PageHeader, useToast } from '../components/ui.jsx'

export default function Settings() {
  const [url, setUrl] = useState(getApiBase())
  const [status, setStatus] = useState(null)
  const toast = useToast()

  async function save(e) {
    e.preventDefault()
    setApiBase(url === DEFAULT_API_BASE ? '' : url)
    toast('Backend URL saved')
    test()
  }
  async function test() {
    setStatus('checking')
    try { setStatus((await ping()) ? 'ok' : 'bad') } catch { setStatus('bad') }
  }
  return (
    <>
      <PageHeader title="Settings" />
      <form className="card form narrow" onSubmit={save}>
        <h2>Backend</h2>
        <Field label="API base URL" hint={`Include /api/v1. Default from .env: ${DEFAULT_API_BASE}`}>
          <input className="input" value={url} onChange={(e) => setUrl(e.target.value)} />
        </Field>
        <div className="row">
          <Button type="submit">Save</Button>
          <Button type="button" variant="ghost" onClick={test}>Test connection</Button>
          {status === 'checking' && <span className="muted">Checking…</span>}
          {status === 'ok' && <span className="good">Connected</span>}
          {status === 'bad' && <span className="bad">Can't reach it</span>}
        </div>
      </form>
    </>
  )
}
