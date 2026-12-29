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
      <div className="flex flex-wrap gap-1.5 rounded-2xl border border-slate-200 bg-white p-1 shadow-xs">
        {DATE_RANGE_PRESETS.map((option) => (
          <button
            key={option.id}
            type="button"
            onClick={() => onPresetChange(option.id)}
            className={`rounded-xl px-3 py-1.5 text-xs font-semibold transition ${
              preset === option.id
                ? 'bg-gradient-to-r from-pink-600 to-purple-600 text-white shadow-sm'
                : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
            }`}
          >
            {option.label}
          </button>
        ))}
      </div>

      {preset === 'custom' && (
        <div className="flex flex-wrap items-center gap-2 text-xs">
          <label className="flex items-center gap-1.5 text-slate-600">
            <span className="font-medium">From</span>
            <input
              type="date"
              value={customFrom}
              max={customTo || undefined}
              onChange={(e) => onCustomFromChange(e.target.value)}
              className="rounded-xl border border-slate-200 bg-white px-2.5 py-1.5 text-xs text-slate-800 focus:border-pink-400 focus:outline-none focus:ring-2 focus:ring-pink-100"
            />
          </label>
          <label className="flex items-center gap-1.5 text-slate-600">
            <span className="font-medium">To</span>
            <input
              type="date"
              value={customTo}
              min={customFrom || undefined}
              onChange={(e) => onCustomToChange(e.target.value)}
              className="rounded-xl border border-slate-200 bg-white px-2.5 py-1.5 text-xs text-slate-800 focus:border-pink-400 focus:outline-none focus:ring-2 focus:ring-pink-100"
            />
          </label>
        </div>
      )}
    </div>
  )
}
