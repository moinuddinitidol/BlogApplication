import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { usersApi } from '../../api/usersApi'
import { extractErrorMessage } from '../../api/client'
import Modal from '../ui/Modal'
import Avatar from '../ui/Avatar'
import Spinner from '../ui/Spinner'
import Pagination from '../ui/Pagination'

export default function FollowListModal({ isOpen, onClose, userId, mode }) {
  const [page, setPage] = useState(1)
  const [data, setData] = useState(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    setPage(1)
  }, [userId, mode, isOpen])

  useEffect(() => {
    if (!isOpen || !userId) return
    let active = true
    setLoading(true)
    setError('')

    const req =
      mode === 'followers'
        ? usersApi.getFollowers(userId, { pageNumber: page, pageSize: 15 })
        : usersApi.getFollowing(userId, { pageNumber: page, pageSize: 15 })

    req
      .then((res) => active && setData(res))
      .catch((err) => active && setError(extractErrorMessage(err)))
      .finally(() => active && setLoading(false))

    return () => {
      active = false
    }
  }, [isOpen, userId, mode, page])

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={mode === 'followers' ? 'Followers' : 'Following'}
    >
      {error && (
        <div className="rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-700">
          {error}
        </div>
      )}

      {loading ? (
        <div className="flex justify-center py-8">
          <Spinner />
        </div>
      ) : data?.items?.length > 0 ? (
        <>
          <div className="space-y-2">
            {data.items.map((u) => (
              <Link
                key={u.id}
                to={`/users/${u.userName}`}
                onClick={onClose}
                className="flex items-center gap-3 rounded-xl px-2 py-2 transition hover:bg-slate-50"
              >
                <Avatar src={u.profileImageUrl} name={u.displayName || u.userName} size="sm" />
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-semibold text-slate-900">{u.displayName}</p>
                  <p className="truncate text-xs text-slate-500">@{u.userName}</p>
                </div>
              </Link>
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
        <p className="py-6 text-center text-sm text-slate-500">
          {mode === 'followers' ? 'No followers yet.' : 'Not following anyone yet.'}
        </p>
      )}
    </Modal>
  )
}
