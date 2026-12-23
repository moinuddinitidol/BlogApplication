import { useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { CornerDownRight, Edit3, Heart, MessageCircle, Send, Trash2 } from 'lucide-react'
import { commentsApi, likesApi } from '../../api/interactionsApi'
import { extractErrorMessage } from '../../api/client'
import { useAuth } from '../../context/AuthContext'
import Avatar from '../ui/Avatar'
import Spinner from '../ui/Spinner'
import Pagination from '../ui/Pagination'
import { formatCount, formatRelativeTime } from '../../utils/formatters'

const MAX_DEPTH = 4 // 5 levels total: depths 0, 1, 2, 3, 4

function CommentNode({
  comment,
  postId,
  initialReplies = null,
  onTreeChanged,
}) {
  const { user, isAuthenticated, isAdmin } = useAuth()
  const navigate = useNavigate()

  const [liked, setLiked] = useState(Boolean(comment.isLikedByCurrentUser))
  const [likeCount, setLikeCount] = useState(comment.likeCount ?? 0)
  const [content, setContent] = useState(comment.content)
  const [isDeleted, setIsDeleted] = useState(Boolean(comment.isDeleted))

  const [replies, setReplies] = useState(initialReplies ?? comment.replies ?? null)
  const [loadingReplies, setLoadingReplies] = useState(false)

  const [showReplyForm, setShowReplyForm] = useState(false)
  const [replyText, setReplyText] = useState('')
  const [submittingReply, setSubmittingReply] = useState(false)

  const [showEditForm, setShowEditForm] = useState(false)
  const [editText, setEditText] = useState(comment.content)
  const [submittingEdit, setSubmittingEdit] = useState(false)
  const [error, setError] = useState('')

  const canModify = isAuthenticated && !isDeleted && (user?.id === comment.author?.id || isAdmin)
  const canReply = !isDeleted && comment.depth < MAX_DEPTH

  const handleLoadReplies = async () => {
    setLoadingReplies(true)
    try {
      const tree = await commentsApi.getReplies(comment.id)
      setReplies(tree)
    } catch (err) {
      setError(extractErrorMessage(err))
    } finally {
      setLoadingReplies(false)
    }
  }

  const handleToggleLike = async () => {
    if (!isAuthenticated) {
      navigate('/login')
      return
    }
    const prevLiked = liked
    const prevCount = likeCount
    setLiked(!prevLiked)
    setLikeCount(Math.max(0, prevCount + (prevLiked ? -1 : 1)))

    try {
      const res = prevLiked
        ? await likesApi.unlikeComment(comment.id)
        : await likesApi.likeComment(comment.id)
      setLiked(res.isLiked)
      setLikeCount(res.likeCount)
    } catch {
      setLiked(prevLiked)
      setLikeCount(prevCount)
    }
  }

  const handleReplySubmit = async (e) => {
    e.preventDefault()
    if (!replyText.trim()) return
    if (!isAuthenticated) {
      navigate('/login')
      return
    }

    setSubmittingReply(true)
    setError('')
    try {
      const created = await commentsApi.create({
        postId,
        parentCommentId: comment.id,
        content: replyText.trim(),
      })
      setReplyText('')
      setShowReplyForm(false)
      setReplies((prev) => [...(prev || []), { ...created, replies: [] }])
      onTreeChanged?.(1)
    } catch (err) {
      setError(extractErrorMessage(err))
    } finally {
      setSubmittingReply(false)
    }
  }

  const handleEditSubmit = async (e) => {
    e.preventDefault()
    if (!editText.trim()) return
    setSubmittingEdit(true)
    setError('')
    try {
      const updated = await commentsApi.update(comment.id, editText.trim())
      setContent(updated.content)
      setShowEditForm(false)
    } catch (err) {
      setError(extractErrorMessage(err))
    } finally {
      setSubmittingEdit(false)
    }
  }

  const handleDelete = async () => {
    if (!window.confirm('Delete this comment?')) return
    setError('')
    try {
      await commentsApi.remove(comment.id)
      setIsDeleted(true)
      setContent('[deleted]')
      onTreeChanged?.(-1)
    } catch (err) {
      setError(extractErrorMessage(err))
    }
  }

  const childReplyCount = replies ? replies.length : comment.replyCount ?? 0

  return (
    <div className={comment.depth > 0 ? 'mt-3 border-l-2 border-slate-100 pl-3.5 sm:pl-5' : ''}>
      <div className="flex gap-3">
        <Avatar
          src={isDeleted ? null : comment.author?.profileImageUrl}
          name={isDeleted ? '?' : comment.author?.displayName || comment.author?.userName}
          size="xs"
        />
        <div className="min-w-0 flex-1">
          <div className="rounded-2xl bg-slate-50 px-3.5 py-2.5">
            <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
              {isDeleted ? (
                <span className="text-xs font-semibold text-slate-400">[deleted]</span>
              ) : (
                <Link
                  to={`/users/${comment.author?.userName}`}
                  className="text-xs font-semibold text-slate-900 hover:text-pink-600"
                >
                  {comment.author?.displayName || comment.author?.userName}
                </Link>
              )}
              <span className="text-[11px] text-slate-400">
                {formatRelativeTime(comment.createdAt)}
                {comment.depth > 0 && ` · L${comment.depth + 1}`}
              </span>
            </div>

            {showEditForm ? (
              <form onSubmit={handleEditSubmit} className="mt-2 space-y-2">
                <textarea
                  rows={2}
                  required
                  value={editText}
                  onChange={(e) => setEditText(e.target.value)}
                  className="w-full rounded-xl border border-slate-300 bg-white px-3 py-1.5 text-sm outline-none focus:border-pink-500"
                />
                <div className="flex justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => setShowEditForm(false)}
                    className="rounded-lg px-2.5 py-1 text-xs font-medium text-slate-600 hover:bg-slate-200"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={submittingEdit}
                    className="rounded-lg bg-pink-600 px-3 py-1 text-xs font-semibold text-white hover:bg-pink-700 disabled:opacity-50"
                  >
                    Save
                  </button>
                </div>
              </form>
            ) : (
              <p className={`mt-1 whitespace-pre-wrap text-sm leading-5 ${isDeleted ? 'italic text-slate-400' : 'text-slate-700'}`}>
                {content}
              </p>
            )}
          </div>

          {error && <p className="mt-1 text-xs text-rose-600">{error}</p>}

          {/* Action bar */}
          <div className="mt-1.5 flex flex-wrap items-center gap-3 px-1 text-[11px] font-semibold text-slate-500">
            {!isDeleted && (
              <button
                type="button"
                onClick={handleToggleLike}
                className={`inline-flex items-center gap-1 transition ${
                  liked ? 'text-rose-600' : 'hover:text-rose-600'
                }`}
              >
                <Heart className={`h-3.5 w-3.5 ${liked ? 'fill-rose-600' : ''}`} />
                {formatCount(likeCount)}
              </button>
            )}

            {canReply && (
              <button
                type="button"
                onClick={() => setShowReplyForm((prev) => !prev)}
                className="inline-flex items-center gap-1 hover:text-pink-600"
              >
                <CornerDownRight className="h-3.5 w-3.5" /> Reply
              </button>
            )}

            {!isDeleted && comment.depth >= MAX_DEPTH && (
              <span className="font-normal text-slate-400">Max reply depth (5 levels)</span>
            )}

            {canModify && !showEditForm && (
              <>
                <button
                  type="button"
                  onClick={() => {
                    setEditText(content)
                    setShowEditForm(true)
                  }}
                  className="inline-flex items-center gap-1 hover:text-slate-900"
                >
                  <Edit3 className="h-3 w-3" /> Edit
                </button>
                <button
                  type="button"
                  onClick={handleDelete}
                  className="inline-flex items-center gap-1 text-rose-500 hover:text-rose-700"
                >
                  <Trash2 className="h-3 w-3" /> Delete
                </button>
              </>
            )}

            {replies === null && childReplyCount > 0 && (
              <button
                type="button"
                onClick={handleLoadReplies}
                disabled={loadingReplies}
                className="text-pink-600 hover:text-pink-700"
              >
                {loadingReplies ? 'Loading...' : `View replies (${childReplyCount})`}
              </button>
            )}
          </div>

          {/* Inline Reply form */}
          {showReplyForm && (
            <form onSubmit={handleReplySubmit} className="mt-2.5 flex gap-2">
              <input
                type="text"
                required
                value={replyText}
                onChange={(e) => setReplyText(e.target.value)}
                placeholder={`Reply to ${comment.author?.userName}...`}
                className="flex-1 rounded-xl border border-slate-300 bg-white px-3 py-1.5 text-sm outline-none focus:border-pink-500"
              />
              <button
                type="submit"
                disabled={submittingReply}
                className="inline-flex items-center gap-1 rounded-xl bg-pink-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-pink-700 disabled:opacity-50"
              >
                <Send className="h-3.5 w-3.5" />
              </button>
            </form>
          )}

          {/* Nested child replies */}
          {replies && replies.length > 0 && (
            <div className="mt-2 space-y-2">
              {replies.map((reply) => (
                <CommentNode
                  key={reply.id}
                  comment={reply}
                  postId={postId}
                  initialReplies={reply.replies ?? []}
                  onTreeChanged={onTreeChanged}
                />
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  )
}

export default function CommentSection({ postId, onCommentCountDelta }) {
  const { isAuthenticated } = useAuth()
  const navigate = useNavigate()

  const [page, setPage] = useState(1)
  const [data, setData] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  const [newComment, setNewComment] = useState('')
  const [submitting, setSubmitting] = useState(false)

  useEffect(() => {
    let active = true
    setLoading(true)
    setError('')

    commentsApi
      .getByPost(postId, { pageNumber: page, pageSize: 10 })
      .then((res) => active && setData(res))
      .catch((err) => active && setError(extractErrorMessage(err)))
      .finally(() => active && setLoading(false))

    return () => {
      active = false
    }
  }, [postId, page])

  const handleAddComment = async (e) => {
    e.preventDefault()
    if (!newComment.trim()) return
    if (!isAuthenticated) {
      navigate('/login')
      return
    }

    setSubmitting(true)
    setError('')
    try {
      const created = await commentsApi.create({
        postId,
        content: newComment.trim(),
      })
      setNewComment('')
      setData((prev) => ({
        ...(prev || { pageNumber: 1, pageSize: 10, totalPages: 1, totalRecords: 0 }),
        items: [created, ...(prev?.items || [])],
        totalRecords: (prev?.totalRecords || 0) + 1,
      }))
      onCommentCountDelta?.(1)
    } catch (err) {
      setError(extractErrorMessage(err))
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <section id="comments" className="rounded-3xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
      <div className="flex items-center gap-2">
        <MessageCircle className="h-5 w-5 text-pink-600" />
        <h2 className="text-base font-bold text-slate-900">
          Comments {data?.totalRecords > 0 && `(${data.totalRecords})`}
        </h2>
      </div>

      {/* New comment composer */}
      <form onSubmit={handleAddComment} className="mt-4 flex gap-2.5">
        <input
          type="text"
          value={newComment}
          onChange={(e) => setNewComment(e.target.value)}
          placeholder={isAuthenticated ? 'Write a comment...' : 'Sign in to join the conversation...'}
          onFocus={() => {
            if (!isAuthenticated) navigate('/login')
          }}
          className="flex-1 rounded-xl border border-slate-300 bg-slate-50 px-3.5 py-2.5 text-sm outline-none focus:border-pink-500 focus:bg-white focus:ring-2 focus:ring-pink-100"
        />
        <button
          type="submit"
          disabled={submitting || !newComment.trim()}
          className="inline-flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-pink-600 to-purple-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:from-pink-700 hover:to-purple-700 disabled:opacity-50"
        >
          {submitting ? <Spinner size="sm" className="border-white/30 border-t-white" /> : <Send className="h-4 w-4" />}
          <span className="hidden sm:inline">Post</span>
        </button>
      </form>

      {error && (
        <div className="mt-3 rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-700">
          {error}
        </div>
      )}

      {/* Comment list */}
      <div className="mt-6 space-y-5">
        {loading ? (
          <div className="flex justify-center py-8">
            <Spinner />
          </div>
        ) : data?.items?.length > 0 ? (
          <>
            {data.items.map((comment) => (
              <CommentNode
                key={comment.id}
                comment={comment}
                postId={postId}
                onTreeChanged={onCommentCountDelta}
              />
            ))}
            <Pagination
              pageNumber={data.pageNumber}
              totalPages={data.totalPages}
              hasPreviousPage={data.hasPreviousPage}
              hasNextPage={data.hasNextPage}
              onPageChange={setPage}
            />
          </>
        ) : (
          <p className="py-6 text-center text-sm text-slate-500">
            No comments yet. Be the first to share your thoughts!
          </p>
        )}
      </div>
    </section>
  )
}
