import { formatCount } from '../../utils/formatters'

export function MetricCard({ icon: Icon, label, value, sublabel, accent = 'slate' }) {
  const accentStyles = {
    pink: 'bg-pink-50 text-pink-600',
    purple: 'bg-purple-50 text-purple-600',
    sky: 'bg-sky-50 text-sky-600',
    emerald: 'bg-emerald-50 text-emerald-600',
    amber: 'bg-amber-50 text-amber-600',
    rose: 'bg-rose-50 text-rose-600',
    slate: 'bg-slate-100 text-slate-600',
  }

  return (
    <div className="rounded-2xl border border-slate-200/80 bg-white p-4 shadow-xs transition hover:border-slate-300">
      <div className="flex items-center justify-between gap-2">
        <span className="text-xs font-medium text-slate-500">{label}</span>
        {Icon && (
          <span
            className={`flex h-8 w-8 items-center justify-center rounded-xl ${accentStyles[accent] || accentStyles.slate}`}
          >
            <Icon className="h-4 w-4" />
          </span>
        )}
      </div>
      <p className="mt-2 text-2xl font-extrabold tracking-tight text-slate-900">{value}</p>
      {sublabel && <p className="mt-0.5 text-xs text-slate-500">{sublabel}</p>}
    </div>
  )
}

export function formatPercent(value) {
  const num = Number(value)
  if (!Number.isFinite(num)) return '0%'
  return `${num.toFixed(1).replace(/\.0$/, '')}%`
}

export function formatDecimal(value) {
  const num = Number(value)
  if (!Number.isFinite(num)) return '0'
  return num.toFixed(2).replace(/\.?0+$/, '') || '0'
}

export function VisibilityTillNowBanner({ data, title = 'Visibility Till Now' }) {
  if (!data) return null

  return (
    <div className="rounded-2xl border border-pink-100 bg-gradient-to-r from-pink-50/70 via-fuchsia-50/50 to-purple-50/70 p-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 className="text-xs font-bold uppercase tracking-wider text-pink-700">{title}</h3>
        <span className="rounded-full bg-white/80 px-2.5 py-0.5 text-[11px] font-medium text-slate-600 ring-1 ring-pink-200/60">
          Rollup + live today
        </span>
      </div>
      <div className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-4">
        <div>
          <p className="text-[11px] font-medium text-slate-500">Total Impressions</p>
          <p className="text-lg font-extrabold text-slate-900">{formatCount(data.totalImpressions)}</p>
        </div>
        <div>
          <p className="text-[11px] font-medium text-slate-500">Today Impressions</p>
          <p className="text-lg font-extrabold text-pink-700">{formatCount(data.todayImpressions)}</p>
        </div>
        <div>
          <p className="text-[11px] font-medium text-slate-500">Total Qualified Views</p>
          <p className="text-lg font-extrabold text-slate-900">{formatCount(data.totalQualifiedViews)}</p>
        </div>
        <div>
          <p className="text-[11px] font-medium text-slate-500">Today Qualified Views</p>
          <p className="text-lg font-extrabold text-purple-700">{formatCount(data.todayQualifiedViews)}</p>
        </div>
      </div>
    </div>
  )
}
