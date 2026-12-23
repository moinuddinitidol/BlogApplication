import { useEffect, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { Compass, Filter, Search, X } from 'lucide-react'
import { postsApi } from '../api/postsApi'
import { extractErrorMessage } from '../api/client'
import PostCard from '../components/posts/PostCard'
import Pagination from '../components/ui/Pagination'
import Spinner from '../components/ui/Spinner'
import EmptyState from '../components/ui/EmptyState'

export default function ExplorePage() {
  const [searchParams, setSearchParams] = useSearchParams()

  const [search, setSearch] = useState(searchParams.get('search') || '')
  const [categorySlug, setCategorySlug] = useState(searchParams.get('category') || '')
  const [hashtag, setHashtag] = useState(searchParams.get('hashtag') || '')
  const [sortBy, setSortBy] = useState(searchParams.get('sortBy') || 'newest')
  const [sortDirection, setSortDirection] = useState(searchParams.get('sortDirection') || 'desc')
  const [page, setPage] = useState(Number(searchParams.get('page')) || 1)

  const [categories, setCategories] = useState([])
  const [hashtags, setHashtags] = useState([])
  const [data, setData] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    postsApi.getCategories().then(setCategories).catch(() => {})
    postsApi.searchHashtags('', 12).then(setHashtags).catch(() => {})
  }, [])

  useEffect(() => {
    const paramTag = searchParams.get('hashtag') || ''
    if (paramTag !== hashtag) {
      setHashtag(paramTag)
      setPage(1)
    }
  }, [searchParams]) // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    let active = true
    setLoading(true)
    setError('')

    const query = {
      pageNumber: page,
      pageSize: 10,
      sortBy,
      sortDirection,
      ...(search.trim() ? { search: search.trim() } : {}),
      ...(categorySlug ? { categorySlug } : {}),
      ...(hashtag.trim() ? { hashtag: hashtag.trim() } : {}),
    }

    postsApi
      .list(query)
      .then((res) => active && setData(res))
      .catch((err) => active && setError(extractErrorMessage(err)))
      .finally(() => active && setLoading(false))

    return () => {
      active = false
    }
  }, [search, categorySlug, hashtag, sortBy, sortDirection, page])

  const handleSearchSubmit = (e) => {
    e.preventDefault()
    setPage(1)
    const next = new URLSearchParams()
    if (search.trim()) next.set('search', search.trim())
    if (categorySlug) next.set('category', categorySlug)
    if (hashtag.trim()) next.set('hashtag', hashtag.trim())
    next.set('sortBy', sortBy)
    setSearchParams(next)
  }

  const clearFilters = () => {
    setSearch('')
    setCategorySlug('')
    setHashtag('')
    setSortBy('newest')
    setSortDirection('desc')
    setPage(1)
    setSearchParams({})
  }

  const hasFilters = Boolean(search.trim() || categorySlug || hashtag.trim() || sortBy !== 'newest')

  return (
    <div className="space-y-5">
      {/* Search & Filter Card */}
      <div className="rounded-3xl border border-slate-200 bg-white p-5 shadow-sm">
        <form onSubmit={handleSearchSubmit} className="flex flex-col gap-3 sm:flex-row">
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={search}
              onChange={(e) => {
                setSearch(e.target.value)
                setPage(1)
              }}
              placeholder="Search posts by title, content, or username..."
              className="w-full rounded-xl border border-slate-300 bg-slate-50 py-2.5 pl-10 pr-4 text-sm outline-none transition focus:border-pink-500 focus:bg-white focus:ring-2 focus:ring-pink-100"
            />
          </div>

          <div className="flex gap-2">
            <select
              value={sortBy}
              onChange={(e) => {
                setSortBy(e.target.value)
                setSortDirection(e.target.value === 'oldest' ? 'asc' : 'desc')
                setPage(1)
              }}
              className="rounded-xl border border-slate-300 bg-slate-50 px-3 py-2.5 text-sm font-medium text-slate-700 outline-none focus:border-pink-500"
            >
              <option value="newest">Newest</option>
              <option value="oldest">Oldest</option>
              <option value="likes">Most Liked</option>
              <option value="comments">Most Commented</option>
              <option value="views">Most Viewed</option>
            </select>

            {hasFilters && (
              <button
                type="button"
                onClick={clearFilters}
                className="inline-flex items-center gap-1 rounded-xl border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-100"
              >
                <X className="h-3.5 w-3.5" /> Reset
              </button>
            )}
          </div>
        </form>

        {/* Categories */}
        {categories.length > 0 && (
          <div className="mt-4 flex flex-wrap items-center gap-1.5">
            <span className="mr-1 inline-flex items-center gap-1 text-xs font-semibold text-slate-500">
              <Filter className="h-3.5 w-3.5" /> Categories:
            </span>
            <button
              type="button"
              onClick={() => {
                setCategorySlug('')
                setPage(1)
              }}
              className={`rounded-full px-3 py-1 text-xs font-medium transition ${
                !categorySlug ? 'bg-slate-900 text-white' : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
              }`}
            >
              All
            </button>
            {categories.map((cat) => (
              <button
                key={cat.id}
                type="button"
                onClick={() => {
                  setCategorySlug(cat.slug === categorySlug ? '' : cat.slug)
                  setPage(1)
                }}
                className={`rounded-full px-3 py-1 text-xs font-medium transition ${
                  categorySlug === cat.slug
                    ? 'bg-pink-600 text-white'
                    : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                }`}
              >
                {cat.name}
              </button>
            ))}
          </div>
        )}

        {/* Popular Hashtags */}
        {hashtags.length > 0 && (
          <div className="mt-3 flex flex-wrap items-center gap-1.5">
            <span className="mr-1 text-xs font-semibold text-slate-500">Tags:</span>
            {hashtags.map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => {
                  const nextTag = hashtag.toLowerCase() === t.name.toLowerCase() ? '' : t.name
                  setHashtag(nextTag)
                  setPage(1)
                }}
                className={`rounded-full px-2.5 py-0.5 text-xs font-medium transition ${
                  hashtag.toLowerCase() === t.name.toLowerCase()
                    ? 'bg-pink-100 text-pink-700 ring-1 ring-pink-300'
                    : 'text-pink-600 hover:bg-pink-50'
                }`}
              >
                #{t.name}
              </button>
            ))}
          </div>
        )}
      </div>

      {error && (
        <div className="rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
          {error}
        </div>
      )}

      {loading ? (
        <div className="flex justify-center py-20">
          <Spinner size="lg" />
        </div>
      ) : data?.items?.length > 0 ? (
        <>
          <div className="space-y-5">
            {data.items.map((post) => (
              <PostCard key={post.id} post={post} />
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
          icon={Compass}
          title="No matching posts found"
          description="Try clearing your filters or searching with different keywords."
        />
      )}
    </div>
  )
}
