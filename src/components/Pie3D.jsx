import { useState } from 'react'

// Tilted ("3D") pie in plain SVG: an ellipse top face plus extruded side walls on the front half.
// slices: [{key, label, value, color, detail}] — value sizes the slice.
const CX = 160, CY = 120, RX = 140, RY = 82, DEPTH = 26
const pt = (a, dy = 0) => [CX + RX * Math.cos(a), CY + RY * Math.sin(a) + dy]
const shade = (hex, f) => {
  const n = parseInt(hex.slice(1), 16)
  const c = [(n >> 16) & 255, (n >> 8) & 255, n & 255].map((v) => Math.round(v * f))
  return `rgb(${c.join(',')})`
}

export default function Pie3D({ slices, label, format = String }) {
  const [hover, setHover] = useState(null)
  const total = slices.reduce((s, x) => s + x.value, 0) || 1
  let a = -Math.PI / 2
  const arcs = slices.map((s) => {
    const sweep = (s.value / total) * Math.PI * 2
    const arc = { ...s, a0: a, a1: a + sweep, mid: a + sweep / 2, pct: s.value / total }
    a += sweep
    return arc
  })

  const top = (x) => {
    if (x.a1 - x.a0 >= Math.PI * 2 - 1e-6) return `M${CX - RX},${CY} A${RX},${RY} 0 1 1 ${CX + RX},${CY} A${RX},${RY} 0 1 1 ${CX - RX},${CY} Z`
    const [x0, y0] = pt(x.a0), [x1, y1] = pt(x.a1)
    return `M${CX},${CY} L${x0},${y0} A${RX},${RY} 0 ${x.a1 - x.a0 > Math.PI ? 1 : 0} 1 ${x1},${y1} Z`
  }
  // Side wall: only the part of the slice's rim that faces the viewer (angles 0..π, the lower half).
  const walls = []
  for (const x of arcs) {
    for (const k of [0, 2]) {           // the rim angle can span two turns because a0 starts at -π/2
      const lo = Math.max(x.a0, k * Math.PI), hi = Math.min(x.a1, k * Math.PI + Math.PI)
      if (hi <= lo) continue
      const [x0, y0] = pt(lo), [x1, y1] = pt(hi)
      walls.push({ key: `${x.key}-${k}`, x, d: `M${x0},${y0} A${RX},${RY} 0 0 1 ${x1},${y1} L${x1},${y1 + DEPTH} A${RX},${RY} 0 0 0 ${x0},${y0 + DEPTH} Z`, depth: Math.sin((lo + hi) / 2) })
    }
  }
  walls.sort((p, q) => p.depth - q.depth)
  const lift = (x) => (hover === x.key ? `translate(${Math.cos(x.mid) * 10},${Math.sin(x.mid) * 6})` : undefined)
  const hot = arcs.find((x) => x.key === hover)

  return (
    <div className="pie3d">
      <svg viewBox="0 0 320 260" role="img" aria-label={label}>
        {walls.map((w) => (
          <path key={w.key} d={w.d} fill={shade(w.x.color, 0.72)} stroke="var(--surface, #fff)" strokeWidth="1.5" transform={lift(w.x)} />
        ))}
        {arcs.map((x) => (
          <path key={x.key} d={top(x)} fill={x.color} stroke="var(--surface, #fff)" strokeWidth="2" transform={lift(x)}
            onPointerEnter={() => setHover(x.key)} onPointerLeave={() => setHover(null)} style={{ cursor: 'pointer' }}>
            <title>{`${x.label}: ${format(x.value)} (${Math.round(x.pct * 100)}%)${x.detail ? ` · ${x.detail}` : ''}`}</title>
          </path>
        ))}
        {arcs.filter((x) => x.pct >= 0.06).map((x) => {
          const [lx, ly] = [CX + RX * 0.62 * Math.cos(x.mid), CY + RY * 0.62 * Math.sin(x.mid)]
          return <text key={x.key} x={lx} y={ly + 4} textAnchor="middle" className="pie3d-pct" transform={lift(x)} pointerEvents="none">{Math.round(x.pct * 100)}%</text>
        })}
      </svg>
      <div className="pie3d-tip" aria-live="polite">
        {hot ? <><strong>{hot.label}</strong> · {format(hot.value)} ({Math.round(hot.pct * 100)}%){hot.detail ? ` · ${hot.detail}` : ''}</> : <span className="muted small">Point at a slice for details</span>}
      </div>
      <ul className="pie3d-legend">
        {arcs.map((x) => (
          <li key={x.key} className={hover === x.key ? 'on' : ''} onPointerEnter={() => setHover(x.key)} onPointerLeave={() => setHover(null)}>
            <i style={{ background: x.color }} aria-hidden="true" />
            <span className="pie3d-name">{x.label}</span>
            <span className="num">{format(x.value)}</span>
            <span className="num muted">{Math.round(x.pct * 100)}%</span>
            {x.detail && <span className="num muted">{x.detail}</span>}
          </li>
        ))}
      </ul>
    </div>
  )
}
