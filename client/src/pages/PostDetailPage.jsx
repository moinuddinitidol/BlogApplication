import { useEffect, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import {
  ArrowLeft,
  BarChart3,
  ChevronLeft,
  ChevronRight,
  Edit3,
  Eye,
  Flag,
  Heart,
  MessageCircle,
  Trash2,
} from 'lucide-react'
import { postsApi } from '../api/postsApi'
import { isVideoUrl, resolveMediaUrl } from '../api/config'
import { extractErrorMessage } from '../api/client'
import { useAuth } from '../context/AuthContext'
import Avatar from '../components/ui/Avatar'
import Spinner from '../components/ui/Spinner'
import CommentSection from '../components/comments/CommentSection'
import LikedByModal from '../components/posts/LikedByModal'
import PostAnalyticsPanel from '../components/posts/PostAnalyticsPanel'
import ReportModal from '../components/ui/ReportModal'
import { formatCount, formatRelativeTime } from '../utils/formatters'

export default function PostDetailPage() {
  const { id } = useParams()
  const navigate = useNavigate()
  const { user, isAuthenticated, isAdmin } = useAuth()

  const [post, setPost] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [activeImage, setActiveImage] = useState(0)
  const [deleting, setDeleting] = useState(false)
  const [showLikedBy, setShowLikedBy] = useState(false)
  const [showReport, setShowReport] = useState(false)
  const [showAnalytics, setShowAnalytics] = useState(false)

  useEffect(() => {
    let active = true
    setLoading(true)
    setError('')

    postsApi
      .getById(id)
      .then((res) => {
        if (!active) return
        setPost(res)
        setActiveImage(0)
        // Fire deduplicated daily view tracking
        postsApi
          .recordView(id)
          .then((v) => {
            if (active && v?.totalViews !== undefined) {
              setPost((prev) => (prev ? { ...prev, viewCount: v.totalViews } : prev))
            }
          })
          .catch(() => {})
      })
      .catch((err) => active && setError(extractErrorMessage(err)))
      .finally(() => active && setLoading(false))

    return () => {
      active = false
    }
  }, [id])

  const handleToggleLike = async () => {
    if (!isAuthenticated) {
      navigate('/login')
      return
    }
    if (!post) return

    const wasLiked = post.isLikedByCurrentUser
    try {
      const res = wasLiked ? await postsApi.unlikePost(post.id) : await postsApi.likePost(post.id)
      setPost((prev) =>
        prev ? { ...prev, isLikedByCurrentUser: res.isLiked, likeCount: res.likeCount } : prev,
      )
    } catch {
      // ignore transient error
    }
  }

  const handleDelete = async () => {
    if (!post || !window.confirm('Are you sure you want to delete this post?')) return
    setDeleting(true)
    try {
      await postsApi.remove(post.id)
      navigate('/', { replace: true })
    } catch (err) {
      setError(extractErrorMessage(err))
      setDeleting(false)
    }
  }

  if (loading) {
    return (
      <div className="flex justify-center py-24">
        <Spinner size="lg" />
      </div>
    )
  }

  if (error || !post) {
    return (
      <div className="space-y-4">
        <Link to="/" className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 hover:text-slate-900">
          <ArrowLeft className="h-4 w-4" /> Back to Feed
        </Link>
        <div className="rounded-2xl border border-rose-200 bg-rose-50 p-6 text-sm text-rose-700">
          {error || 'Post not found.'}
        </div>
      </div>
    )
  }

  const canModify = isAuthenticated && (user?.id === post.author?.id || isAdmin)
  const images = post.images || []

  return (
    <div className="space-y-6">
      <Link to="/" className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 hover:text-slate-900">
        <ArrowLeft className="h-4 w-4" /> Back to Feed
      </Link>

      <article className="overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-sm">
        {/* Author header */}
        <div className="flex items-center justify-between gap-4 border-b border-slate-100 px-5 py-4">
          <Link to={`/users/${post.author?.userName}`} className="flex items-center gap-3 group">
            <Avatar src={post.author?.profileImageUrl} name={post.author?.displayName || post.author?.userName} size="md" />
            <div>
              <p className="text-sm font-semibold text-slate-900 group-hover:text-pink-600">
                {post.author?.displayName || post.author?.userName}
              </p>
              <p className="text-xs text-slate-500">
                @{post.author?.userName} · {formatRelativeTime(post.createdAt)}
              </p>
            </div>
          </Link>

          {canModify && (
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setShowAnalytics((prev) => !prev)}
                className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-semibold transition ${
                  showAnalytics
                    ? 'border-pink-200 bg-pink-50 text-pink-700'
                    : 'border-slate-200 text-slate-700 hover:bg-slate-100'
                }`}
              >
                <BarChart3 className="h-3.5 w-3.5" /> Analytics
              </button>
              <Link
                to={`/posts/${post.id}/edit`}
                className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-100"
              >
                <Edit3 className="h-3.5 w-3.5" /> Edit
              </Link>
              <button
                type="button"
                disabled={deleting}
                onClick={handleDelete}
                className="inline-flex items-center gap-1.5 rounded-xl border border-rose-200 px-3 py-1.5 text-xs font-semibold text-rose-600 hover:bg-rose-50 disabled:opacity-50"
              >
                <Trash2 className="h-3.5 w-3.5" /> Delete
              </button>
            </div>
          )}
        </div>

        {/* Multi-media carousel */}
        {images.length > 0 && (
          <div className="relative bg-slate-950">
            {isVideoUrl(images[activeImage]?.imageUrl) ? (
              <video
                key={images[activeImage]?.id || activeImage}
                src={resolveMediaUrl(images[activeImage]?.imageUrl)}
                controls
                playsInline
                preload="metadata"
                className="mx-auto max-h-[560px] w-full bg-black object-contain"
              />
            ) : (
              <img
                src={resolveMediaUrl(images[activeImage]?.imageUrl)}
                alt={images[activeImage]?.altText || post.title}
                className="mx-auto max-h-[560px] w-full object-contain"
              />
            )}
            {images.length > 1 && (
              <>
                <button
                  type="button"
                  onClick={() => setActiveImage((prev) => (prev - 1 + images.length) % images.length)}
                  className="absolute left-3 top-1/2 flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-full bg-white/85 text-slate-900 shadow hover:bg-white"
                  aria-label="Previous media"
                >
                  <ChevronLeft className="h-5 w-5" />
                </button>
                <button
                  type="button"
                  onClick={() => setActiveImage((prev) => (prev + 1) % images.length)}
                  className="absolute right-3 top-1/2 flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-full bg-white/85 text-slate-900 shadow hover:bg-white"
                  aria-label="Next media"
                >
                  <ChevronRight className="h-5 w-5" />
                </button>
                <div className="absolute bottom-3 left-1/2 flex -translate-x-1/2 gap-1.5">
                  {images.map((img, idx) => (
                    <button
                      key={img.id}
                      type="button"
                      onClick={() => setActiveImage(idx)}
                      className={`h-2 w-2 rounded-full transition ${
                        idx === activeImage ? 'bg-white' : 'bg-white/40'
                      }`}
                      aria-label={`View media ${idx + 1}`}
                    />
                  ))}
                </div>
              </>
            )}
          </div>
        )}

        {/* Content */}
        <div className="p-5 sm:p-7">
          {post.categories?.length > 0 && (
            <div className="mb-3 flex flex-wrap gap-1.5">
              {post.categories.map((cat) => (
                <Link
                  key={cat.id}
                  to={`/explore?category=${encodeURIComponent(cat.slug)}`}
                  className="rounded-full bg-slate-100 px-3 py-1 text-xs font-semibold text-slate-700 hover:bg-slate-200"
                >
                  {cat.name}
                </Link>
              ))}
            </div>
          )}

          <h1 className="text-2xl font-extrabold tracking-tight text-slate-900 sm:text-3xl">
            {post.title}
          </h1>

          <div className="mt-4 whitespace-pre-wrap text-[15px] leading-7 text-slate-700">
            {post.content}
          </div>

          {post.hashtags?.length > 0 && (
            <div className="mt-5 flex flex-wrap gap-2">
              {post.hashtags.map((tag) => (
                <Link
                  key={tag}
                  to={`/explore?hashtag=${encodeURIComponent(tag)}`}
                  className="text-sm font-medium text-pink-600 hover:text-pink-700 hover:underline"
                >
                  #{tag}
                </Link>
              ))}
            </div>
          )}

          {/* Engagement bar */}
          <div className="mt-6 flex items-center gap-6 border-t border-slate-100 pt-4">
            <div className="inline-flex items-center gap-1.5">
              <button
                type="button"
                onClick={handleToggleLike}
                className={`inline-flex items-center gap-1.5 text-sm font-semibold transition ${
                  post.isLikedByCurrentUser ? 'text-rose-600' : 'text-slate-600 hover:text-rose-600'
                }`}
              >
                <Heart className={`h-5 w-5 ${post.isLikedByCurrentUser ? 'fill-rose-600' : ''}`} />
              </button>
              <button
                type="button"
                onClick={() => setShowLikedBy(true)}
                className="text-sm font-semibold text-slate-700 hover:text-pink-600 hover:underline"
              >
                {formatCount(post.likeCount)} Likes
              </button>
            </div>

            <span className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-600">
              <MessageCircle className="h-5 w-5" />
              <span>{formatCount(post.commentCount)} Comments</span>
            </span>

            <span className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-500">
              <Eye className="h-4 w-4" />
              <span>{formatCount(post.viewCount)} Views</span>
            </span>

            {isAuthenticated && user?.id !== post.author?.id && (
              <button
                type="button"
                onClick={() => setShowReport(true)}
                className="ml-auto inline-flex items-center gap-1 text-xs font-medium text-slate-400 hover:text-rose-600"
              >
                <Flag className="h-3.5 w-3.5" /> Report
              </button>
            )}
          </div>
        </div>
      </article>

      {canModify && (
        <PostAnalyticsPanel
          postId={post.id}
          isOpen={showAnalytics}
          onToggle={() => setShowAnalytics((prev) => !prev)}
        />
      )}

      <CommentSection
        postId={post.id}
        onCommentCountDelta={(delta) =>
          setPost((prev) =>
            prev ? { ...prev, commentCount: Math.max(0, (prev.commentCount || 0) + delta) } : prev,
          )
        }
      />

      <LikedByModal
        isOpen={showLikedBy}
        onClose={() => setShowLikedBy(false)}
        postId={post.id}
      />

      <ReportModal
        isOpen={showReport}
        onClose={() => setShowReport(false)}
        targetType={1}
        targetId={post.id}
        targetLabel="post"
      />
    </div>
  )
}
