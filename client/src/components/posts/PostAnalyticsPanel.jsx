import { useEffect, useMemo, useState } from 'react'
import {
  Activity,
  BarChart3,
  Bookmark,
  ChevronDown,
  ChevronUp,
  Eye,
  Heart,
  MessageCircle,
  Share2,
  Users,
} from 'lucide-react'
import { postsApi } from '../../api/postsApi'
import { extractErrorMessage } from '../../api/client'
import Spinner from '../ui/Spinner'
import DateRangeFilter, { buildDateRangeParams } from '../analytics/DateRangeFilter'
import {
  MetricCard,
  VisibilityTillNowBanner,
  formatDecimal,
  formatPercent,
} from '../analytics/AnalyticsCards'
import { formatCount } from '../../utils/formatters'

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
    <section className="overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-sm">
      <button
        type="button"
        onClick={onToggle}
        className="flex w-full items-center justify-between gap-3 px-5 py-4 text-left transition hover:bg-slate-50/70"
      >
        <div className="flex items-center gap-3">
          <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-pink-50 to-purple-50 text-pink-600 ring-1 ring-pink-200/60">
            <BarChart3 className="h-4.5 w-4.5" />
          </span>
          <div>
            <h2 className="text-sm font-bold text-slate-900">Post Analytics</h2>
            <p className="text-xs text-slate-500">
              Impressions, reach, qualified views, and engagement for this post.
            </p>
          </div>
        </div>
        {isOpen ? (
          <ChevronUp className="h-5 w-5 text-slate-400" />
        ) : (
          <ChevronDown className="h-5 w-5 text-slate-400" />
        )}
      </button>

      {isOpen && (
        <div className="space-y-5 border-t border-slate-100 p-5">
          <DateRangeFilter
            preset={preset}
            onPresetChange={setPreset}
            customFrom={customFrom}
            onCustomFromChange={setCustomFrom}
            customTo={customTo}
            onCustomToChange={setCustomTo}
          />

          {error && (
            <div className="rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs text-rose-700">
              {error}
            </div>
          )}

          {loading && !analytics ? (
            <div className="flex justify-center py-10">
              <Spinner />
            </div>
          ) : analytics ? (
            <div className="space-y-5">
              <VisibilityTillNowBanner data={visibilityTillNow} title="Post Visibility Till Now" />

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
