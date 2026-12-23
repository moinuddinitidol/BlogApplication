import { useEffect, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { Camera, Edit3, FileText, KeyRound, UserCheck, UserPlus } from 'lucide-react'
import { usersApi } from '../api/usersApi'
import { postsApi } from '../api/postsApi'
import { extractErrorMessage } from '../api/client'
import { useAuth } from '../context/AuthContext'
import Avatar from '../components/ui/Avatar'
import Spinner from '../components/ui/Spinner'
import Modal from '../components/ui/Modal'
import PostCard from '../components/posts/PostCard'
import Pagination from '../components/ui/Pagination'
import EmptyState from '../components/ui/EmptyState'
import FollowListModal from '../components/users/FollowListModal'
import { formatCount } from '../utils/formatters'

export default function ProfilePage() {
  const { userName } = useParams()
  const { user: currentUser, isAuthenticated, updateUser } = useAuth()
  const navigate = useNavigate()

  const isMeRoute = !userName

  const [profile, setProfile] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  const [postsPage, setPostsPage] = useState(1)
  const [postsData, setPostsData] = useState(null)
  const [loadingPosts, setLoadingPosts] = useState(false)

  const [followLoading, setFollowLoading] = useState(false)
  const [followModal, setFollowModal] = useState(null) // 'followers' | 'following' | null

  const [showEdit, setShowEdit] = useState(false)
  const [editForm, setEditForm] = useState({ displayName: '', bio: '' })
  const [savingEdit, setSavingEdit] = useState(false)
  const [uploadingImage, setUploadingImage] = useState(false)

  useEffect(() => {
    let active = true
    setLoading(true)
    setError('')
    setPostsPage(1)

    const req = isMeRoute ? usersApi.getMe() : usersApi.getByUserName(userName)
    req
      .then((res) => {
        if (!active) return
        setProfile(res)
        setEditForm({ displayName: res.displayName || '', bio: res.bio || '' })
      })
      .catch((err) => active && setError(extractErrorMessage(err)))
      .finally(() => active && setLoading(false))

    return () => {
      active = false
    }
  }, [userName, isMeRoute])

  useEffect(() => {
    if (!profile?.id) return
    let active = true
    setLoadingPosts(true)

    postsApi
      .getByUser(profile.id, { pageNumber: postsPage, pageSize: 10 })
      .then((res) => active && setPostsData(res))
      .catch(() => {})
      .finally(() => active && setLoadingPosts(false))

    return () => {
      active = false
    }
  }, [profile?.id, postsPage])

  const isOwner = isAuthenticated && profile && currentUser?.id === profile.id

  const handleToggleFollow = async () => {
    if (!isAuthenticated) {
      navigate('/login')
      return
    }
    if (!profile || followLoading) return

    setFollowLoading(true)
    try {
      if (profile.isFollowing) {
        await usersApi.unfollow(profile.id)
        setProfile((prev) =>
          prev
            ? { ...prev, isFollowing: false, followersCount: Math.max(0, prev.followersCount - 1) }
            : prev,
        )
      } else {
        await usersApi.follow(profile.id)
        setProfile((prev) =>
          prev ? { ...prev, isFollowing: true, followersCount: prev.followersCount + 1 } : prev,
        )
      }
    } catch (err) {
      setError(extractErrorMessage(err))
    } finally {
      setFollowLoading(false)
    }
  }

  const handleSaveProfile = async (e) => {
    e.preventDefault()
    setSavingEdit(true)
    setError('')
    try {
      const updated = await usersApi.updateMe(editForm)
      setProfile(updated)
      updateUser({ displayName: updated.displayName })
      setShowEdit(false)
    } catch (err) {
      setError(extractErrorMessage(err))
    } finally {
      setSavingEdit(false)
    }
  }

  const handleAvatarUpload = async (e) => {
    const file = e.target.files?.[0]
    if (!file) return
    setUploadingImage(true)
    setError('')
    try {
      const res = await usersApi.uploadProfileImage(file)
      setProfile((prev) => (prev ? { ...prev, profileImageUrl: res.profileImageUrl } : prev))
      updateUser({ profileImageUrl: res.profileImageUrl })
    } catch (err) {
      setError(extractErrorMessage(err))
    } finally {
      setUploadingImage(false)
      e.target.value = ''
    }
  }

  if (loading) {
    return (
      <div className="flex justify-center py-24">
        <Spinner size="lg" />
      </div>
    )
  }

  if (error && !profile) {
    return (
      <div className="rounded-2xl border border-rose-200 bg-rose-50 p-6 text-sm text-rose-700">
        {error}
      </div>
    )
  }

  return (
    <div className="space-y-6">
      {/* Profile header card */}
      <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8">
        {error && (
          <div className="mb-4 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2 text-xs text-rose-700">
            {error}
          </div>
        )}

        <div className="flex flex-col items-center gap-6 sm:flex-row sm:items-start">
          {/* Avatar + Upload overlay for owner */}
          <div className="relative">
            <Avatar
              src={profile.profileImageUrl}
              name={profile.displayName || profile.userName}
              size="xl"
            />
            {isOwner && (
              <label
                className="absolute bottom-0 right-0 flex h-8 w-8 cursor-pointer items-center justify-center rounded-full bg-slate-900 text-white shadow ring-2 ring-white hover:bg-pink-600"
                title="Upload profile image"
              >
                {uploadingImage ? (
                  <Spinner size="sm" className="border-white/30 border-t-white" />
                ) : (
                  <Camera className="h-4 w-4" />
                )}
                <input
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  onChange={handleAvatarUpload}
                  className="hidden"
                />
              </label>
            )}
          </div>

          {/* Info */}
          <div className="flex-1 text-center sm:text-left">
            <div className="flex flex-col items-center gap-3 sm:flex-row sm:justify-between">
              <div>
                <h1 className="text-2xl font-extrabold text-slate-900">{profile.displayName}</h1>
                <p className="text-sm text-slate-500">@{profile.userName}</p>
              </div>

              <div className="flex flex-wrap justify-center gap-2">
                {isOwner ? (
                  <>
                    <button
                      type="button"
                      onClick={() => setShowEdit(true)}
                      className="inline-flex items-center gap-1.5 rounded-xl bg-slate-100 px-4 py-2 text-xs font-semibold text-slate-900 transition hover:bg-slate-200"
                    >
                      <Edit3 className="h-3.5 w-3.5" /> Edit profile
                    </button>
                    <Link
                      to="/change-password"
                      className="inline-flex items-center gap-1.5 rounded-xl bg-slate-100 px-4 py-2 text-xs font-semibold text-slate-700 transition hover:bg-slate-200"
                    >
                      <KeyRound className="h-3.5 w-3.5" /> Change password
                    </Link>
                  </>
                ) : (
                  <button
                    type="button"
                    disabled={followLoading}
                    onClick={handleToggleFollow}
                    className={`inline-flex items-center gap-1.5 rounded-xl px-5 py-2 text-xs font-semibold transition disabled:opacity-60 ${
                      profile.isFollowing
                        ? 'border border-slate-300 bg-white text-slate-800 hover:bg-slate-100'
                        : 'bg-gradient-to-r from-pink-600 to-purple-600 text-white shadow-sm hover:from-pink-700 hover:to-purple-700'
                    }`}
                  >
                    {profile.isFollowing ? (
                      <>
                        <UserCheck className="h-4 w-4" /> Following
                      </>
                    ) : (
                      <>
                        <UserPlus className="h-4 w-4" /> Follow
                      </>
                    )}
                  </button>
                )}
              </div>
            </div>

            {profile.bio && (
              <p className="mt-3 max-w-xl whitespace-pre-wrap text-sm leading-6 text-slate-700">
                {profile.bio}
              </p>
            )}

            {/* Stats */}
            <div className="mt-5 flex justify-center gap-6 border-t border-slate-100 pt-4 sm:justify-start">
              <div>
                <p className="text-lg font-extrabold text-slate-900">{formatCount(profile.postsCount)}</p>
                <p className="text-xs text-slate-500">Posts</p>
              </div>
              <button
                type="button"
                onClick={() => setFollowModal('followers')}
                className="text-center transition hover:text-pink-600 sm:text-left"
              >
                <p className="text-lg font-extrabold text-slate-900">{formatCount(profile.followersCount)}</p>
                <p className="text-xs text-slate-500">Followers</p>
              </button>
              <button
                type="button"
                onClick={() => setFollowModal('following')}
                className="text-center transition hover:text-pink-600 sm:text-left"
              >
                <p className="text-lg font-extrabold text-slate-900">{formatCount(profile.followingCount)}</p>
                <p className="text-xs text-slate-500">Following</p>
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* User's posts */}
      <div className="space-y-4">
        <h2 className="text-sm font-bold uppercase tracking-wider text-slate-500">
          Posts
        </h2>

        {loadingPosts ? (
          <div className="flex justify-center py-12">
            <Spinner />
          </div>
        ) : postsData?.items?.length > 0 ? (
          <>
            <div className="space-y-5">
              {postsData.items.map((post) => (
                <PostCard key={post.id} post={post} />
              ))}
            </div>
            <Pagination
              pageNumber={postsData.pageNumber}
              totalPages={postsData.totalPages}
              hasPreviousPage={postsData.hasPreviousPage}
              hasNextPage={postsData.hasNextPage}
              onPageChange={setPostsPage}
            />
          </>
        ) : (
          <EmptyState
            icon={FileText}
            title="No posts yet"
            description={
              isOwner
                ? 'Share your first story or photo with the community!'
                : `@${profile.userName} hasn't posted anything yet.`
            }
          />
        )}
      </div>

      {/* Edit Profile Modal */}
      <Modal isOpen={showEdit} onClose={() => setShowEdit(false)} title="Edit Profile">
        <form onSubmit={handleSaveProfile} className="space-y-4">
          <div>
            <label htmlFor="editDisplayName" className="block text-xs font-semibold text-slate-700">
              Display Name
            </label>
            <input
              id="editDisplayName"
              type="text"
              required
              maxLength={100}
              value={editForm.displayName}
              onChange={(e) => setEditForm((prev) => ({ ...prev, displayName: e.target.value }))}
              className="mt-1 w-full rounded-xl border border-slate-300 bg-slate-50 px-3.5 py-2 text-sm outline-none focus:border-pink-500 focus:bg-white"
            />
          </div>
          <div>
            <label htmlFor="editBio" className="block text-xs font-semibold text-slate-700">
              Bio
            </label>
            <textarea
              id="editBio"
              rows={3}
              maxLength={500}
              value={editForm.bio}
              onChange={(e) => setEditForm((prev) => ({ ...prev, bio: e.target.value }))}
              placeholder="Tell people about yourself..."
              className="mt-1 w-full rounded-xl border border-slate-300 bg-slate-50 px-3.5 py-2 text-sm outline-none focus:border-pink-500 focus:bg-white"
            />
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setShowEdit(false)}
              className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-100"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={savingEdit}
              className="rounded-xl bg-gradient-to-r from-pink-600 to-purple-600 px-4 py-2 text-xs font-semibold text-white disabled:opacity-60"
            >
              {savingEdit ? 'Saving...' : 'Save Changes'}
            </button>
          </div>
        </form>
      </Modal>

      <FollowListModal
        isOpen={Boolean(followModal)}
        onClose={() => setFollowModal(null)}
        userId={profile?.id}
        mode={followModal || 'followers'}
      />
    </div>
  )
}
