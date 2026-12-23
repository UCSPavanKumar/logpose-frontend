import { useState } from 'react'

// One chart, one row per category, two measures side by side — each in its own column with its own scale.
// Avoids a dual-axis chart: two measures on different scales never share one axis.
// rows: [{key, label, a, b}]; measures: [{key:'a'|'b', title, color, format}]
export default function PairedBars({ rows, measures, label }) {
  const [hover, setHover] = useState(null)
  const max = Object.fromEntries(measures.map((m) => [m.key, Math.max(0, ...rows.map((r) => r[m.key])) || 1]))

  return (
    <div className="pb" role="table" aria-label={label}>
      <div className="pb-row pb-head" role="row">
        <span role="columnheader" />
        {measures.map((m) => (
          <span key={m.key} role="columnheader" className="pb-title">
            <i style={{ background: m.color }} aria-hidden="true" />{m.title}
          </span>
        ))}
      </div>
      {rows.map((r) => (
        <div key={r.key} role="row" tabIndex={0}
          className={`pb-row ${hover === r.key ? 'pb-hot' : ''}`}
          onPointerEnter={() => setHover(r.key)} onPointerLeave={() => setHover(null)}
          onFocus={() => setHover(r.key)} onBlur={() => setHover(null)}>
          <span role="rowheader" className="pb-label" title={r.label}>{r.label}</span>
          {measures.map((m) => {
            const pct = (r[m.key] / max[m.key]) * 100
            return (
              <span key={m.key} role="cell" className="pb-cell">
                <span className="pb-track">
                  <span className="pb-bar" style={{ width: `${pct}%`, background: m.color }} />
                </span>
                <span className="pb-val">{m.format(r[m.key])}</span>
              </span>
            )
          })}
        </div>
      ))}
    </div>
  )
}
