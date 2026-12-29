import { useEffect, useMemo, useState } from 'react'
import {
  Activity,
  BarChart3,
  Bookmark,
  Eye,
  FileText,
  Heart,
  HeartOff,
  Info,
  MessageCircle,
  RefreshCw,
  Share2,
  UserMinus,
  UserPlus,
  Users,
} from 'lucide-react'
import { dashboardApi } from '../api/dashboardApi'
import { extractErrorMessage } from '../api/client'
import Spinner from '../components/ui/Spinner'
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
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <div className="inline-flex items-center gap-2 rounded-full bg-pink-50 px-3 py-1 text-xs font-semibold text-pink-700 ring-1 ring-pink-200/60">
            <BarChart3 className="h-3.5 w-3.5" />
            Social Analytics
          </div>
          <h1 className="mt-2 text-2xl font-extrabold tracking-tight text-slate-900">
            Your Dashboard
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            Activity summary, profile reach, follower growth, and daily rollups.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setRefreshTick((t) => t + 1)}
            disabled={loading}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 shadow-xs transition hover:bg-slate-50 disabled:opacity-50"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
            Refresh
          </button>
        </div>
      </div>

      <DateRangeFilter
        preset={preset}
        onPresetChange={setPreset}
        customFrom={customFrom}
        onCustomFromChange={setCustomFrom}
        customTo={customTo}
        onCustomToChange={setCustomTo}
      />

      {error && (
        <div className="rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
          {error}
        </div>
      )}

      {loading && !dashboard ? (
        <div className="flex justify-center py-20">
          <Spinner size="lg" />
        </div>
      ) : dashboard ? (
        <div className="space-y-6">
          <div className="flex items-start gap-2.5 rounded-2xl border border-sky-200/80 bg-sky-50/70 px-4 py-3 text-xs leading-5 text-sky-900">
            <Info className="mt-0.5 h-4 w-4 shrink-0 text-sky-600" />
            <p>
              <strong>Activity scope:</strong> Engagement and visibility metrics below track
              outbound actions you performed (including posts you viewed). To view inbound
              engagement received on a specific post you authored, open that post&apos;s{' '}
              <strong>Analytics</strong> panel.
            </p>
          </div>

          {/* Visibility till now hybrid rollup + live banner */}
          <VisibilityTillNowBanner data={visibilityTillNow} title="Your Viewing Activity Till Now" />

          {/* Interactive Graphs */}
          <section className="space-y-3">
            <h2 className="text-sm font-bold uppercase tracking-wider text-slate-500">
              Visual Insights
            </h2>
            <DailyActivityChart dailyActivity={dailyActivity} />
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              <MetricsBarChart
                title="Engagement Comparison"
                subtitle="Counts by interaction type in selected range"
                bars={[
                  { label: 'Likes', value: engagement?.postLikes ?? 0, color: '#e11d48' },
                  { label: 'Unlikes', value: engagement?.postUnlikes ?? 0, color: '#94a3b8' },
                  { label: 'Comments', value: engagement?.commentsCreated ?? 0, color: '#0284c7' },
                  { label: 'C. Likes', value: engagement?.commentLikes ?? 0, color: '#9333ea' },
                  { label: 'Shares', value: engagement?.contentShared ?? 0, color: '#d97706' },
                  { label: 'Saves', value: engagement?.contentSaved ?? 0, color: '#059669' },
                ]}
              />
              <MetricsBarChart
                title="Visibility Comparison"
                subtitle="Impressions, reach, and qualified views"
                bars={[
                  { label: 'Impressions', value: visibility?.impressions ?? 0, color: '#9333ea' },
                  { label: 'Reach', value: visibility?.reach ?? 0, color: '#0284c7' },
                  { label: 'Qual. Views', value: visibility?.qualifiedViews ?? 0, color: '#db2777' },
                  { label: 'Unique Q.V.', value: visibility?.uniqueQualifiedViewers ?? 0, color: '#059669' },
                ]}
              />
            </div>
            <EventTypeBreakdownChart dailyActivity={dailyActivity} />
          </section>

          {/* Summary section */}
          <section className="space-y-3">
            <h2 className="text-sm font-bold uppercase tracking-wider text-slate-500">
              Activity &amp; Profile Summary
            </h2>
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
          <section className="space-y-3">
            <h2 className="text-sm font-bold uppercase tracking-wider text-slate-500">
              Engagement Performed
            </h2>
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
          <section className="space-y-3">
            <h2 className="text-sm font-bold uppercase tracking-wider text-slate-500">
              Visibility Breakdown
            </h2>
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
              <MetricCard
                label="Impressions"
                value={formatCount(visibility?.impressions)}
                sublabel={`Reach: ${formatCount(visibility?.reach)}`}
              />
              <MetricCard
                label="Qualified Views"
                value={formatCount(visibility?.qualifiedViews)}
                sublabel={`Unique viewers: ${formatCount(visibility?.uniqueQualifiedViewers)}`}
              />
              <MetricCard
                label="Qualified View Rate"
                value={formatPercent(visibility?.qualifiedViewRatePercent)}
                sublabel={`Frequency: ${formatDecimal(visibility?.frequency)}x`}
              />
            </div>
          </section>

          {/* Daily rollups */}
          <section className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-sm font-bold uppercase tracking-wider text-slate-500">
                Daily Activity Rollups
              </h2>
              <span className="text-xs text-slate-400">Refreshed hourly</span>
            </div>

            {dailyActivity.length === 0 ? (
              <EmptyState
                icon={BarChart3}
                title="No daily rollup data yet"
                description="Daily activity rollups are computed hourly. Check back after your activity has been rolled up."
              />
            ) : (
              <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs">
                <div className="overflow-x-auto">
                  <table className="min-w-full divide-y divide-slate-100 text-left text-sm">
                    <thead className="bg-slate-50 text-xs font-semibold uppercase tracking-wide text-slate-500">
                      <tr>
                        <th className="px-4 py-3">Date (UTC)</th>
                        <th className="px-4 py-3">Event Type</th>
                        <th className="px-4 py-3">Count</th>
                        <th className="px-4 py-3 text-right">Computed</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {dailyActivity.map((row, index) => {
                        const pct =
                          maxDailyCount > 0
                            ? Math.max(4, Math.round((row.eventCount / maxDailyCount) * 100))
                            : 0
                        return (
                          <tr
                            key={`${row.dateUtc}-${row.eventType}-${index}`}
                            className="hover:bg-slate-50/70"
                          >
                            <td className="whitespace-nowrap px-4 py-2.5 text-xs font-medium text-slate-700">
                              {formatUtcDate(row.dateUtc)}
                            </td>
                            <td className="whitespace-nowrap px-4 py-2.5">
                              <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-medium text-slate-700">
                                {formatEventType(row.eventType)}
                              </span>
                            </td>
                            <td className="px-4 py-2.5">
                              <div className="flex items-center gap-2.5">
                                <span className="w-8 text-xs font-bold text-slate-900">
                                  {formatCount(row.eventCount)}
                                </span>
                                <div className="h-2 w-24 overflow-hidden rounded-full bg-slate-100 sm:w-36">
                                  <div
                                    className="h-full rounded-full bg-gradient-to-r from-pink-500 to-purple-500"
                                    style={{ width: `${pct}%` }}
                                  />
                                </div>
                              </div>
                            </td>
                            <td className="whitespace-nowrap px-4 py-2.5 text-right text-xs text-slate-400">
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
