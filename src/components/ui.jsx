import { createContext, useCallback, useContext, useEffect, useState } from 'react'

export const cx = (...c) => c.filter(Boolean).join(' ')

export function PageHeader({ title, children, actions }) {
  return (
    <header className="page-head">
      <div>
        <h1>{title}</h1>
        {children && <p className="muted">{children}</p>}
      </div>
      {actions && <div className="row">{actions}</div>}
    </header>
  )
}

// kind: live (wired to backend), broken (wired, but the backend has a known bug), local (no backend route yet)
const BANNER = {
  live: { label: 'Live', cls: 'banner-live' },
  broken: { label: 'Backend bug', cls: 'banner-broken' },
  local: { label: 'Not on server yet', cls: 'banner-local' },
}
export function Banner({ kind, children }) {
  const b = BANNER[kind]
  return (
    <div className={cx('banner', b.cls)} role="note">
      <span className="tag">{b.label}</span>
      <span>{children}</span>
    </div>
  )
}

export function Button({ variant = 'primary', className, ...p }) {
  return <button className={cx('btn', `btn-${variant}`, className)} {...p} />
}

export function Field({ label, hint, children }) {
  return (
    <label className="field">
      <span className="field-label">{label}</span>
      {children}
      {hint && <span className="field-hint">{hint}</span>}
    </label>
  )
}

export function Empty({ children }) {
  return <div className="empty">{children}</div>
}

export function ErrorBox({ error, onRetry }) {
  if (!error) return null
  return (
    <div className="error">
      <strong>{error.status ? `Error ${error.status}: ` : ''}</strong>{error.message}
      {onRetry && <Button variant="ghost" onClick={onRetry}>Try again</Button>}
    </div>
  )
}

export function Stat({ label, value, sub }) {
  return (
    <div className="stat">
      <div className="stat-label">{label}</div>
      <div className="stat-value">{value}</div>
      {sub && <div className="stat-sub">{sub}</div>}
    </div>
  )
}

/* ---------- async loader ---------- */
export function useAsync(fn, deps = []) {
  const [state, setState] = useState({ loading: true, data: null, error: null })
  const run = useCallback(() => {
    setState((s) => ({ ...s, loading: true, error: null }))
    return fn().then(
      (data) => setState({ loading: false, data, error: null }),
      (error) => setState({ loading: false, data: null, error }),
    )
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps)
  useEffect(() => { run() }, [run])
  return { ...state, reload: run, setData: (data) => setState((s) => ({ ...s, data })) }
}

/* ---------- toasts ---------- */
const ToastCtx = createContext(() => {})
export function ToastProvider({ children }) {
  const [items, setItems] = useState([])
  const push = useCallback((text, tone = 'good') => {
    const id = Math.random()
    setItems((x) => [...x, { id, text, tone }])
    setTimeout(() => setItems((x) => x.filter((t) => t.id !== id)), 4000)
  }, [])
  return (
    <ToastCtx.Provider value={push}>
      {children}
      <div className="toasts" aria-live="polite">
        {items.map((t) => <div key={t.id} className={cx('toast', `toast-${t.tone}`)}>{t.text}</div>)}
      </div>
    </ToastCtx.Provider>
  )
}
export const useToast = () => useContext(ToastCtx)
