// A tiny localStorage-backed store for data the backend can't hold or list yet
// (sales, wastage, and a log of purchases made from this browser).
// Everything here lives only in this browser.
import { useSyncExternalStore } from 'react'

const listeners = new Set()
const cache = {}

function read(key) {
  if (!(key in cache)) {
    try { cache[key] = JSON.parse(localStorage.getItem(`logpose.${key}`)) ?? [] } catch { cache[key] = [] }
  }
  return cache[key]
}
function write(key, rows) {
  cache[key] = rows
  localStorage.setItem(`logpose.${key}`, JSON.stringify(rows))
  listeners.forEach((f) => f())
}

export const local = {
  list: (key) => read(key),
  add: (key, row) => {
    const full = { id: crypto.randomUUID(), created_at: new Date().toISOString(), ...row }
    write(key, [full, ...read(key)])
    return full
  },
  update: (key, id, patch) => write(key, read(key).map((r) => (r.id === id ? { ...r, ...patch } : r))),
  remove: (key, id) => write(key, read(key).filter((r) => r.id !== id)),
}

export function useLocal(key) {
  return useSyncExternalStore(
    (f) => { listeners.add(f); return () => listeners.delete(f) },
    () => read(key),
  )
}
