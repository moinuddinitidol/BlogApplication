import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  FileText,
  Flag,
  FolderKanban,
  LayoutDashboard,
  Lock,
  MessageSquare,
  Plus,
  Search,
  Trash2,
  Unlock,
  Users,
} from 'lucide-react'
import { adminApi } from '../api/adminApi'
import { postsApi } from '../api/postsApi'
import { extractErrorMessage } from '../api/client'
import { useAuth } from '../context/AuthContext'
import Spinner from '../components/ui/Spinner'
import Modal from '../components/ui/Modal'
import Pagination from '../components/ui/Pagination'
import { formatRelativeTime } from '../utils/formatters'

const REPORT_STATUS_LABELS = {
  1: { label: 'Pending', cls: 'bg-amber-50 text-amber-700 ring-amber-200' },
  2: { label: 'Reviewed', cls: 'bg-sky-50 text-sky-700 ring-sky-200' },
  3: { label: 'Resolved', cls: 'bg-emerald-50 text-emerald-700 ring-emerald-200' },
  4: { label: 'Dismissed', cls: 'bg-slate-100 text-slate-600 ring-slate-200' },
}

const REPORT_TARGET_LABELS = { 1: 'Post', 2: 'Comment', 3: 'User' }

export default function AdminPage() {
  const { isAdmin } = useAuth()
  const [tab, setTab] = useState('dashboard')
  const [error, setError] = useState('')

  const [dashboard, setDashboard] = useState(null)
  const [usersData, setUsersData] = useState(null)
  const [postsData, setPostsData] = useState(null)
  const [commentsData, setCommentsData] = useState(null)
  const [categories, setCategories] = useState([])
  const [reportsData, setReportsData] = useState(null)

  const [search, setSearch] = useState('')
  const [page, setPage] = useState(1)
  const [loading, setLoading] = useState(false)

  // Category form
  const [catName, setCatName] = useState('')
  const [catDesc, setCatDesc] = useState('')
  const [savingCat, setSavingCat] = useState(false)

  // Report review modal
  const [activeReport, setActiveReport] = useState(null)
  const [reviewStatus, setReviewStatus] = useState(3)
  const [reviewNotes, setReviewNotes] = useState('')
  const [reviewing, setReviewing] = useState(false)

  const loadTab = async () => {
    setLoading(true)
    setError('')
    try {
      if (tab === 'dashboard') {
        setDashboard(await adminApi.getDashboard())
      } else if (tab === 'users') {
        setUsersData(await adminApi.getUsers({ search: search.trim() || undefined, pageNumber: page, pageSize: 15 }))
      } else if (tab === 'posts') {
        setPostsData(await adminApi.getPosts({ search: search.trim() || undefined, pageNumber: page, pageSize: 15 }))
      } else if (tab === 'comments') {
        setCommentsData(await adminApi.getComments({ pageNumber: page, pageSize: 15 }))
      } else if (tab === 'categories') {
        setCategories(await postsApi.getCategories())
      } else if (tab === 'reports') {
        setReportsData(await adminApi.getReports({ pageNumber: page, pageSize: 15 }))
      }
    } catch (err) {
      setError(extractErrorMessage(err))
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadTab()
  }, [tab, page]) // eslint-disable-line react-hooks/exhaustive-deps

  const switchTab = (nextTab) => {
    setTab(nextTab)
    setPage(1)
    setSearch('')
  }

  const handleCreateCategory = async (e) => {
    e.preventDefault()
    if (!catName.trim()) return
    setSavingCat(true)
    setError('')
    try {
      await adminApi.createCategory({ name: catName.trim(), description: catDesc.trim() || null })
      setCatName('')
      setCatDesc('')
      loadTab()
    } catch (err) {
      setError(extractErrorMessage(err))
    } finally {
      setSavingCat(false)
    }
  }

  const handleReviewSubmit = async (e) => {
    e.preventDefault()
    if (!activeReport) return
    setReviewing(true)
    setError('')
    try {
      await adminApi.reviewReport(activeReport.id, {
        status: Number(reviewStatus),
        adminNotes: reviewNotes.trim() || null,
      })
      setActiveReport(null)
      setReviewNotes('')
      loadTab()
    } catch (err) {
      setError(extractErrorMessage(err))
    } finally {
      setReviewing(false)
    }
  }

  const tabs = [
    { id: 'dashboard', label: 'Overview', icon: LayoutDashboard },
    { id: 'users', label: 'Users', icon: Users },
    { id: 'posts', label: 'Posts', icon: FileText },
    { id: 'comments', label: 'Comments', icon: MessageSquare },
    { id: 'categories', label: 'Categories', icon: FolderKanban },
    { id: 'reports', label: 'Reports', icon: Flag },
  ]

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-2xl font-extrabold text-slate-900">Admin & Moderation Panel</h1>
        <p className="text-sm text-slate-500">Manage users, content, categories, and reported items.</p>
      </div>

      {/* Tabs */}
      <div className="flex gap-1.5 overflow-x-auto pb-1">
        {tabs.map(({ id, label, icon: Icon }) => (
          <button
            key={id}
            type="button"
            onClick={() => switchTab(id)}
            className={`inline-flex shrink-0 items-center gap-1.5 rounded-full px-4 py-2 text-xs font-semibold transition ${
              tab === id
                ? 'bg-slate-900 text-white shadow-sm'
                : 'border border-slate-200 bg-white text-slate-600 hover:bg-slate-100'
            }`}
          >
            <Icon className="h-3.5 w-3.5" />
            {label}
          </button>
        ))}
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
      ) : (
        <>
          {/* Overview */}
          {tab === 'dashboard' && dashboard && (
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {[
                { label: 'Total Users', value: dashboard.totalUsers, icon: Users, color: 'text-pink-600 bg-pink-50' },
                { label: 'Total Posts', value: dashboard.totalPosts, icon: FileText, color: 'text-purple-600 bg-purple-50' },
                { label: 'Total Comments', value: dashboard.totalComments, icon: MessageSquare, color: 'text-sky-600 bg-sky-50' },
                { label: 'Categories', value: dashboard.totalCategories, icon: FolderKanban, color: 'text-emerald-600 bg-emerald-50' },
                { label: 'Pending Reports', value: dashboard.pendingReports, icon: Flag, color: 'text-amber-600 bg-amber-50' },
              ].map(({ label, value, icon: Icon, color }) => (
                <div key={label} className="flex items-center gap-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
                  <div className={`flex h-12 w-12 items-center justify-center rounded-xl ${color}`}>
                    <Icon className="h-6 w-6" />
                  </div>
                  <div>
                    <p className="text-2xl font-extrabold text-slate-900">{value}</p>
                    <p className="text-xs font-medium text-slate-500">{label}</p>
                  </div>
                </div>
              ))}
            </div>
          )}

          {/* Users */}
          {tab === 'users' && (
            <div className="space-y-4">
              <form
                onSubmit={(e) => {
                  e.preventDefault()
                  setPage(1)
                  loadTab()
                }}
                className="flex gap-2"
              >
                <div className="relative flex-1">
                  <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                  <input
                    type="text"
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    placeholder="Search users by name, username, or email..."
                    className="w-full rounded-xl border border-slate-300 bg-white py-2 pl-9 pr-3 text-sm outline-none focus:border-pink-500"
                  />
                </div>
                <button type="submit" className="rounded-xl bg-slate-900 px-4 py-2 text-xs font-semibold text-white">
                  Search
                </button>
              </form>

              <div className="overflow-x-auto rounded-2xl border border-slate-200 bg-white shadow-sm">
                <table className="w-full text-left text-sm">
                  <thead className="border-b border-slate-100 bg-slate-50 text-xs font-semibold text-slate-500">
                    <tr>
                      <th className="px-4 py-3">User</th>
                      <th className="px-4 py-3">Roles</th>
                      <th className="px-4 py-3">Stats</th>
                      <th className="px-4 py-3">Status</th>
                      {isAdmin && <th className="px-4 py-3 text-right">Actions</th>}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {(usersData?.items || []).map((u) => (
                      <tr key={u.id}>
                        <td className="px-4 py-3">
                          <p className="font-semibold text-slate-900">{u.displayName}</p>
                          <p className="text-xs text-slate-500">@{u.userName} · {u.email}</p>
                        </td>
                        <td className="px-4 py-3">
                          <div className="flex flex-wrap gap-1">
                            {(u.roles || []).map((r) => (
                              <span key={r} className="rounded-full bg-slate-100 px-2 py-0.5 text-[11px] font-semibold text-slate-700">
                                {r}
                              </span>
                            ))}
                          </div>
                        </td>
                        <td className="px-4 py-3 text-xs text-slate-600">
                          {u.postsCount} posts · {u.followersCount} followers
                        </td>
                        <td className="px-4 py-3">
                          <span className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${u.isLockedOut ? 'bg-rose-50 text-rose-700' : 'bg-emerald-50 text-emerald-700'}`}>
                            {u.isLockedOut ? 'Locked' : 'Active'}
                          </span>
                        </td>
                        {isAdmin && (
                          <td className="px-4 py-3 text-right">
                            <div className="inline-flex gap-1.5">
                              <button
                                type="button"
                                onClick={async () => {
                                  await (u.isLockedOut ? adminApi.unlockUser(u.id) : adminApi.lockUser(u.id))
                                  loadTab()
                                }}
                                className="rounded-lg border border-slate-200 p-1.5 text-slate-600 hover:bg-slate-100"
                                title={u.isLockedOut ? 'Unlock user' : 'Lock user'}
                              >
                                {u.isLockedOut ? <Unlock className="h-3.5 w-3.5" /> : <Lock className="h-3.5 w-3.5" />}
                              </button>
                              <button
                                type="button"
                                onClick={async () => {
                                  if (!window.confirm(`Soft-delete @${u.userName}?`)) return
                                  await adminApi.deleteUser(u.id)
                                  loadTab()
                                }}
                                className="rounded-lg border border-rose-200 p-1.5 text-rose-600 hover:bg-rose-50"
                                title="Delete user"
                              >
                                <Trash2 className="h-3.5 w-3.5" />
                              </button>
                            </div>
                          </td>
                        )}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              {usersData && <Pagination {...usersData} onPageChange={setPage} />}
            </div>
          )}

          {/* Posts */}
          {tab === 'posts' && (
            <div className="space-y-4">
              <div className="overflow-x-auto rounded-2xl border border-slate-200 bg-white shadow-sm">
                <table className="w-full text-left text-sm">
                  <thead className="border-b border-slate-100 bg-slate-50 text-xs font-semibold text-slate-500">
                    <tr>
                      <th className="px-4 py-3">Post</th>
                      <th className="px-4 py-3">Author</th>
                      <th className="px-4 py-3">Engagement</th>
                      <th className="px-4 py-3 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {(postsData?.items || []).map((p) => (
                      <tr key={p.id}>
                        <td className="px-4 py-3">
                          <Link to={`/posts/${p.id}`} className="font-semibold text-slate-900 hover:text-pink-600">
                            {p.title}
                          </Link>
                          <p className="text-xs text-slate-400">{formatRelativeTime(p.createdAt)}</p>
                        </td>
                        <td className="px-4 py-3 text-xs text-slate-600">@{p.author?.userName}</td>
                        <td className="px-4 py-3 text-xs text-slate-600">
                          {p.likeCount} likes · {p.commentCount} comments · {p.viewCount} views
                        </td>
                        <td className="px-4 py-3 text-right">
                          <button
                            type="button"
                            onClick={async () => {
                              if (!window.confirm('Soft-delete this post?')) return
                              await adminApi.deletePost(p.id)
                              loadTab()
                            }}
                            className="rounded-lg border border-rose-200 p-1.5 text-rose-600 hover:bg-rose-50"
                            title="Delete post"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              {postsData && <Pagination {...postsData} onPageChange={setPage} />}
            </div>
          )}

          {/* Comments */}
          {tab === 'comments' && (
            <div className="space-y-4">
              <div className="overflow-x-auto rounded-2xl border border-slate-200 bg-white shadow-sm">
                <table className="w-full text-left text-sm">
                  <thead className="border-b border-slate-100 bg-slate-50 text-xs font-semibold text-slate-500">
                    <tr>
                      <th className="px-4 py-3">Content</th>
                      <th className="px-4 py-3">Author</th>
                      <th className="px-4 py-3">Level</th>
                      <th className="px-4 py-3 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {(commentsData?.items || []).map((c) => (
                      <tr key={c.id}>
                        <td className="max-w-md truncate px-4 py-3 text-slate-700">{c.content}</td>
                        <td className="px-4 py-3 text-xs text-slate-600">@{c.author?.userName}</td>
                        <td className="px-4 py-3 text-xs text-slate-500">L{c.depth + 1}</td>
                        <td className="px-4 py-3 text-right">
                          <button
                            type="button"
                            onClick={async () => {
                              if (!window.confirm('Soft-delete this comment?')) return
                              await adminApi.deleteComment(c.id)
                              loadTab()
                            }}
                            className="rounded-lg border border-rose-200 p-1.5 text-rose-600 hover:bg-rose-50"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              {commentsData && <Pagination {...commentsData} onPageChange={setPage} />}
            </div>
          )}

          {/* Categories */}
          {tab === 'categories' && (
            <div className="space-y-4">
              <form onSubmit={handleCreateCategory} className="grid gap-3 rounded-2xl border border-slate-200 bg-white p-4 sm:grid-cols-3">
                <input
                  type="text"
                  required
                  value={catName}
                  onChange={(e) => setCatName(e.target.value)}
                  placeholder="Category name"
                  className="rounded-xl border border-slate-300 bg-slate-50 px-3 py-2 text-sm outline-none focus:border-pink-500"
                />
                <input
                  type="text"
                  value={catDesc}
                  onChange={(e) => setCatDesc(e.target.value)}
                  placeholder="Short description (optional)"
                  className="rounded-xl border border-slate-300 bg-slate-50 px-3 py-2 text-sm outline-none focus:border-pink-500"
                />
                <button
                  type="submit"
                  disabled={savingCat}
                  className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-gradient-to-r from-pink-600 to-purple-600 px-4 py-2 text-xs font-semibold text-white disabled:opacity-50"
                >
                  <Plus className="h-4 w-4" /> Add Category
                </button>
              </form>

              <div className="grid gap-3 sm:grid-cols-2">
                {categories.map((cat) => (
                  <div key={cat.id} className="flex items-start justify-between rounded-2xl border border-slate-200 bg-white p-4">
                    <div>
                      <p className="font-semibold text-slate-900">{cat.name}</p>
                      <p className="text-xs text-slate-500">{cat.description || `/${cat.slug}`}</p>
                      <p className="mt-1 text-[11px] font-medium text-pink-600">{cat.postCount} posts</p>
                    </div>
                    <button
                      type="button"
                      onClick={async () => {
                        if (!window.confirm(`Delete category "${cat.name}"?`)) return
                        await adminApi.deleteCategory(cat.id)
                        loadTab()
                      }}
                      className="rounded-lg border border-rose-200 p-1.5 text-rose-600 hover:bg-rose-50"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Reports */}
          {tab === 'reports' && (
            <div className="space-y-4">
              <div className="overflow-x-auto rounded-2xl border border-slate-200 bg-white shadow-sm">
                <table className="w-full text-left text-sm">
                  <thead className="border-b border-slate-100 bg-slate-50 text-xs font-semibold text-slate-500">
                    <tr>
                      <th className="px-4 py-3">Target</th>
                      <th className="px-4 py-3">Reason</th>
                      <th className="px-4 py-3">Reporter</th>
                      <th className="px-4 py-3">Status</th>
                      <th className="px-4 py-3 text-right">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {(reportsData?.items || []).map((r) => {
                      const badge = REPORT_STATUS_LABELS[r.status] || REPORT_STATUS_LABELS[1]
                      return (
                        <tr key={r.id}>
                          <td className="px-4 py-3 text-xs font-semibold text-slate-700">
                            {REPORT_TARGET_LABELS[r.targetType] || 'Item'}
                          </td>
                          <td className="max-w-xs px-4 py-3 text-xs text-slate-600">{r.reason}</td>
                          <td className="px-4 py-3 text-xs text-slate-500">@{r.reporterUserName}</td>
                          <td className="px-4 py-3">
                            <span className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold ring-1 ${badge.cls}`}>
                              {badge.label}
                            </span>
                          </td>
                          <td className="px-4 py-3 text-right">
                            <button
                              type="button"
                              onClick={() => {
                                setActiveReport(r)
                                setReviewStatus(r.status)
                                setReviewNotes(r.adminNotes || '')
                              }}
                              className="rounded-lg border border-slate-200 px-2.5 py-1 text-xs font-semibold text-slate-700 hover:bg-slate-100"
                            >
                              Review
                            </button>
                          </td>
                        </tr>
                      )
                    })}
                    {(reportsData?.items || []).length === 0 && (
                      <tr>
                        <td colSpan={5} className="px-4 py-8 text-center text-sm text-slate-500">
                          No reports submitted yet.
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
              {reportsData && <Pagination {...reportsData} onPageChange={setPage} />}
            </div>
          )}
        </>
      )}

      {/* Review Report Modal */}
      <Modal
        isOpen={Boolean(activeReport)}
        onClose={() => setActiveReport(null)}
        title="Review Report"
      >
        {activeReport && (
          <form onSubmit={handleReviewSubmit} className="space-y-4">
            <div className="rounded-xl bg-slate-50 p-3 text-xs text-slate-700">
              <p className="font-semibold">Reason:</p>
              <p className="mt-1">{activeReport.reason}</p>
            </div>
            <div>
              <label htmlFor="reviewStatus" className="block text-xs font-semibold text-slate-700">
                Status
              </label>
              <select
                id="reviewStatus"
                value={reviewStatus}
                onChange={(e) => setReviewStatus(Number(e.target.value))}
                className="mt-1 w-full rounded-xl border border-slate-300 bg-slate-50 px-3 py-2 text-sm outline-none focus:border-pink-500"
              >
                <option value={1}>Pending</option>
                <option value={2}>Reviewed</option>
                <option value={3}>Resolved</option>
                <option value={4}>Dismissed</option>
              </select>
            </div>
            <div>
              <label htmlFor="reviewNotes" className="block text-xs font-semibold text-slate-700">
                Admin Notes
              </label>
              <textarea
                id="reviewNotes"
                rows={3}
                value={reviewNotes}
                onChange={(e) => setReviewNotes(e.target.value)}
                className="mt-1 w-full rounded-xl border border-slate-300 bg-slate-50 px-3 py-2 text-sm outline-none focus:border-pink-500"
              />
            </div>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setActiveReport(null)}
                className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-semibold text-slate-700"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={reviewing}
                className="rounded-xl bg-slate-900 px-4 py-2 text-xs font-semibold text-white disabled:opacity-50"
              >
                {reviewing ? 'Saving...' : 'Save Review'}
              </button>
            </div>
          </form>
        )}
      </Modal>
    </div>
  )
}
