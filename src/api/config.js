// Where the FastAPI backend lives. Order of precedence:
// 1. value saved on the Settings page (localStorage)
// 2. VITE_API_URL from .env
// 3. http://api.logposekitchen.com/api/v1
const KEY = 'logpose.apiBase'
const DEFAULT = (import.meta.env.VITE_API_URL || 'http://api.logposekitchen.com/api/v1').replace(/\/$/, '')

export function getApiBase() {
  return (localStorage.getItem(KEY) || DEFAULT).replace(/\/$/, '')
}
export function setApiBase(url) {
  if (url && url.trim()) localStorage.setItem(KEY, url.trim().replace(/\/$/, ''))
  else localStorage.removeItem(KEY)
}
export const DEFAULT_API_BASE = DEFAULT
