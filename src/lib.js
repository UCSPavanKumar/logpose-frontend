export const rupees = (n) =>
  Number.isFinite(Number(n)) ? `₹${Number(n).toLocaleString('en-IN', { maximumFractionDigits: 2 })}` : '–'
export const todayISO = () => new Date().toLocaleDateString('en-CA') // yyyy-mm-dd, local time
export const monthStartISO = () => todayISO().slice(0, 8) + '01'
export const dateShort = (d) => (d ? new Date(d).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' }) : '–')
export const dateOnly = (d) => (d ? String(d).slice(0, 10) : '')
// Units offered in the form. The backend stores `metric` as free text.
export const UNITS = ['kg', 'g', 'L', 'ml', 'pcs', 'pack', 'dozen']
