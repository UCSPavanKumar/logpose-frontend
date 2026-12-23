import { useEffect, useRef, useState } from 'react'

// Single-series line chart in plain SVG: recessive grid, 2px line, crosshair + tooltip on hover/focus.
// points: [{x: 'yyyy-mm-dd', y: number}] sorted by x. format: value -> string.
const PAD = { top: 12, right: 16, bottom: 28, left: 56 }

function niceMax(v) {
  if (v <= 0) return 1
  const p = 10 ** Math.floor(Math.log10(v))
  const n = v / p
  return (n <= 1 ? 1 : n <= 2 ? 2 : n <= 2.5 ? 2.5 : n <= 5 ? 5 : 10) * p
}
const dayLabel = (iso) => new Date(iso + 'T00:00:00').toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })

export default function LineChart({ points, format = String, label, height = 220 }) {
  const wrap = useRef(null)
  const [width, setWidth] = useState(600)
  const [hover, setHover] = useState(null) // index

  useEffect(() => {
    const el = wrap.current
    if (!el) return
    const ro = new ResizeObserver(([e]) => setWidth(Math.max(280, e.contentRect.width)))
    ro.observe(el)
    return () => ro.disconnect()
  }, [])

  const n = points.length
  const iw = width - PAD.left - PAD.right
  const ih = height - PAD.top - PAD.bottom
  const max = niceMax(Math.max(0, ...points.map((p) => p.y)))
  const xAt = (i) => PAD.left + (n <= 1 ? iw / 2 : (i / (n - 1)) * iw)
  const yAt = (v) => PAD.top + ih - (v / max) * ih
  const ticks = [0, 0.25, 0.5, 0.75, 1].map((t) => t * max)
  const every = Math.max(1, Math.ceil(n / Math.max(2, Math.floor(iw / 70)))) // thin x labels to fit
  const path = points.map((p, i) => `${i ? 'L' : 'M'}${xAt(i).toFixed(1)},${yAt(p.y).toFixed(1)}`).join(' ')

  function onMove(e) {
    const r = e.currentTarget.getBoundingClientRect()
    const x = e.clientX - r.left
    const i = n <= 1 ? 0 : Math.round(((x - PAD.left) / iw) * (n - 1))
    setHover(Math.max(0, Math.min(n - 1, i)))
  }
  function onKey(e) {
    if (e.key === 'ArrowRight') setHover((h) => Math.min(n - 1, (h ?? -1) + 1))
    else if (e.key === 'ArrowLeft') setHover((h) => Math.max(0, (h ?? n) - 1))
    else return
    e.preventDefault()
  }

  const hp = hover != null ? points[hover] : null
  const tipLeft = hp ? Math.min(Math.max(xAt(hover), 70), width - 70) : 0

  return (
    <div className="lc" ref={wrap}>
      <svg width={width} height={height} role="img" aria-label={label}
        tabIndex={0} onKeyDown={onKey} onFocus={() => hover == null && n && setHover(n - 1)} onBlur={() => setHover(null)}
        onPointerMove={onMove} onPointerLeave={() => setHover(null)}>
        {ticks.map((t) => (
          <g key={t}>
            <line x1={PAD.left} x2={width - PAD.right} y1={yAt(t)} y2={yAt(t)} className={t === 0 ? 'lc-base' : 'lc-grid'} />
            <text x={PAD.left - 8} y={yAt(t)} dy="0.32em" textAnchor="end" className="lc-axis">{format(t)}</text>
          </g>
        ))}
        {points.map((p, i) => (i % every === 0 || i === n - 1) && (
          <text key={p.x} x={xAt(i)} y={height - 8} textAnchor={i === 0 && n > 1 ? 'start' : i === n - 1 && n > 1 ? 'end' : 'middle'} className="lc-axis">{dayLabel(p.x)}</text>
        ))}
        <path d={path} className="lc-line" />
        {n <= 31 && points.map((p, i) => <circle key={p.x} cx={xAt(i)} cy={yAt(p.y)} r={2.5} className="lc-dot" />)}
        {hp && (
          <g>
            <line x1={xAt(hover)} x2={xAt(hover)} y1={PAD.top} y2={PAD.top + ih} className="lc-cross" />
            <circle cx={xAt(hover)} cy={yAt(hp.y)} r={5} className="lc-hot" />
          </g>
        )}
      </svg>
      {hp && (
        <div className="lc-tip" style={{ left: tipLeft }}>
          <strong>{format(hp.y)}</strong>
          <span>{new Date(hp.x + 'T00:00:00').toLocaleDateString('en-IN', { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' })}</span>
          {hp.extra && <span>{hp.extra}</span>}
        </div>
      )}
    </div>
  )
}
