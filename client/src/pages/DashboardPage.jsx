import { useEffect, useMemo, useState } from 'react'
import {
  Activity,
  BarChart3,
  Bookmark,
  Clock,
  Eye,
  FileText,
  Flame,
  Heart,
  HeartOff,
  Info,
  MessageCircle,
  RefreshCw,
  Share2,
  Sparkles,
  UserMinus,
  UserPlus,
  Users,
} from 'lucide-react'
import { dashboardApi } from '../api/dashboardApi'
import { extractErrorMessage } from '../api/client'
import EmptyState from '../components/ui/EmptyState'
import DateRangeFilter, { buildDateRangeParams } from '../components/analytics/DateRangeFilter'
import {
  MetricCard,
  VisibilityTillNowBanner,
  formatDecimal,
  formatPercent,
} from '../components/analytics/AnalyticsCards'
import {
  DailyActivityChart,
  EventTypeBreakdownChart,
  MetricsBarChart,
} from '../components/analytics/DashboardCharts'
import { formatCount, formatRelativeTime } from '../utils/formatters'

function formatEventType(eventType = '') {
  return String(eventType)
    .replace(/[_-]+/g, ' ')
    .replace(/\b\w/g, (ch) => ch.toUpperCase())
}

function getEventBadgeStyle(eventType = '') {
  const key = String(eventType).toLowerCase()
  if (key.includes('like') && !key.includes('unlike')) {
    return 'bg-rose-50 text-rose-700 ring-rose-200/70'
  }
  if (key.includes('unlike')) {
    return 'bg-slate-100 text-slate-600 ring-slate-200/80'
  }
  if (key.includes('comment')) {
    return 'bg-sky-50 text-sky-700 ring-sky-200/70'
  }
  if (key.includes('follow')) {
    return 'bg-emerald-50 text-emerald-700 ring-emerald-200/70'
  }
  if (key.includes('view') || key.includes('impression')) {
    return 'bg-purple-50 text-purple-700 ring-purple-200/70'
  }
  if (key.includes('post') || key.includes('media')) {
    return 'bg-pink-50 text-pink-700 ring-pink-200/70'
  }
  if (key.includes('save') || key.includes('share')) {
    return 'bg-amber-50 text-amber-700 ring-amber-200/70'
  }
  return 'bg-slate-100 text-slate-700 ring-slate-200/80'
}

function formatUtcDate(dateStr) {
  if (!dateStr) return ''
  const parsed = new Date(`${dateStr}T00:00:00Z`)
  if (Number.isNaN(parsed.getTime())) return dateStr
  return parsed.toLocaleDateString(undefined, {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    timeZone: 'UTC',
  })
}

function SectionHeader({ icon: Icon, title, badge }) {
  return (
    <div className="flex items-center justify-between gap-2">
      <div className="flex items-center gap-2">
        {Icon && (
          <span className="flex h-6 w-6 items-center justify-center rounded-lg bg-slate-100 text-slate-600">
            <Icon className="h-3.5 w-3.5" />
          </span>
        )}
        <h2 className="text-xs font-bold uppercase tracking-wider text-slate-600">{title}</h2>
      </div>
      {badge && (
        <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-[11px] font-medium text-slate-500">
          {badge}
        </span>
      )}
    </div>
  )
}

function DashboardSkeleton() {
  return (
    <div className="space-y-6">
      <div className="skeleton-shimmer h-36 rounded-3xl" />
      <div className="skeleton-shimmer h-64 rounded-3xl" />
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        <div className="skeleton-shimmer h-56 rounded-3xl" />
        <div className="skeleton-shimmer h-56 rounded-3xl" />
      </div>
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
        {Array.from({ length: 6 }).map((_, idx) => (
          <div key={idx} className="skeleton-shimmer h-24 rounded-2xl" />
        ))}
      </div>
    </div>
  )
}

export default function DashboardPage() {
  const [preset, setPreset] = useState('30d')
  const [customFrom, setCustomFrom] = useState('')
  const [customTo, setCustomTo] = useState('')
  const [dashboard, setDashboard] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [refreshTick, setRefreshTick] = useState(0)

  const rangeParams = useMemo(
    () => buildDateRangeParams({ preset, customFrom, customTo }),
    [preset, customFrom, customTo],
  )

  useEffect(() => {
    if (preset === 'custom' && (!customFrom || !customTo)) return
    let active = true
    setLoading(true)
    setError('')

    dashboardApi
      .getMyDashboard(rangeParams)
      .then((data) => {
        if (active) setDashboard(data)
      })
      .catch((err) => {
        if (active) setError(extractErrorMessage(err))
      })
      .finally(() => {
        if (active) setLoading(false)
      })

    return () => {
      active = false
    }
  }, [preset, customFrom, customTo, rangeParams, refreshTick])

  const summary = dashboard?.summary
  const engagement = dashboard?.engagement
  const visibility = dashboard?.visibility
  const visibilityTillNow = dashboard?.visibilityTillNow
  const dailyActivity = useMemo(
    () =>
      [...(dashboard?.dailyActivity || [])].sort((a, b) =>
        String(b.dateUtc).localeCompare(String(a.dateUtc)),
      ),
    [dashboard?.dailyActivity],
  )

  const maxDailyCount = useMemo(
    () => dailyActivity.reduce((max, row) => Math.max(max, Number(row.eventCount) || 0), 0),
    [dailyActivity],
  )

  return (
    <div className="fade-in-up space-y-6">
      {/* Hero Header */}
      <div className="relative overflow-hidden rounded-3xl border border-slate-200/80 bg-white/85 p-5 shadow-sm backdrop-blur-xl sm:p-6">
        <div className="pointer-events-none absolute -right-14 -top-14 h-44 w-44 rounded-full bg-pink-200/40 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-14 left-12 h-40 w-40 rounded-full bg-purple-200/40 blur-3xl" />

        <div className="relative flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <div className="inline-flex items-center gap-1.5 rounded-full bg-gradient-to-r from-pink-50 via-fuchsia-50 to-purple-50 px-3 py-1 text-xs font-semibold text-pink-700 ring-1 ring-pink-200/70">
              <Sparkles className="h-3.5 w-3.5" />
              Social Analytics
            </div>
            <h1 className="mt-2.5 text-2xl font-extrabold tracking-tight text-slate-900 sm:text-3xl">
              Your Dashboard
            </h1>
            <p className="mt-1 text-sm text-slate-500">
              Activity summary, profile reach, follower growth, and daily rollups.
            </p>
          </div>

          <button
            type="button"
            onClick={() => setRefreshTick((t) => t + 1)}
            disabled={loading}
            className="inline-flex cursor-pointer items-center justify-center gap-1.5 self-start rounded-2xl border border-slate-200/80 bg-white/90 px-4 py-2 text-xs font-semibold text-slate-700 shadow-xs transition hover:-translate-y-0.5 hover:border-pink-200 hover:bg-white hover:text-pink-700 hover:shadow-md disabled:cursor-not-allowed disabled:opacity-50 sm:self-center"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
            {loading ? 'Refreshing...' : 'Refresh'}
          </button>
        </div>

        <div className="relative mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-slate-200/60 pt-4">
          <div className="flex items-center gap-2 text-xs text-slate-500">
            <Clock className="h-3.5 w-3.5 text-slate-400" />
            <span>Powered by live &amp; hourly rolled-up analytics</span>
          </div>
          <DateRangeFilter
            preset={preset}
            onPresetChange={setPreset}
            customFrom={customFrom}
            onCustomFromChange={setCustomFrom}
            customTo={customTo}
            onCustomToChange={setCustomTo}
          />
        </div>
      </div>

      {error && (
        <div className="rounded-2xl border border-rose-200 bg-rose-50/90 px-4 py-3 text-sm font-medium text-rose-700 shadow-xs">
          {error}
        </div>
      )}

      {loading && !dashboard ? (
        <DashboardSkeleton />
      ) : dashboard ? (
        <div className="space-y-7">
          {/* Activity scope note */}
          <div className="flex items-start gap-3 rounded-2xl border border-sky-200/70 bg-gradient-to-r from-sky-50/80 to-indigo-50/60 px-4 py-3 text-xs leading-5 text-sky-900 shadow-xs">
            <Info className="mt-0.5 h-4 w-4 shrink-0 text-sky-600" />
            <p>
              <strong>Activity scope:</strong> Engagement and visibility metrics below track
              outbound actions you performed (including posts you viewed). To view inbound
              engagement received on a specific post you authored, open that post&apos;s{' '}
              <strong>Analytics</strong> panel.
            </p>
          </div>

          {/* Visibility till now hybrid rollup + live hero banner */}
          <VisibilityTillNowBanner data={visibilityTillNow} title="Your Viewing Activity Till Now" />

          {/* Interactive Graphs */}
          <section className="space-y-3.5">
            <SectionHeader icon={Flame} title="Visual Insights" badge="Interactive" />
            <DailyActivityChart dailyActivity={dailyActivity} />
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              <MetricsBarChart
                title="Engagement Comparison"
                subtitle="Counts by interaction type in selected range"
                bars={[
                  {
                    label: 'Likes',
                    value: engagement?.postLikes ?? 0,
                    color: 'linear-gradient(180deg, #fb7185 0%, #e11d48 100%)',
                  },
                  {
                    label: 'Unlikes',
                    value: engagement?.postUnlikes ?? 0,
                    color: 'linear-gradient(180deg, #cbd5e1 0%, #64748b 100%)',
                  },
                  {
                    label: 'Comments',
                    value: engagement?.commentsCreated ?? 0,
                    color: 'linear-gradient(180deg, #38bdf8 0%, #0284c7 100%)',
                  },
                  {
                    label: 'C. Likes',
                    value: engagement?.commentLikes ?? 0,
                    color: 'linear-gradient(180deg, #c084fc 0%, #9333ea 100%)',
                  },
                  {
                    label: 'Shares',
                    value: engagement?.contentShared ?? 0,
                    color: 'linear-gradient(180deg, #fbbf24 0%, #d97706 100%)',
                  },
                  {
                    label: 'Saves',
                    value: engagement?.contentSaved ?? 0,
                    color: 'linear-gradient(180deg, #34d399 0%, #059669 100%)',
                  },
                ]}
              />
              <MetricsBarChart
                title="Visibility Comparison"
                subtitle="Impressions, reach, and qualified views"
                bars={[
                  {
                    label: 'Impressions',
                    value: visibility?.impressions ?? 0,
                    color: 'linear-gradient(180deg, #c084fc 0%, #7c3aed 100%)',
                  },
                  {
                    label: 'Reach',
                    value: visibility?.reach ?? 0,
                    color: 'linear-gradient(180deg, #38bdf8 0%, #0284c7 100%)',
                  },
                  {
                    label: 'Qual. Views',
                    value: visibility?.qualifiedViews ?? 0,
                    color: 'linear-gradient(180deg, #f472b6 0%, #db2777 100%)',
                  },
                  {
                    label: 'Unique Q.V.',
                    value: visibility?.uniqueQualifiedViewers ?? 0,
                    color: 'linear-gradient(180deg, #34d399 0%, #059669 100%)',
                  },
                ]}
              />
            </div>
            <EventTypeBreakdownChart dailyActivity={dailyActivity} />
          </section>

          {/* Summary section */}
          <section className="space-y-3.5">
            <SectionHeader icon={Activity} title="Activity & Profile Summary" />
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
              <MetricCard
                icon={FileText}
                label="Posts Created"
                value={formatCount(summary?.postsCreated)}
                accent="pink"
              />
              <MetricCard
                icon={Heart}
                label="Likes Given"
                value={formatCount(summary?.likesGiven)}
                accent="rose"
              />
              <MetricCard
                icon={MessageCircle}
                label="Comments Written"
                value={formatCount(summary?.commentsWritten)}
                accent="sky"
              />
              <MetricCard
                icon={Eye}
                label="Posts Viewed"
                value={formatCount(summary?.postsViewed)}
                accent="purple"
              />
              <MetricCard
                icon={Share2}
                label="Shares Made"
                value={formatCount(summary?.sharesMade)}
                accent="amber"
              />
              <MetricCard
                icon={Bookmark}
                label="Saves Made"
                value={formatCount(summary?.savesMade)}
                accent="emerald"
              />
            </div>

            <div className="grid grid-cols-2 gap-3 sm:grid-cols-5">
              <MetricCard
                icon={Eye}
                label="Profile Impressions"
                value={formatCount(summary?.profileImpressions)}
                accent="purple"
              />
              <MetricCard
                icon={Users}
                label="Profile Reach"
                value={formatCount(summary?.profileReach)}
                accent="sky"
              />
              <MetricCard
                icon={UserPlus}
                label="Followers Gained"
                value={formatCount(summary?.followersGained)}
                accent="emerald"
              />
              <MetricCard
                icon={UserMinus}
                label="Followers Lost"
                value={formatCount(summary?.followersLost)}
                accent="rose"
              />
              <MetricCard
                icon={Users}
                label="Net Followers"
                value={formatCount(summary?.netFollowers)}
                accent="pink"
              />
            </div>
          </section>

          {/* Engagement performed */}
          <section className="space-y-3.5">
            <SectionHeader icon={Heart} title="Engagement Performed" />
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
              <MetricCard
                icon={Activity}
                label="Total Engagements"
                value={formatCount(engagement?.totalEngagements)}
                accent="pink"
              />
              <MetricCard
                icon={Heart}
                label="Post Likes"
                value={formatCount(engagement?.postLikes)}
                sublabel={`Net: ${formatCount(engagement?.netPostLikes)}`}
                accent="rose"
              />
              <MetricCard
                icon={HeartOff}
                label="Post Unlikes"
                value={formatCount(engagement?.postUnlikes)}
                accent="slate"
              />
              <MetricCard
                icon={MessageCircle}
                label="Comments Created"
                value={formatCount(engagement?.commentsCreated)}
                sublabel={`Comment likes: ${formatCount(engagement?.commentLikes)}`}
                accent="sky"
              />
            </div>
          </section>

          {/* Visibility details */}
          <section className="space-y-3.5">
            <SectionHeader icon={Eye} title="Visibility Breakdown" />
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
              <MetricCard
                icon={Eye}
                label="Impressions"
                value={formatCount(visibility?.impressions)}
                sublabel={`Reach: ${formatCount(visibility?.reach)}`}
                accent="purple"
              />
              <MetricCard
                icon={Users}
                label="Qualified Views"
                value={formatCount(visibility?.qualifiedViews)}
                sublabel={`Unique viewers: ${formatCount(visibility?.uniqueQualifiedViewers)}`}
                accent="sky"
              />
              <MetricCard
                icon={Activity}
                label="Qualified View Rate"
                value={formatPercent(visibility?.qualifiedViewRatePercent)}
                sublabel={`Frequency: ${formatDecimal(visibility?.frequency)}x`}
                accent="pink"
              />
            </div>
          </section>

          {/* Daily rollups */}
          <section className="space-y-3.5">
            <SectionHeader
              icon={BarChart3}
              title="Daily Activity Rollups"
              badge="Refreshed hourly"
            />

            {dailyActivity.length === 0 ? (
              <EmptyState
                icon={BarChart3}
                title="No daily rollup data yet"
                description="Daily activity rollups are computed hourly. Check back after your activity has been rolled up."
              />
            ) : (
              <div className="overflow-hidden rounded-3xl border border-slate-200/80 bg-white/90 shadow-xs backdrop-blur-sm">
                <div className="max-h-[420px] overflow-auto">
                  <table className="min-w-full divide-y divide-slate-100 text-left text-sm">
                    <thead className="sticky top-0 z-10 bg-slate-50/95 text-[11px] font-bold uppercase tracking-wider text-slate-500 backdrop-blur-sm">
                      <tr>
                        <th className="px-5 py-3.5">Date (UTC)</th>
                        <th className="px-5 py-3.5">Event Type</th>
                        <th className="px-5 py-3.5">Count</th>
                        <th className="px-5 py-3.5 text-right">Computed</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100/80">
                      {dailyActivity.map((row, index) => {
                        const pct =
                          maxDailyCount > 0
                            ? Math.max(5, Math.round((row.eventCount / maxDailyCount) * 100))
                            : 0
                        return (
                          <tr
                            key={`${row.dateUtc}-${row.eventType}-${index}`}
                            className="transition-colors hover:bg-pink-50/30"
                          >
                            <td className="whitespace-nowrap px-5 py-3 text-xs font-semibold text-slate-700">
                              {formatUtcDate(row.dateUtc)}
                            </td>
                            <td className="whitespace-nowrap px-5 py-3">
                              <span
                                className={`inline-flex rounded-full px-2.5 py-0.5 text-[11px] font-semibold ring-1 ${getEventBadgeStyle(
                                  row.eventType,
                                )}`}
                              >
                                {formatEventType(row.eventType)}
                              </span>
                            </td>
                            <td className="px-5 py-3">
                              <div className="flex items-center gap-3">
                                <span className="w-9 text-xs font-extrabold text-slate-900 tabular-nums">
                                  {formatCount(row.eventCount)}
                                </span>
                                <div className="h-2 w-24 overflow-hidden rounded-full bg-slate-100 sm:w-40">
                                  <div
                                    className="h-full rounded-full bg-gradient-to-r from-pink-500 via-fuchsia-500 to-purple-500 transition-all duration-300"
                                    style={{ width: `${pct}%` }}
                                  />
                                </div>
                              </div>
                            </td>
                            <td className="whitespace-nowrap px-5 py-3 text-right text-xs text-slate-400">
                              {formatRelativeTime(row.computedAtUtc)}
                            </td>
                          </tr>
                        )
                      })}
                    </tbody>
                  </table>
                </div>
              </div>
            )}
          </section>
        </div>
      ) : null}
    </div>
  )
}
