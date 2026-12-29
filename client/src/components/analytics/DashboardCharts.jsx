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

  const { days, maxTotal } = useMemo(() => {
    const byDate = new Map()
    for (const row of dailyActivity) {
      const key = String(row.dateUtc)
      const count = Number(row.eventCount) || 0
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
    return { days: sorted, maxTotal: Math.max(max, 1) }
  }, [dailyActivity])

  if (days.length === 0) return null

  const width = 680
  const height = 220
  const pad = { top: 18, right: 20, bottom: 32, left: 42 }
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
    <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs sm:p-5">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <div>
          <h3 className="text-sm font-bold text-slate-900">Daily Activity Trend</h3>
          <p className="text-xs text-slate-500">Total rolled-up events per day (UTC)</p>
        </div>
        {hovered ? (
          <div className="rounded-xl bg-slate-900 px-3 py-1.5 text-xs text-white shadow-sm">
            <span className="font-semibold">{formatShortDate(hovered.dateUtc)}</span>
            <span className="mx-1.5 text-slate-400">·</span>
            <span className="font-bold text-pink-300">{formatCount(hovered.total)} events</span>
          </div>
        ) : (
          <span className="text-xs font-medium text-slate-400">Hover a point for details</span>
        )}
      </div>

      <div className="w-full overflow-x-auto">
        <svg
          viewBox={`0 0 ${width} ${height}`}
          className="h-52 w-full min-w-[360px]"
          role="img"
          aria-label="Daily activity trend chart"
        >
          <defs>
            <linearGradient id="dailyAreaGrad" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#db2777" stopOpacity="0.28" />
              <stop offset="100%" stopColor="#9333ea" stopOpacity="0.02" />
            </linearGradient>
            <linearGradient id="dailyLineGrad" x1="0" y1="0" x2="1" y2="0">
              <stop offset="0%" stopColor="#db2777" />
              <stop offset="100%" stopColor="#9333ea" />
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
                  className="fill-slate-400 text-[10px]"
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
              strokeWidth="2.5"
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
              strokeOpacity="0.25"
              strokeWidth="1.5"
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
                    className="fill-slate-500 text-[10px]"
                  >
                    {formatShortDate(p.dateUtc)}
                  </text>
                )}
                <circle
                  cx={p.x}
                  cy={p.y}
                  r={isHovered ? 6 : 3.5}
                  fill={isHovered ? '#db2777' : '#ffffff'}
                  stroke="#db2777"
                  strokeWidth={isHovered ? 2.5 : 2}
                  className="transition-all"
                />
                <circle
                  cx={p.x}
                  cy={p.y}
                  r="14"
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
        <div className="mt-2 flex flex-wrap gap-1.5 border-t border-slate-100 pt-2.5">
          {Object.entries(hovered.breakdown).map(([label, count]) => (
            <span
              key={label}
              className="rounded-full bg-pink-50 px-2.5 py-0.5 text-[11px] font-medium text-pink-700"
            >
              {label}: <strong>{formatCount(count)}</strong>
            </span>
          ))}
        </div>
      )}
    </div>
  )
}

export function EventTypeBreakdownChart({ dailyActivity = [] }) {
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

  if (items.length === 0 || total === 0) return null

  const size = 148
  const radius = 52
  const strokeWidth = 22
  const circumference = 2 * Math.PI * radius
  let cumulative = 0

  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs sm:p-5">
      <div className="mb-4">
        <h3 className="text-sm font-bold text-slate-900">Activity Mix</h3>
        <p className="text-xs text-slate-500">Share of events by type</p>
      </div>

      <div className="flex flex-col items-center gap-5 sm:flex-row">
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
            {items.map((item) => {
              const dash = (item.count / total) * circumference
              const offset = -cumulative
              cumulative += dash
              return (
                <circle
                  key={item.label}
                  cx={size / 2}
                  cy={size / 2}
                  r={radius}
                  fill="none"
                  stroke={item.color}
                  strokeWidth={strokeWidth}
                  strokeDasharray={`${dash} ${circumference}`}
                  strokeDashoffset={offset}
                  transform={`rotate(-90 ${size / 2} ${size / 2})`}
                />
              )
            })}
          </svg>
          <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
            <span className="text-lg font-extrabold text-slate-900">{formatCount(total)}</span>
            <span className="text-[10px] font-medium uppercase tracking-wide text-slate-400">
              Total
            </span>
          </div>
        </div>

        <div className="w-full space-y-2.5">
          {items.map((item) => (
            <div key={item.label} className="space-y-1">
              <div className="flex items-center justify-between text-xs">
                <span className="flex items-center gap-2 font-medium text-slate-700">
                  <span
                    className="h-2.5 w-2.5 rounded-full"
                    style={{ backgroundColor: item.color }}
                  />
                  {item.label}
                </span>
                <span className="font-semibold text-slate-900">
                  {formatCount(item.count)}{' '}
                  <span className="font-normal text-slate-400">({item.pct.toFixed(1)}%)</span>
                </span>
              </div>
              <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-100">
                <div
                  className="h-full rounded-full"
                  style={{ width: `${Math.max(2, item.pct)}%`, backgroundColor: item.color }}
                />
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}

export function MetricsBarChart({ title, subtitle, bars = [] }) {
  const maxVal = useMemo(
    () => Math.max(1, ...bars.map((b) => Math.max(0, Number(b.value) || 0))),
    [bars],
  )

  if (bars.length === 0) return null

  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs sm:p-5">
      <div className="mb-4">
        <h3 className="text-sm font-bold text-slate-900">{title}</h3>
        {subtitle && <p className="text-xs text-slate-500">{subtitle}</p>}
      </div>

      <div className="flex h-44 items-end justify-around gap-2 border-b border-slate-200 px-1 pb-2">
        {bars.map((bar) => {
          const val = Math.max(0, Number(bar.value) || 0)
          const pct = val > 0 ? Math.max(4, Math.round((val / maxVal) * 100)) : 2
          return (
            <div key={bar.label} className="group flex h-full flex-1 flex-col items-center justify-end gap-1.5">
              <span className="text-[11px] font-bold text-slate-700">{formatCount(val)}</span>
              <div className="flex h-full w-full max-w-12 items-end">
                <div
                  className="w-full rounded-t-xl transition-all duration-300 group-hover:opacity-85"
                  style={{
                    height: `${pct}%`,
                    background: bar.color || 'linear-gradient(180deg, #db2777 0%, #9333ea 100%)',
                    opacity: val === 0 ? 0.25 : 1,
                  }}
                  title={`${bar.label}: ${val}`}
                />
              </div>
            </div>
          )
        })}
      </div>

      <div className="mt-2 flex justify-around gap-2 px-1">
        {bars.map((bar) => (
          <span
            key={bar.label}
            className="flex-1 truncate text-center text-[11px] font-medium text-slate-500"
            title={bar.label}
          >
            {bar.label}
          </span>
        ))}
      </div>
    </div>
  )
}
