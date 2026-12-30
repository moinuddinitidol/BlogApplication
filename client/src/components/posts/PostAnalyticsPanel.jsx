import { useEffect, useMemo, useState } from 'react'
import {
  Activity,
  BarChart3,
  Bookmark,
  ChevronDown,
  Eye,
  Heart,
  MessageCircle,
  Share2,
  Sparkles,
  Users,
} from 'lucide-react'
import { postsApi } from '../../api/postsApi'
import { extractErrorMessage } from '../../api/client'
import DateRangeFilter, { buildDateRangeParams } from '../analytics/DateRangeFilter'
import {
  MetricCard,
  VisibilityTillNowBanner,
  formatDecimal,
  formatPercent,
} from '../analytics/AnalyticsCards'
import { MetricsBarChart } from '../analytics/DashboardCharts'
import { formatCount } from '../../utils/formatters'

function PanelSkeleton() {
  return (
    <div className="space-y-4">
      <div className="skeleton-shimmer h-28 rounded-3xl" />
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
        {Array.from({ length: 6 }).map((_, idx) => (
          <div key={idx} className="skeleton-shimmer h-24 rounded-2xl" />
        ))}
      </div>
    </div>
  )
}

export default function PostAnalyticsPanel({ postId, isOpen, onToggle }) {
  const [preset, setPreset] = useState('all')
  const [customFrom, setCustomFrom] = useState('')
  const [customTo, setCustomTo] = useState('')
  const [analytics, setAnalytics] = useState(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  const rangeParams = useMemo(
    () => buildDateRangeParams({ preset, customFrom, customTo }),
    [preset, customFrom, customTo],
  )

  useEffect(() => {
    if (!isOpen || !postId) return
    if (preset === 'custom' && (!customFrom || !customTo)) return

    let active = true
    setLoading(true)
    setError('')

    postsApi
      .getAnalytics(postId, rangeParams)
      .then((data) => {
        if (active) setAnalytics(data)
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
  }, [isOpen, postId, preset, customFrom, customTo, rangeParams])

  const engagement = analytics?.engagement
  const visibility = analytics?.visibility
  const visibilityTillNow = analytics?.visibilityTillNow

  return (
    <section className="overflow-hidden rounded-3xl border border-slate-200/80 bg-white/90 shadow-sm backdrop-blur-sm transition hover:border-pink-200/70">
      <button
        type="button"
        onClick={onToggle}
        className="flex w-full cursor-pointer items-center justify-between gap-3 px-5 py-4 text-left transition hover:bg-gradient-to-r hover:from-pink-50/40 hover:to-purple-50/30"
      >
        <div className="flex items-center gap-3.5">
          <span className="flex h-10 w-10 items-center justify-center rounded-2xl bg-gradient-to-br from-pink-500 via-fuchsia-500 to-purple-600 text-white shadow-md shadow-pink-500/20">
            <BarChart3 className="h-5 w-5" />
          </span>
          <div>
            <div className="flex items-center gap-2">
              <h2 className="text-sm font-bold text-slate-900">Post Analytics</h2>
              <span className="inline-flex items-center gap-1 rounded-full bg-pink-50 px-2 py-0.5 text-[10px] font-bold text-pink-700 ring-1 ring-pink-200/60">
                <Sparkles className="h-2.5 w-2.5" />
                Live
              </span>
            </div>
            <p className="text-xs text-slate-500">
              Impressions, reach, qualified views, and engagement for this post.
            </p>
          </div>
        </div>
        <span
          className={`flex h-8 w-8 items-center justify-center rounded-xl bg-slate-100 text-slate-500 transition-transform duration-200 ${
            isOpen ? 'rotate-180 bg-pink-50 text-pink-600' : ''
          }`}
        >
          <ChevronDown className="h-4 w-4" />
        </span>
      </button>

      {isOpen && (
        <div className="space-y-5 border-t border-slate-100 bg-slate-50/40 p-5">
          <DateRangeFilter
            preset={preset}
            onPresetChange={setPreset}
            customFrom={customFrom}
            onCustomFromChange={setCustomFrom}
            customTo={customTo}
            onCustomToChange={setCustomTo}
          />

          {error && (
            <div className="rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs font-medium text-rose-700">
              {error}
            </div>
          )}

          {loading && !analytics ? (
            <PanelSkeleton />
          ) : analytics ? (
            <div className="fade-in-up space-y-5">
              <VisibilityTillNowBanner data={visibilityTillNow} title="Post Visibility Till Now" />

              {/* Compact visual comparison charts */}
              <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                <MetricsBarChart
                  compact
                  title="Visibility Funnel"
                  subtitle="Impressions vs reach & qualified views"
                  bars={[
                    {
                      label: 'Impr.',
                      value: visibility?.impressions ?? 0,
                      color: 'linear-gradient(180deg, #c084fc 0%, #7c3aed 100%)',
                    },
                    {
                      label: 'Reach',
                      value: visibility?.reach ?? 0,
                      color: 'linear-gradient(180deg, #38bdf8 0%, #0284c7 100%)',
                    },
                    {
                      label: 'Q. Views',
                      value: visibility?.qualifiedViews ?? 0,
                      color: 'linear-gradient(180deg, #f472b6 0%, #db2777 100%)',
                    },
                    {
                      label: 'Unique',
                      value: visibility?.uniqueQualifiedViewers ?? 0,
                      color: 'linear-gradient(180deg, #34d399 0%, #059669 100%)',
                    },
                  ]}
                />
                <MetricsBarChart
                  compact
                  title="Engagement Mix"
                  subtitle="Interactions received on this post"
                  bars={[
                    {
                      label: 'Likes',
                      value: engagement?.postLikes ?? 0,
                      color: 'linear-gradient(180deg, #fb7185 0%, #e11d48 100%)',
                    },
                    {
                      label: 'Comments',
                      value: engagement?.commentsCreated ?? 0,
                      color: 'linear-gradient(180deg, #38bdf8 0%, #0284c7 100%)',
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
              </div>

              <div>
                <h3 className="mb-2.5 text-xs font-bold uppercase tracking-wider text-slate-500">
                  Visibility
                </h3>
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
              </div>

              <div>
                <h3 className="mb-2.5 text-xs font-bold uppercase tracking-wider text-slate-500">
                  Engagement
                </h3>
                <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
                  <MetricCard
                    icon={Activity}
                    label="Total Engagements"
                    value={formatCount(engagement?.totalEngagements)}
                    sublabel={`Unique users: ${formatCount(engagement?.uniqueEngagedUsers)}`}
                    accent="pink"
                  />
                  <MetricCard
                    icon={Heart}
                    label="Post Likes"
                    value={formatCount(engagement?.postLikes)}
                    sublabel={`Unlikes: ${formatCount(engagement?.postUnlikes)} · Net: ${formatCount(engagement?.netPostLikes)}`}
                    accent="rose"
                  />
                  <MetricCard
                    icon={MessageCircle}
                    label="Comments"
                    value={formatCount(engagement?.commentsCreated)}
                    sublabel={`Comment likes: ${formatCount(engagement?.commentLikes)}`}
                    accent="sky"
                  />
                  <MetricCard
                    icon={Share2}
                    label="Shares"
                    value={formatCount(engagement?.contentShared)}
                    accent="amber"
                  />
                  <MetricCard
                    icon={Bookmark}
                    label="Saves"
                    value={formatCount(engagement?.contentSaved)}
                    accent="emerald"
                  />
                </div>
              </div>
            </div>
          ) : null}
        </div>
      )}
    </section>
  )
}
