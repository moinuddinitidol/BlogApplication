import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { Bell, Check, CheckCheck, Heart, MessageCircle, UserPlus } from 'lucide-react'
import { notificationsApi } from '../api/usersApi'
import { extractErrorMessage } from '../api/client'
import Avatar from '../components/ui/Avatar'
import Spinner from '../components/ui/Spinner'
import Pagination from '../components/ui/Pagination'
import EmptyState from '../components/ui/EmptyState'
import { formatRelativeTime } from '../utils/formatters'

function getNotificationIcon(type) {
  switch (type) {
    case 1: // PostLiked
      return <Heart className="h-4 w-4 text-rose-500 fill-rose-500" />
    case 2: // CommentAdded
    case 3: // CommentReplied
      return <MessageCircle className="h-4 w-4 text-sky-500" />
    case 4: // UserFollowed
      return <UserPlus className="h-4 w-4 text-emerald-500" />
    default:
      return <Bell className="h-4 w-4 text-pink-500" />
  }
}

export default function NotificationsPage() {
  const [unreadOnly, setUnreadOnly] = useState(false)
  const [page, setPage] = useState(1)
  const [data, setData] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  const load = () => {
    setLoading(true)
    setError('')
    notificationsApi
      .list({ unreadOnly, pageNumber: page, pageSize: 15 })
      .then(setData)
      .catch((err) => setError(extractErrorMessage(err)))
      .finally(() => setLoading(false))
  }

  useEffect(() => {
    load()
  }, [unreadOnly, page]) // eslint-disable-line react-hooks/exhaustive-deps

  const handleMarkRead = async (id) => {
    try {
      await notificationsApi.markAsRead(id)
      setData((prev) =>
        prev
          ? {
              ...prev,
              items: prev.items.map((n) => (n.id === id ? { ...n, isRead: true } : n)),
            }
          : prev,
      )
    } catch {
      // ignore transient error
    }
  }

  const handleMarkAllRead = async () => {
    try {
      await notificationsApi.markAllAsRead()
      load()
    } catch (err) {
      setError(extractErrorMessage(err))
    }
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-extrabold text-slate-900">Notifications</h1>
          <p className="text-xs text-slate-500">Likes, comments, replies, and new followers.</p>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => {
              setUnreadOnly(false)
              setPage(1)
            }}
            className={`rounded-full px-3.5 py-1.5 text-xs font-semibold ${
              !unreadOnly ? 'bg-slate-900 text-white' : 'border border-slate-200 bg-white text-slate-600'
            }`}
          >
            All
          </button>
          <button
            type="button"
            onClick={() => {
              setUnreadOnly(true)
              setPage(1)
            }}
            className={`rounded-full px-3.5 py-1.5 text-xs font-semibold ${
              unreadOnly ? 'bg-slate-900 text-white' : 'border border-slate-200 bg-white text-slate-600'
            }`}
          >
            Unread
          </button>
          <button
            type="button"
            onClick={handleMarkAllRead}
            className="inline-flex items-center gap-1 rounded-full border border-slate-200 bg-white px-3.5 py-1.5 text-xs font-semibold text-pink-600 hover:bg-pink-50"
          >
            <CheckCheck className="h-3.5 w-3.5" /> Mark all read
          </button>
        </div>
      </div>

      {error && (
        <div className="rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
          {error}
        </div>
      )}

      {loading ? (
        <div className="flex justify-center py-16">
          <Spinner size="lg" />
        </div>
      ) : data?.items?.length > 0 ? (
        <div className="overflow-hidden rounded-3xl border border-slate-200 bg-white divide-y divide-slate-100 shadow-sm">
          {data.items.map((n) => (
            <div
              key={n.id}
              className={`flex items-center gap-3.5 px-4 py-3.5 transition sm:px-5 ${
                n.isRead ? 'bg-white' : 'bg-pink-50/40'
              }`}
            >
              <div className="relative">
                <Avatar
                  src={n.actor?.profileImageUrl}
                  name={n.actor?.displayName || n.actor?.userName || 'System'}
                  size="sm"
                />
                <span className="absolute -bottom-1 -right-1 flex h-5 w-5 items-center justify-center rounded-full bg-white shadow-sm ring-1 ring-slate-200">
                  {getNotificationIcon(n.type)}
                </span>
              </div>

              <div className="min-w-0 flex-1 text-sm">
                <p className="text-slate-800">
                  {n.actor && (
                    <Link
                      to={`/users/${n.actor.userName}`}
                      className="font-semibold text-slate-900 hover:text-pink-600"
                    >
                      {n.actor.displayName || n.actor.userName}{' '}
                    </Link>
                  )}
                  <span>{n.message}</span>
                </p>
                <div className="mt-0.5 flex items-center gap-3 text-xs text-slate-500">
                  <span>{formatRelativeTime(n.createdAt)}</span>
                  {n.postId && (
                    <Link to={`/posts/${n.postId}`} className="font-medium text-pink-600 hover:underline">
                      View post
                    </Link>
                  )}
                </div>
              </div>

              {!n.isRead && (
                <button
                  type="button"
                  onClick={() => handleMarkRead(n.id)}
                  title="Mark as read"
                  className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-slate-200 bg-white text-slate-500 hover:border-pink-300 hover:text-pink-600"
                >
                  <Check className="h-4 w-4" />
                </button>
              )}
            </div>
          ))}
        </div>
      ) : (
        <EmptyState
          icon={Bell}
          title={unreadOnly ? 'All caught up!' : 'No notifications yet'}
          description={
            unreadOnly
              ? 'You have no unread notifications right now.'
              : 'When people like, comment, reply, or follow you, notifications appear here.'
          }
        />
      )}

      {data && (
        <Pagination
          pageNumber={data.pageNumber}
          totalPages={data.totalPages}
          hasPreviousPage={data.hasPreviousPage}
          hasNextPage={data.hasNextPage}
          onPageChange={setPage}
        />
      )}
    </div>
  )
}
