import { Eye, Sparkles, TrendingUp } from 'lucide-react'
import { formatCount } from '../../utils/formatters'

const ACCENT_THEMES = {
  pink: {
    bar: 'from-pink-500 via-fuchsia-500 to-purple-500',
    icon: 'bg-pink-50 text-pink-600 ring-1 ring-pink-200/70',
    hover: 'hover:border-pink-200/90 hover:shadow-pink-500/10',
  },
  purple: {
    bar: 'from-purple-500 via-violet-500 to-indigo-500',
    icon: 'bg-purple-50 text-purple-600 ring-1 ring-purple-200/70',
    hover: 'hover:border-purple-200/90 hover:shadow-purple-500/10',
  },
  sky: {
    bar: 'from-sky-400 via-cyan-500 to-blue-500',
    icon: 'bg-sky-50 text-sky-600 ring-1 ring-sky-200/70',
    hover: 'hover:border-sky-200/90 hover:shadow-sky-500/10',
  },
  emerald: {
    bar: 'from-emerald-400 via-teal-500 to-green-500',
    icon: 'bg-emerald-50 text-emerald-600 ring-1 ring-emerald-200/70',
    hover: 'hover:border-emerald-200/90 hover:shadow-emerald-500/10',
  },
  amber: {
    bar: 'from-amber-400 via-orange-400 to-yellow-500',
    icon: 'bg-amber-50 text-amber-600 ring-1 ring-amber-200/70',
    hover: 'hover:border-amber-200/90 hover:shadow-amber-500/10',
  },
  rose: {
    bar: 'from-rose-500 via-pink-500 to-red-400',
    icon: 'bg-rose-50 text-rose-600 ring-1 ring-rose-200/70',
    hover: 'hover:border-rose-200/90 hover:shadow-rose-500/10',
  },
  slate: {
    bar: 'from-slate-300 via-slate-400 to-slate-300',
    icon: 'bg-slate-100 text-slate-600 ring-1 ring-slate-200/80',
    hover: 'hover:border-slate-300 hover:shadow-slate-500/5',
  },
}

export function MetricCard({ icon: Icon, label, value, sublabel, accent = 'slate' }) {
  const theme = ACCENT_THEMES[accent] || ACCENT_THEMES.slate

  return (
    <div
      className={`group relative overflow-hidden rounded-2xl border border-slate-200/80 bg-white/90 p-4 backdrop-blur-sm shadow-xs transition-all duration-200 hover:-translate-y-0.5 hover:shadow-lg ${theme.hover}`}
    >
      <div
        className={`absolute inset-x-0 top-0 h-[3px] bg-gradient-to-r opacity-75 transition-opacity duration-200 group-hover:opacity-100 ${theme.bar}`}
      />
      <div className="flex items-start justify-between gap-2">
        <span className="text-xs font-semibold tracking-tight text-slate-500">{label}</span>
        {Icon && (
          <span
            className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-xl transition-transform duration-200 group-hover:scale-110 ${theme.icon}`}
          >
            <Icon className="h-4 w-4" />
          </span>
        )}
      </div>
      <p className="mt-2.5 text-2xl font-extrabold tracking-tight text-slate-900 tabular-nums">
        {value}
      </p>
      {sublabel && (
        <p className="mt-1 text-[11px] font-medium text-slate-500">{sublabel}</p>
      )}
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

  const items = [
    {
      label: 'Total Impressions',
      value: formatCount(data.totalImpressions),
      icon: Eye,
      live: false,
    },
    {
      label: 'Today Impressions',
      value: formatCount(data.todayImpressions),
      icon: Sparkles,
      live: true,
    },
    {
      label: 'Total Qualified Views',
      value: formatCount(data.totalQualifiedViews),
      icon: TrendingUp,
      live: false,
    },
    {
      label: 'Today Qualified Views',
      value: formatCount(data.todayQualifiedViews),
      icon: Sparkles,
      live: true,
    },
  ]

  return (
    <div className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-slate-900 via-purple-950 to-fuchsia-950 p-5 text-white shadow-lg shadow-purple-950/15">
      {/* Subtle decorative radial glows */}
      <div className="pointer-events-none absolute -right-12 -top-12 h-44 w-44 rounded-full bg-pink-500/25 blur-3xl" />
      <div className="pointer-events-none absolute -bottom-16 left-10 h-44 w-44 rounded-full bg-violet-500/25 blur-3xl" />

      <div className="relative flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-white/10 ring-1 ring-white/15 backdrop-blur-sm">
            <TrendingUp className="h-3.5 w-3.5 text-pink-300" />
          </span>
          <h3 className="text-xs font-bold uppercase tracking-wider text-pink-100">{title}</h3>
        </div>
        <span className="inline-flex items-center gap-1.5 rounded-full bg-white/10 px-2.5 py-1 text-[11px] font-medium text-white/90 ring-1 ring-white/15 backdrop-blur-sm">
          <span className="relative flex h-2 w-2">
            <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-75" />
            <span className="relative inline-flex h-2 w-2 rounded-full bg-emerald-400" />
          </span>
          Rollup + live today
        </span>
      </div>

      <div className="relative mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
        {items.map(({ label, value, icon: Icon, live }) => (
          <div
            key={label}
            className="rounded-2xl border border-white/10 bg-white/[0.07] p-3.5 backdrop-blur-md transition duration-200 hover:border-white/20 hover:bg-white/[0.11]"
          >
            <div className="flex items-center justify-between gap-1.5">
              <p className="text-[11px] font-medium text-purple-100/80">{label}</p>
              <Icon
                className={`h-3.5 w-3.5 shrink-0 ${live ? 'text-pink-300' : 'text-purple-200/70'}`}
              />
            </div>
            <p
              className={`mt-1.5 text-xl font-extrabold tracking-tight tabular-nums ${
                live ? 'text-pink-200' : 'text-white'
              }`}
            >
              {value}
            </p>
          </div>
        ))}
      </div>
    </div>
  )
}
