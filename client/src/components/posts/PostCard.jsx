import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { Eye, Film, Heart, Images, MessageCircle } from 'lucide-react'
import Avatar from '../ui/Avatar'
import { isVideoUrl, resolveMediaUrl } from '../../api/config'
import { postsApi } from '../../api/postsApi'
import { useAuth } from '../../context/AuthContext'
import { formatCount, formatRelativeTime } from '../../utils/formatters'

export default function PostCard({ post, onLikeChange }) {
  const { isAuthenticated } = useAuth()
  const navigate = useNavigate()
  const [liked, setLiked] = useState(Boolean(post.isLikedByCurrentUser))
  const [likeCount, setLikeCount] = useState(post.likeCount ?? 0)
  const [liking, setLiking] = useState(false)
  const [popping, setPopping] = useState(false)

  const handleToggleLike = async () => {
    if (!isAuthenticated) {
      navigate('/login')
      return
    }
    if (liking) return

    setLiking(true)
    const prevLiked = liked
    const prevCount = likeCount
    setLiked(!prevLiked)
    setLikeCount(Math.max(0, prevCount + (prevLiked ? -1 : 1)))
    if (!prevLiked) {
      setPopping(true)
      setTimeout(() => setPopping(false), 380)
    }

    try {
      const res = prevLiked ? await postsApi.unlikePost(post.id) : await postsApi.likePost(post.id)
      setLiked(res.isLiked)
      setLikeCount(res.likeCount)
      onLikeChange?.(post.id, res)
    } catch {
      setLiked(prevLiked)
      setLikeCount(prevCount)
    } finally {
      setLiking(false)
    }
  }

  return (
    <article className="overflow-hidden rounded-3xl border border-slate-200/75 bg-white/95 shadow-[0_2px_20px_-8px_rgba(15,23,42,0.08)] backdrop-blur-sm transition-all duration-300 hover:-translate-y-0.5 hover:border-pink-200/80 hover:shadow-[0_12px_32px_-12px_rgba(236,72,153,0.14)]">
      {/* Header */}
      <div className="flex items-center justify-between px-4 py-3.5 sm:px-5">
        <Link to={`/users/${post.author?.userName}`} className="flex items-center gap-3 group">
          <Avatar src={post.author?.profileImageUrl} name={post.author?.displayName || post.author?.userName} size="sm" />
          <div className="leading-tight">
            <p className="text-sm font-semibold text-slate-900 transition-colors group-hover:text-pink-600">
              {post.author?.displayName || post.author?.userName}
            </p>
            <p className="mt-0.5 text-xs text-slate-500">
              @{post.author?.userName} <span className="text-slate-300">·</span> {formatRelativeTime(post.createdAt)}
            </p>
          </div>
        </Link>

        {post.categories?.length > 0 && (
          <div className="hidden flex-wrap gap-1.5 sm:flex">
            {post.categories.slice(0, 2).map((cat) => (
              <span
                key={cat}
                className="rounded-full border border-slate-200/70 bg-slate-50 px-2.5 py-0.5 text-[11px] font-semibold text-slate-600"
              >
                {cat}
              </span>
            ))}
          </div>
        )}
      </div>

      {/* Cover media */}
      {post.coverImageUrl && (
        isVideoUrl(post.coverImageUrl) ? (
          <div className="relative bg-slate-950">
            <video
              src={resolveMediaUrl(post.coverImageUrl)}
              controls
              playsInline
              preload="metadata"
              className="max-h-[480px] w-full object-contain"
            />
            <span className="pointer-events-none absolute left-3 top-3 inline-flex items-center gap-1 rounded-full bg-slate-900/70 px-2.5 py-1 text-xs font-medium text-white ring-1 ring-white/15 backdrop-blur-md">
              <Film className="h-3.5 w-3.5" />
              Video
            </span>
            {post.imageCount > 1 && (
              <span className="pointer-events-none absolute right-3 top-3 inline-flex items-center gap-1 rounded-full bg-slate-900/70 px-2.5 py-1 text-xs font-medium text-white ring-1 ring-white/15 backdrop-blur-md">
                <Images className="h-3.5 w-3.5" />
                {post.imageCount}
              </span>
            )}
          </div>
        ) : (
          <Link to={`/posts/${post.id}`} className="group/media relative block overflow-hidden bg-slate-100">
            <img
              src={resolveMediaUrl(post.coverImageUrl)}
              alt={post.title}
              className="max-h-[480px] w-full object-cover transition-transform duration-500 ease-out group-hover/media:scale-[1.025]"
              loading="lazy"
            />
            {post.imageCount > 1 && (
              <span className="absolute right-3 top-3 inline-flex items-center gap-1 rounded-full bg-slate-900/70 px-2.5 py-1 text-xs font-medium text-white ring-1 ring-white/15 backdrop-blur-md">
                <Images className="h-3.5 w-3.5" />
                {post.imageCount}
              </span>
            )}
          </Link>
        )
      )}

      {/* Body */}
      <div className="px-4 py-4 sm:px-5 sm:py-5">
        <Link to={`/posts/${post.id}`} className="block group">
          <h2 className="font-display text-lg font-bold tracking-tight text-slate-900 transition-colors group-hover:text-pink-600 sm:text-xl">
            {post.title}
          </h2>
          <p className="mt-1.5 line-clamp-3 text-sm leading-6 text-slate-600">
            {post.contentPreview}
          </p>
        </Link>

        {post.hashtags?.length > 0 && (
          <div className="mt-3.5 flex flex-wrap gap-1.5">
            {post.hashtags.slice(0, 6).map((tag) => (
              <Link
                key={tag}
                to={`/explore?hashtag=${encodeURIComponent(tag)}`}
                className="rounded-full bg-pink-50/80 px-2.5 py-0.5 text-xs font-medium text-pink-600 transition hover:bg-pink-100 hover:text-pink-700"
              >
                #{tag}
              </Link>
            ))}
          </div>
        )}

        {/* Footer actions */}
        <div className="mt-4 flex items-center justify-between border-t border-slate-100 pt-3.5">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleToggleLike}
              disabled={liking}
              className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-sm font-medium transition ${
                liked
                  ? 'bg-rose-50 text-rose-600'
                  : 'text-slate-600 hover:bg-rose-50/70 hover:text-rose-600'
              }`}
              aria-label={liked ? 'Unlike post' : 'Like post'}
            >
              <Heart className={`h-4 w-4 ${liked ? 'fill-rose-600' : ''} ${popping ? 'like-pop' : ''}`} />
              <span>{formatCount(likeCount)}</span>
            </button>

            <Link
              to={`/posts/${post.id}#comments`}
              className="inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-sm font-medium text-slate-600 transition hover:bg-pink-50/70 hover:text-pink-600"
            >
              <MessageCircle className="h-4 w-4" />
              <span>{formatCount(post.commentCount)}</span>
            </Link>

            <span className="inline-flex items-center gap-1.5 rounded-full px-2.5 py-1.5 text-xs font-medium text-slate-500">
              <Eye className="h-4 w-4" />
              <span>{formatCount(post.viewCount)}</span>
            </span>
          </div>

          <Link
            to={`/posts/${post.id}`}
            className="inline-flex items-center gap-1 rounded-full bg-slate-900 px-3.5 py-1.5 text-xs font-semibold text-white transition hover:bg-gradient-to-r hover:from-pink-600 hover:to-purple-600"
          >
            Read more →
          </Link>
        </div>
      </div>
    </article>
  )
}
