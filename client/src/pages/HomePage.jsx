import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { Flame, Newspaper, PlusSquare, Sparkles, TrendingUp, Users } from 'lucide-react'
import { postsApi } from '../api/postsApi'
import { extractErrorMessage } from '../api/client'
import { useAuth } from '../context/AuthContext'
import PostCard from '../components/posts/PostCard'
import Pagination from '../components/ui/Pagination'
import Spinner from '../components/ui/Spinner'
import EmptyState from '../components/ui/EmptyState'

function PostSkeleton() {
  return (
    <div className="overflow-hidden rounded-3xl border border-slate-200/70 bg-white/85 p-5 shadow-sm">
      <div className="flex items-center gap-3">
        <div className="skeleton-shimmer h-10 w-10 rounded-full" />
        <div className="space-y-2">
          <div className="skeleton-shimmer h-3.5 w-32 rounded-full" />
          <div className="skeleton-shimmer h-2.5 w-24 rounded-full" />
        </div>
      </div>
      <div className="skeleton-shimmer mt-4 h-56 w-full rounded-2xl" />
      <div className="mt-4 space-y-2">
        <div className="skeleton-shimmer h-4 w-3/4 rounded-full" />
        <div className="skeleton-shimmer h-3 w-full rounded-full" />
        <div className="skeleton-shimmer h-3 w-2/3 rounded-full" />
      </div>
    </div>
  )
}

export default function HomePage() {
  const { isAuthenticated, user } = useAuth()

  const tabs = [
    ...(isAuthenticated ? [{ id: 'feed', label: 'Following', icon: Users }] : []),
    { id: 'latest', label: 'Latest', icon: Newspaper },
    { id: 'trending', label: 'Trending', icon: Flame },
    { id: 'popular', label: 'Popular', icon: Sparkles },
    { id: 'most-viewed', label: 'Most Viewed', icon: TrendingUp },
  ]

  const [activeTab, setActiveTab] = useState(isAuthenticated ? 'feed' : 'latest')
  const [page, setPage] = useState(1)
  const [data, setData] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    if (!isAuthenticated && activeTab === 'feed') {
      setActiveTab('latest')
    }
  }, [isAuthenticated, activeTab])

  useEffect(() => {
    let active = true
    setLoading(true)
    setError('')

    const params = { pageNumber: page, pageSize: 10 }
    const request =
      activeTab === 'feed'
        ? postsApi.getFeed(params)
        : activeTab === 'trending'
          ? postsApi.getTrending(params)
          : activeTab === 'popular'
            ? postsApi.getPopular(params)
            : activeTab === 'most-viewed'
              ? postsApi.getMostViewed(params)
              : postsApi.getLatest(params)

    request
      .then((res) => active && setData(res))
      .catch((err) => active && setError(extractErrorMessage(err)))
      .finally(() => active && setLoading(false))

    return () => {
      active = false
    }
  }, [activeTab, page])

  const handleTabChange = (tabId) => {
    setActiveTab(tabId)
    setPage(1)
  }

  return (
    <div className="space-y-6">
      {/* Compact stylish header */}
      <div className="fade-in-up flex flex-col justify-between gap-4 rounded-3xl border border-white/80 bg-white/70 p-5 shadow-sm shadow-slate-900/[0.03] backdrop-blur-xl sm:flex-row sm:items-center sm:px-6">
        <div>
          <h1 className="font-display text-xl font-extrabold tracking-tight text-slate-900 sm:text-2xl">
            {isAuthenticated && user?.displayName
              ? `Welcome back, ${user.displayName.split(' ')[0]}`
              : 'Discover GramBlog'}
          </h1>
          <p className="mt-0.5 text-sm text-slate-500">
            Explore fresh stories, photos, and videos from the community.
          </p>
        </div>

        <Link
          to="/create"
          className="inline-flex shrink-0 items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-pink-600 via-fuchsia-600 to-purple-600 px-4 py-2.5 text-xs font-semibold text-white shadow-md shadow-pink-500/20 transition hover:-translate-y-0.5 hover:shadow-lg hover:shadow-pink-500/25"
        >
          <PlusSquare className="h-4 w-4" />
          Share a Post
        </Link>
      </div>

      {/* Glass pill feed tabs */}
      <div className="flex items-center justify-between gap-3">
        <div className="no-scrollbar flex gap-1.5 overflow-x-auto rounded-2xl border border-slate-200/70 bg-white/75 p-1.5 shadow-sm shadow-slate-900/[0.02] backdrop-blur-xl">
          {tabs.map(({ id, label, icon: Icon }) => (
            <button
              key={id}
              type="button"
              onClick={() => handleTabChange(id)}
              className={`inline-flex shrink-0 items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-semibold transition-all duration-200 ${
                activeTab === id
                  ? 'bg-gradient-to-r from-pink-600 via-fuchsia-600 to-purple-600 text-white shadow-sm shadow-pink-500/25'
                  : 'text-slate-600 hover:bg-slate-100/80 hover:text-slate-900'
              }`}
            >
              <Icon className="h-3.5 w-3.5" />
              {label}
            </button>
          ))}
        </div>
      </div>

      {error && (
        <div className="rounded-2xl border border-rose-200 bg-rose-50/90 px-4 py-3 text-sm text-rose-700 backdrop-blur">
          {error}
        </div>
      )}

      {loading ? (
        <div className="space-y-5">
          <PostSkeleton />
          <PostSkeleton />
        </div>
      ) : data?.items?.length > 0 ? (
        <>
          <div className="space-y-6">
            {data.items.map((post, idx) => (
              <div
                key={post.id}
                className="fade-in-up"
                style={{ animationDelay: `${Math.min(idx, 6) * 55}ms` }}
              >
                <PostCard post={post} />
              </div>
            ))}
          </div>

          <Pagination
            pageNumber={data.pageNumber}
            totalPages={data.totalPages}
            hasPreviousPage={data.hasPreviousPage}
            hasNextPage={data.hasNextPage}
            onPageChange={setPage}
          />
        </>
      ) : (
        <EmptyState
          icon={activeTab === 'feed' ? Users : Newspaper}
          title={activeTab === 'feed' ? 'Your following feed is empty' : 'No posts yet'}
          description={
            activeTab === 'feed'
              ? 'Follow other creators or switch to Latest to discover posts.'
              : 'Be the first to share a story with the community!'
          }
          action={
            activeTab === 'feed' ? (
              <button
                type="button"
                onClick={() => handleTabChange('latest')}
                className="rounded-xl bg-slate-900 px-4 py-2 text-sm font-semibold text-white hover:bg-slate-800"
              >
                Explore Latest Posts
              </button>
            ) : (
              <Link
                to="/create"
                className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-pink-600 to-purple-600 px-4 py-2 text-sm font-semibold text-white"
              >
                <PlusSquare className="h-4 w-4" /> Create Post
              </Link>
            )
          }
        />
      )}
    </div>
  )
}
