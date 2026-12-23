import { getApiBase } from './config.js'

export class ApiError extends Error {
  constructor(status, message) {
    super(message)
    this.status = status
  }
}

// FastAPI errors come as {detail: "..."} or {detail: [{loc, msg}, ...]} for 422s.
function detailToMessage(detail, fallback) {
  if (!detail) return fallback
  if (typeof detail === 'string') return detail
  if (Array.isArray(detail)) {
    return detail.map((d) => `${(d.loc || []).filter((x) => x !== 'body').join('.') || 'field'}: ${d.msg}`).join('; ')
  }
  return fallback
}

export async function http(path, { method = 'GET', body } = {}) {
  let res
  try {
    res = await fetch(`${getApiBase()}${path}`, {
      method,
      headers: body !== undefined ? { 'Content-Type': 'application/json' } : undefined,
      body: body !== undefined ? JSON.stringify(body) : undefined,
    })
  } catch {
    throw new ApiError(0, `Can't reach the backend at ${getApiBase()}. Is it running? (Settings page changes the URL.)`)
  }
  const text = await res.text()
  let data = null
  try { data = text ? JSON.parse(text) : null } catch { data = text }
  if (!res.ok) {
    const msg = res.status >= 500 && typeof data === 'string'
      ? `Server error ${res.status}. Check the backend console for the traceback.`
      : detailToMessage(data?.detail, `${res.status} ${res.statusText}`)
    throw new ApiError(res.status, msg)
  }
  return data
}

export async function ping() {
  const base = getApiBase()
  // The backend's GET / sits outside /api/v1.
  const root = base.replace(/\/api\/v\d+$/, '')
  const res = await fetch(`${root}/`)
  return res.ok
}
