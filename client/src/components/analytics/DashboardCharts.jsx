import { useMemo, useState } from 'react'
import { formatCount } from '../../utils/formatters'

const EVENT_COLORS = [
  '#db2777', // pink-600
  '#9333ea', // purple-600
  '#0284c7', // sky-600
  '#059669', // emerald-600
  '#d97706', // amber-600
  '#e11d48', // rose-600
  '#4f46e5', // indigo-600
  '#0d9488', // teal-600
]

function formatShortDate(dateStr) {
  if (!dateStr) return ''
  const parsed = new Date(`${dateStr}T00:00:00Z`)
  if (Number.isNaN(parsed.getTime())) return dateStr
  return parsed.toLocaleDateString(undefined, {
    month: 'short',
    day: 'numeric',
    timeZone: 'UTC',
  })
}

function formatEventLabel(eventType = '') {
  return String(eventType)
    .replace(/[_-]+/g, ' ')
    .replace(/\b\w/g, (ch) => ch.toUpperCase())
}

export function DailyActivityChart({ dailyActivity = [] }) {
  const [hoveredIdx, setHoveredIdx] = useState(null)

  const { days, maxTotal, totalEvents } = useMemo(() => {
    const byDate = new Map()
    let sum = 0
    for (const row of dailyActivity) {
      const key = String(row.dateUtc)
      const count = Number(row.eventCount) || 0
      sum += count
      if (!byDate.has(key)) {
        byDate.set(key, { dateUtc: key, total: 0, breakdown: {} })
      }
      const entry = byDate.get(key)
      entry.total += count
      const label = formatEventLabel(row.eventType)
      entry.breakdown[label] = (entry.breakdown[label] || 0) + count
    }

    const sorted = Array.from(byDate.values()).sort((a, b) => a.dateUtc.localeCompare(b.dateUtc))
    const max = sorted.reduce((acc, d) => Math.max(acc, d.total), 0)
    return { days: sorted, maxTotal: Math.max(max, 1), totalEvents: sum }
  }, [dailyActivity])

  if (days.length === 0) return null

  const width = 680
  const height = 224
  const pad = { top: 20, right: 20, bottom: 32, left: 42 }
  const plotW = width - pad.left - pad.right
  const plotH = height - pad.top - pad.bottom

  const stepX = days.length > 1 ? plotW / (days.length - 1) : 0
  const points = days.map((d, i) => ({
    ...d,
    x: days.length > 1 ? pad.left + i * stepX : pad.left + plotW / 2,
    y: pad.top + plotH - (d.total / maxTotal) * plotH,
  }))

  const linePath = points
    .map((p, i) => `${i === 0 ? 'M' : 'L'} ${p.x.toFixed(1)} ${p.y.toFixed(1)}`)
    .join(' ')

  const areaPath =
    points.length > 1
      ? `${linePath} L ${points[points.length - 1].x.toFixed(1)} ${(pad.top + plotH).toFixed(1)} L ${points[0].x.toFixed(1)} ${(pad.top + plotH).toFixed(1)} Z`
      : ''

  const yTicks = [0, Math.round(maxTotal / 2), maxTotal]
  const uniqueYTicks = Array.from(new Set(yTicks))

  const labelStep = Math.max(1, Math.ceil(days.length / 6))
  const hovered = hoveredIdx !== null ? points[hoveredIdx] : null

  return (
    <div className="rounded-3xl border border-slate-200/80 bg-white/90 p-5 shadow-xs backdrop-blur-sm transition hover:border-slate-300/80">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
        <div>
          <div className="flex items-center gap-2">
            <h3 className="text-sm font-bold text-slate-900">Daily Activity Trend</h3>
            <span className="rounded-full bg-pink-50 px-2 py-0.5 text-[10px] font-bold text-pink-700 ring-1 ring-pink-200/60 tabular-nums">
              {formatCount(totalEvents)} total
            </span>
          </div>
          <p className="mt-0.5 text-xs text-slate-500">Rolled-up events per day (UTC)</p>
        </div>
        {hovered ? (
          <div className="inline-flex items-center gap-1.5 rounded-xl bg-slate-900 px-3 py-1.5 text-xs text-white shadow-md">
            <span className="font-semibold">{formatShortDate(hovered.dateUtc)}</span>
            <span className="text-slate-500">·</span>
            <span className="font-bold text-pink-300 tabular-nums">
              {formatCount(hovered.total)} events
            </span>
          </div>
        ) : (
          <span className="rounded-full bg-slate-100 px-2.5 py-1 text-[11px] font-medium text-slate-500">
            Hover points for details
          </span>
        )}
      </div>

      <div className="w-full overflow-x-auto">
        <svg
          viewBox={`0 0 ${width} ${height}`}
          className="h-56 w-full min-w-[360px]"
          role="img"
          aria-label="Daily activity trend chart"
        >
          <defs>
            <linearGradient id="dailyAreaGrad" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#ec4899" stopOpacity="0.32" />
              <stop offset="55%" stopColor="#a855f7" stopOpacity="0.12" />
              <stop offset="100%" stopColor="#a855f7" stopOpacity="0.0" />
            </linearGradient>
            <linearGradient id="dailyLineGrad" x1="0" y1="0" x2="1" y2="0">
              <stop offset="0%" stopColor="#ec4899" />
              <stop offset="50%" stopColor="#c026d3" />
              <stop offset="100%" stopColor="#7c3aed" />
            </linearGradient>
          </defs>

          {/* Horizontal gridlines */}
          {uniqueYTicks.map((tick) => {
            const y = pad.top + plotH - (tick / maxTotal) * plotH
            return (
              <g key={tick}>
                <line
                  x1={pad.left}
                  y1={y}
                  x2={width - pad.right}
                  y2={y}
                  stroke="#e2e8f0"
                  strokeDasharray="4 4"
                />
                <text
                  x={pad.left - 8}
                  y={y + 4}
                  textAnchor="end"
                  className="fill-slate-400 text-[10px] font-medium"
                >
                  {formatCount(tick)}
                </text>
              </g>
            )
          })}

          {/* Area fill */}
          {areaPath && <path d={areaPath} fill="url(#dailyAreaGrad)" />}

          {/* Line */}
          {points.length > 1 && (
            <path
              d={linePath}
              fill="none"
              stroke="url(#dailyLineGrad)"
              strokeWidth="3"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          )}

          {/* Hover vertical guide */}
          {hovered && (
            <line
              x1={hovered.x}
              y1={pad.top}
              x2={hovered.x}
              y2={pad.top + plotH}
              stroke="#db2777"
              strokeOpacity="0.3"
              strokeWidth="1.5"
              strokeDasharray="3 3"
            />
          )}

          {/* Data points & x-axis labels */}
          {points.map((p, idx) => {
            const isHovered = hoveredIdx === idx
            const showLabel =
              idx === 0 || idx === points.length - 1 || idx % labelStep === 0
            return (
              <g key={p.dateUtc}>
                {showLabel && (
                  <text
                    x={p.x}
                    y={height - 10}
                    textAnchor="middle"
                    className="fill-slate-500 text-[10px] font-medium"
                  >
                    {formatShortDate(p.dateUtc)}
                  </text>
                )}
                {isHovered && (
                  <circle cx={p.x} cy={p.y} r="10" fill="#ec4899" fillOpacity="0.16" />
                )}
                <circle
                  cx={p.x}
                  cy={p.y}
                  r={isHovered ? 5.5 : 3.5}
                  fill={isHovered ? '#db2777' : '#ffffff'}
                  stroke="#db2777"
                  strokeWidth={isHovered ? 2.5 : 2}
                  className="transition-all duration-150"
                />
                <circle
                  cx={p.x}
                  cy={p.y}
                  r="16"
                  fill="transparent"
                  className="cursor-pointer"
                  onMouseEnter={() => setHoveredIdx(idx)}
                  onMouseLeave={() => setHoveredIdx(null)}
                />
              </g>
            )
          })}
        </svg>
      </div>

      {hovered && (
        <div className="mt-3 flex flex-wrap gap-1.5 border-t border-slate-100 pt-3">
          {Object.entries(hovered.breakdown).map(([label, count]) => (
            <span
              key={label}
              className="rounded-full bg-gradient-to-r from-pink-50 to-purple-50 px-2.5 py-1 text-[11px] font-medium text-pink-800 ring-1 ring-pink-200/50"
            >
              {label}: <strong className="tabular-nums">{formatCount(count)}</strong>
            </span>
          ))}
        </div>
      )}
    </div>
  )
}

export function EventTypeBreakdownChart({ dailyActivity = [] }) {
  const [hoveredLabel, setHoveredLabel] = useState(null)

  const items = useMemo(() => {
    const map = new Map()
    let grandTotal = 0
    for (const row of dailyActivity) {
      const label = formatEventLabel(row.eventType)
      const count = Number(row.eventCount) || 0
      map.set(label, (map.get(label) || 0) + count)
      grandTotal += count
    }
    return Array.from(map.entries())
      .map(([label, count], idx) => ({
        label,
        count,
        pct: grandTotal > 0 ? (count / grandTotal) * 100 : 0,
        color: EVENT_COLORS[idx % EVENT_COLORS.length],
      }))
      .sort((a, b) => b.count - a.count)
  }, [dailyActivity])

  const total = useMemo(() => items.reduce((sum, i) => sum + i.count, 0), [items])

  const radius = 56
  const strokeWidth = 22
  const circumference = 2 * Math.PI * radius
  const segments = useMemo(() => {
    let acc = 0
    return items.map((item) => {
      const dash = (item.count / total) * circumference
      const offset = -acc
      acc += dash
      return { ...item, dash, offset }
    })
  }, [items, total, circumference])

  if (items.length === 0 || total === 0) return null

  const activeItem = items.find((i) => i.label === hoveredLabel) || null
  const size = 160

  return (
    <div className="rounded-3xl border border-slate-200/80 bg-white/90 p-5 shadow-xs backdrop-blur-sm transition hover:border-slate-300/80">
      <div className="mb-4 flex items-center justify-between">
        <div>
          <h3 className="text-sm font-bold text-slate-900">Activity Mix</h3>
          <p className="mt-0.5 text-xs text-slate-500">Share of rolled-up events by type</p>
        </div>
        <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-[11px] font-semibold text-slate-600 tabular-nums">
          {items.length} types
        </span>
      </div>

      <div className="flex flex-col items-center gap-6 sm:flex-row">
        <div className="relative shrink-0">
          <svg
            width={size}
            height={size}
            viewBox={`0 0 ${size} ${size}`}
            role="img"
            aria-label="Activity mix donut chart"
          >
            <circle
              cx={size / 2}
              cy={size / 2}
              r={radius}
              fill="none"
              stroke="#f1f5f9"
              strokeWidth={strokeWidth}
            />
            {segments.map((item) => {
              const isDimmed = hoveredLabel && hoveredLabel !== item.label
              const isActive = hoveredLabel === item.label
              return (
                <circle
                  key={item.label}
                  cx={size / 2}
                  cy={size / 2}
                  r={radius}
                  fill="none"
                  stroke={item.color}
                  strokeWidth={isActive ? strokeWidth + 4 : strokeWidth}
                  strokeDasharray={`${item.dash} ${circumference}`}
                  strokeDashoffset={item.offset}
                  transform={`rotate(-90 ${size / 2} ${size / 2})`}
                  className="cursor-pointer transition-all duration-200"
                  style={{ opacity: isDimmed ? 0.28 : 1 }}
                  onMouseEnter={() => setHoveredLabel(item.label)}
                  onMouseLeave={() => setHoveredLabel(null)}
                />
              )
            })}
          </svg>
          <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center px-4 text-center">
            <span className="text-xl font-extrabold text-slate-900 tabular-nums">
              {activeItem ? `${activeItem.pct.toFixed(0)}%` : formatCount(total)}
            </span>
            <span className="max-w-[84px] truncate text-[10px] font-semibold uppercase tracking-wide text-slate-400">
              {activeItem ? activeItem.label : 'Total'}
            </span>
          </div>
        </div>

        <div className="w-full space-y-3">
          {items.map((item) => {
            const isDimmed = hoveredLabel && hoveredLabel !== item.label
            return (
              <div
                key={item.label}
                className={`space-y-1.5 rounded-xl px-2 py-1 transition-all duration-150 ${
                  hoveredLabel === item.label ? 'bg-slate-50' : ''
                }`}
                style={{ opacity: isDimmed ? 0.45 : 1 }}
                onMouseEnter={() => setHoveredLabel(item.label)}
                onMouseLeave={() => setHoveredLabel(null)}
              >
                <div className="flex items-center justify-between text-xs">
                  <span className="flex items-center gap-2 font-semibold text-slate-700">
                    <span
                      className="h-2.5 w-2.5 rounded-full shadow-xs"
                      style={{ backgroundColor: item.color }}
                    />
                    {item.label}
                  </span>
                  <span className="font-bold text-slate-900 tabular-nums">
                    {formatCount(item.count)}{' '}
                    <span className="font-medium text-slate-400">({item.pct.toFixed(1)}%)</span>
                  </span>
                </div>
                <div className="h-2 w-full overflow-hidden rounded-full bg-slate-100">
                  <div
                    className="h-full rounded-full transition-all duration-300"
                    style={{ width: `${Math.max(2, item.pct)}%`, backgroundColor: item.color }}
                  />
                </div>
              </div>
            )
          })}
        </div>
      </div>
    </div>
  )
}

export function MetricsBarChart({ title, subtitle, bars = [], compact = false }) {
  const maxVal = useMemo(
    () => Math.max(1, ...bars.map((b) => Math.max(0, Number(b.value) || 0))),
    [bars],
  )

  if (bars.length === 0) return null

  return (
    <div className="rounded-3xl border border-slate-200/80 bg-white/90 p-5 shadow-xs backdrop-blur-sm transition hover:border-slate-300/80">
      <div className="mb-4">
        <h3 className="text-sm font-bold text-slate-900">{title}</h3>
        {subtitle && <p className="mt-0.5 text-xs text-slate-500">{subtitle}</p>}
      </div>

      <div
        className={`flex items-end justify-around gap-2.5 border-b border-slate-200/80 px-1 pb-2 ${
          compact ? 'h-36' : 'h-48'
        }`}
      >
        {bars.map((bar) => {
          const val = Math.max(0, Number(bar.value) || 0)
          const pct = val > 0 ? Math.max(6, Math.round((val / maxVal) * 100)) : 0
          return (
            <div
              key={bar.label}
              className="group flex h-full flex-1 flex-col items-center justify-end gap-1.5"
            >
              <span className="text-[11px] font-bold text-slate-700 tabular-nums transition-colors group-hover:text-slate-950">
                {formatCount(val)}
              </span>
              <div className="relative flex h-full w-full max-w-11 items-end overflow-hidden rounded-t-xl bg-slate-100/75">
                {val > 0 && (
                  <div
                    className="w-full rounded-t-xl transition-all duration-300 group-hover:brightness-110"
                    style={{
                      height: `${pct}%`,
                      background:
                        bar.color || 'linear-gradient(180deg, #ec4899 0%, #9333ea 100%)',
                    }}
                    title={`${bar.label}: ${val}`}
                  />
                )}
              </div>
            </div>
          )
        })}
      </div>

      <div className="mt-2.5 flex justify-around gap-2 px-1">
        {bars.map((bar) => (
          <span
            key={bar.label}
            className="flex-1 truncate text-center text-[11px] font-semibold text-slate-500"
            title={bar.label}
          >
            {bar.label}
          </span>
        ))}
      </div>
    </div>
  )
}
