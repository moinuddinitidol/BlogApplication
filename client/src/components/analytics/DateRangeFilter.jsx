import { Calendar } from 'lucide-react'

export const DATE_RANGE_PRESETS = [
  { id: 'all', label: 'All time', days: null },
  { id: '7d', label: '7 days', days: 7 },
  { id: '30d', label: '30 days', days: 30 },
  { id: '90d', label: '90 days', days: 90 },
  { id: 'custom', label: 'Custom', days: null },
]

export function buildDateRangeParams({ preset, customFrom, customTo }) {
  if (preset === 'custom') {
    return {
      fromUtc: customFrom ? `${customFrom}T00:00:00Z` : undefined,
      toUtc: customTo ? `${customTo}T23:59:59Z` : undefined,
    }
  }

  const found = DATE_RANGE_PRESETS.find((p) => p.id === preset)
  if (!found?.days) return {}

  const now = new Date()
  const from = new Date(now.getTime() - found.days * 24 * 60 * 60 * 1000)
  return {
    fromUtc: from.toISOString(),
    toUtc: now.toISOString(),
  }
}

export default function DateRangeFilter({
  preset,
  onPresetChange,
  customFrom,
  customTo,
  onCustomFromChange,
  onCustomToChange,
}) {
  return (
    <div className="flex flex-col gap-2.5 sm:items-end">
      <div className="flex flex-wrap items-center gap-1 rounded-2xl border border-slate-200/80 bg-white/85 p-1 shadow-xs backdrop-blur-md">
        <span className="hidden items-center gap-1 pl-2.5 pr-1 text-[11px] font-semibold text-slate-400 sm:inline-flex">
          <Calendar className="h-3.5 w-3.5" />
          Range
        </span>
        {DATE_RANGE_PRESETS.map((option) => (
          <button
            key={option.id}
            type="button"
            onClick={() => onPresetChange(option.id)}
            className={`cursor-pointer rounded-xl px-3 py-1.5 text-xs font-semibold transition-all duration-200 ${
              preset === option.id
                ? 'bg-gradient-to-r from-pink-600 via-fuchsia-600 to-purple-600 text-white shadow-sm shadow-pink-500/25'
                : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
            }`}
          >
            {option.label}
          </button>
        ))}
      </div>

      {preset === 'custom' && (
        <div className="flex flex-wrap items-center gap-2 rounded-2xl border border-slate-200/80 bg-white/90 px-3 py-2 text-xs shadow-xs backdrop-blur-sm">
          <label className="flex items-center gap-1.5 text-slate-600">
            <span className="font-semibold">From</span>
            <input
              type="date"
              value={customFrom}
              max={customTo || undefined}
              onChange={(e) => onCustomFromChange(e.target.value)}
              className="rounded-xl border border-slate-200 bg-slate-50/70 px-2.5 py-1.5 text-xs font-medium text-slate-800 transition focus:border-pink-400 focus:bg-white focus:outline-none focus:ring-2 focus:ring-pink-100"
            />
          </label>
          <span className="text-slate-300">→</span>
          <label className="flex items-center gap-1.5 text-slate-600">
            <span className="font-semibold">To</span>
            <input
              type="date"
              value={customTo}
              min={customFrom || undefined}
              onChange={(e) => onCustomToChange(e.target.value)}
              className="rounded-xl border border-slate-200 bg-slate-50/70 px-2.5 py-1.5 text-xs font-medium text-slate-800 transition focus:border-pink-400 focus:bg-white focus:outline-none focus:ring-2 focus:ring-pink-100"
            />
          </label>
        </div>
      )}
    </div>
  )
}
