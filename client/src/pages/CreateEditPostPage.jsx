import { useEffect, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { AlertCircle, Film, Hash, ImagePlus, Trash2, X } from 'lucide-react'
import { postsApi } from '../api/postsApi'
import { isVideoUrl, resolveMediaUrl } from '../api/config'
import { extractErrorMessage } from '../api/client'
import Spinner from '../components/ui/Spinner'

export default function CreateEditPostPage() {
  const { id } = useParams()
  const isEditing = Boolean(id)
  const navigate = useNavigate()

  const [title, setTitle] = useState('')
  const [content, setContent] = useState('')
  const [selectedCategories, setSelectedCategories] = useState([])
  const [hashtagInput, setHashtagInput] = useState('')
  const [hashtags, setHashtags] = useState([])
  const [categories, setCategories] = useState([])

  const [existingImages, setExistingImages] = useState([])
  const [selectedFiles, setSelectedFiles] = useState([])
  const [previews, setPreviews] = useState([])

  const [loading, setLoading] = useState(isEditing)
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    postsApi.getCategories().then(setCategories).catch(() => {})
  }, [])

  useEffect(() => {
    if (!isEditing) return
    let active = true
    setLoading(true)
    postsApi
      .getById(id)
      .then((post) => {
        if (!active) return
        setTitle(post.title || '')
        setContent(post.content || '')
        setSelectedCategories((post.categories || []).map((c) => c.id))
        setHashtags(post.hashtags || [])
        setExistingImages(post.images || [])
      })
      .catch((err) => active && setError(extractErrorMessage(err)))
      .finally(() => active && setLoading(false))

    return () => {
      active = false
    }
  }, [id, isEditing])

  useEffect(() => {
    const items = selectedFiles.map((file) => ({
      url: URL.createObjectURL(file),
      isVideo: file.type.startsWith('video/') || isVideoUrl(file.name),
    }))
    setPreviews(items)
    return () => items.forEach((item) => URL.revokeObjectURL(item.url))
  }, [selectedFiles])

  const toggleCategory = (catId) => {
    setSelectedCategories((prev) =>
      prev.includes(catId) ? prev.filter((x) => x !== catId) : prev.length < 5 ? [...prev, catId] : prev,
    )
  }

  const addHashtag = () => {
    const cleaned = hashtagInput.trim().replace(/^#+/, '').toLowerCase()
    if (!cleaned || hashtags.includes(cleaned) || hashtags.length >= 15) return
    setHashtags((prev) => [...prev, cleaned])
    setHashtagInput('')
  }

  const handleFileChange = (e) => {
    const files = Array.from(e.target.files || [])
    if (files.length === 0) return
    const maxAllowed = 10 - existingImages.length - selectedFiles.length
    setSelectedFiles((prev) => [...prev, ...files.slice(0, Math.max(0, maxAllowed))])
    e.target.value = ''
  }

  const handleDeleteExistingImage = async (imageId) => {
    try {
      await postsApi.deleteImage(id, imageId)
      setExistingImages((prev) => prev.filter((img) => img.id !== imageId))
    } catch (err) {
      setError(extractErrorMessage(err))
    }
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    setError('')
    setSubmitting(true)

    try {
      if (isEditing) {
        await postsApi.update(id, {
          title: title.trim(),
          content: content.trim(),
          categoryIds: selectedCategories,
          hashtags,
        })
        if (selectedFiles.length > 0) {
          await postsApi.uploadImages(id, selectedFiles)
        }
        navigate(`/posts/${id}`, { replace: true })
      } else {
        const created = await postsApi.createWithImages({
          title: title.trim(),
          content: content.trim(),
          categoryIds: selectedCategories,
          hashtags,
          files: selectedFiles,
        })
        navigate(`/posts/${created.id}`, { replace: true })
      }
    } catch (err) {
      setError(extractErrorMessage(err))
    } finally {
      setSubmitting(false)
    }
  }

  if (loading) {
    return (
      <div className="flex justify-center py-24">
        <Spinner size="lg" />
      </div>
    )
  }

  return (
    <div className="mx-auto max-w-2xl rounded-3xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8">
      <h1 className="text-xl font-extrabold text-slate-900">
        {isEditing ? 'Edit Post' : 'Create New Post'}
      </h1>
      <p className="mt-1 text-sm text-slate-500">
        {isEditing
          ? 'Update your story, categories, hashtags, or media.'
          : 'Share your thoughts and upload up to 10 images or videos in one click.'}
      </p>

      {error && (
        <div className="mt-4 flex items-start gap-2.5 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-sm text-rose-700">
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      <form onSubmit={handleSubmit} className="mt-6 space-y-5">
        <div>
          <label htmlFor="title" className="block text-xs font-semibold text-slate-700">
            Title
          </label>
          <input
            id="title"
            type="text"
            required
            maxLength={200}
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Give your post a catchy title..."
            className="mt-1.5 w-full rounded-xl border border-slate-300 bg-slate-50 px-3.5 py-2.5 text-sm outline-none focus:border-pink-500 focus:bg-white focus:ring-2 focus:ring-pink-100"
          />
        </div>

        <div>
          <label htmlFor="content" className="block text-xs font-semibold text-slate-700">
            Content
          </label>
          <textarea
            id="content"
            rows={6}
            required
            maxLength={5000}
            value={content}
            onChange={(e) => setContent(e.target.value)}
            placeholder="Write your post content..."
            className="mt-1.5 w-full rounded-xl border border-slate-300 bg-slate-50 px-3.5 py-2.5 text-sm leading-6 outline-none focus:border-pink-500 focus:bg-white focus:ring-2 focus:ring-pink-100"
          />
        </div>

        {/* Categories */}
        {categories.length > 0 && (
          <div>
            <p className="text-xs font-semibold text-slate-700">Categories (up to 5)</p>
            <div className="mt-2 flex flex-wrap gap-2">
              {categories.map((cat) => {
                const active = selectedCategories.includes(cat.id)
                return (
                  <button
                    key={cat.id}
                    type="button"
                    onClick={() => toggleCategory(cat.id)}
                    className={`rounded-full px-3.5 py-1.5 text-xs font-semibold transition ${
                      active
                        ? 'bg-pink-600 text-white shadow-sm'
                        : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                    }`}
                  >
                    {cat.name}
                  </button>
                )
              })}
            </div>
          </div>
        )}

        {/* Hashtags */}
        <div>
          <label htmlFor="hashtagInput" className="block text-xs font-semibold text-slate-700">
            Hashtags (up to 15)
          </label>
          <div className="mt-1.5 flex gap-2">
            <div className="relative flex-1">
              <Hash className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                id="hashtagInput"
                type="text"
                value={hashtagInput}
                onChange={(e) => setHashtagInput(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ',') {
                    e.preventDefault()
                    addHashtag()
                  }
                }}
                placeholder="Type a hashtag and press Enter"
                className="w-full rounded-xl border border-slate-300 bg-slate-50 py-2 pl-9 pr-3 text-sm outline-none focus:border-pink-500 focus:bg-white"
              />
            </div>
            <button
              type="button"
              onClick={addHashtag}
              className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-100"
            >
              Add
            </button>
          </div>
          {hashtags.length > 0 && (
            <div className="mt-2.5 flex flex-wrap gap-1.5">
              {hashtags.map((tag) => (
                <span
                  key={tag}
                  className="inline-flex items-center gap-1 rounded-full bg-pink-50 px-3 py-1 text-xs font-semibold text-pink-700"
                >
                  #{tag}
                  <button
                    type="button"
                    onClick={() => setHashtags((prev) => prev.filter((t) => t !== tag))}
                    aria-label={`Remove ${tag}`}
                  >
                    <X className="h-3 w-3" />
                  </button>
                </span>
              ))}
            </div>
          )}
        </div>

        {/* Media (Images & Videos) */}
        <div>
          <p className="text-xs font-semibold text-slate-700">
            Images &amp; Videos ({existingImages.length + selectedFiles.length}/10)
          </p>

          <label className="mt-2 flex cursor-pointer flex-col items-center justify-center rounded-2xl border-2 border-dashed border-slate-300 bg-slate-50 px-4 py-6 text-center transition hover:border-pink-400 hover:bg-pink-50/40">
            <ImagePlus className="h-7 w-7 text-slate-400" />
            <span className="mt-2 text-sm font-medium text-slate-700">Click to select images or videos</span>
            <span className="mt-0.5 text-xs text-slate-500">JPG, PNG, WebP (up to 5 MB) · MP4, WebM, MOV (up to 50 MB)</span>
            <input
              type="file"
              accept="image/jpeg,image/png,image/webp,video/mp4,video/webm,video/quicktime"
              multiple
              onChange={handleFileChange}
              className="hidden"
            />
          </label>

          {(existingImages.length > 0 || previews.length > 0) && (
            <div className="mt-3 grid grid-cols-3 gap-2.5 sm:grid-cols-4">
              {existingImages.map((img) => {
                const isVideo = isVideoUrl(img.imageUrl)
                return (
                  <div key={img.id} className="group relative aspect-square overflow-hidden rounded-xl bg-slate-100">
                    {isVideo ? (
                      <>
                        <video
                          src={resolveMediaUrl(img.imageUrl)}
                          className="h-full w-full object-cover"
                          muted
                          playsInline
                          preload="metadata"
                        />
                        <span className="pointer-events-none absolute bottom-1.5 left-1.5 inline-flex items-center gap-1 rounded-full bg-slate-900/75 px-2 py-0.5 text-[10px] font-medium text-white">
                          <Film className="h-3 w-3" /> Video
                        </span>
                      </>
                    ) : (
                      <img
                        src={resolveMediaUrl(img.imageUrl)}
                        alt={img.altText || 'Post image'}
                        className="h-full w-full object-cover"
                      />
                    )}
                    <button
                      type="button"
                      onClick={() => handleDeleteExistingImage(img.id)}
                      className="absolute right-1.5 top-1.5 flex h-7 w-7 items-center justify-center rounded-full bg-rose-600 text-white shadow hover:bg-rose-700"
                      aria-label={isVideo ? 'Delete video' : 'Delete image'}
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                )
              })}

              {previews.map((item, idx) => (
                <div key={item.url} className="relative aspect-square overflow-hidden rounded-xl bg-slate-100 ring-2 ring-pink-200">
                  {item.isVideo ? (
                    <>
                      <video
                        src={item.url}
                        className="h-full w-full object-cover"
                        muted
                        playsInline
                        preload="metadata"
                      />
                      <span className="pointer-events-none absolute bottom-1.5 left-1.5 inline-flex items-center gap-1 rounded-full bg-slate-900/75 px-2 py-0.5 text-[10px] font-medium text-white">
                        <Film className="h-3 w-3" /> Video
                      </span>
                    </>
                  ) : (
                    <img src={item.url} alt={`Preview ${idx + 1}`} className="h-full w-full object-cover" />
                  )}
                  <button
                    type="button"
                    onClick={() => setSelectedFiles((prev) => prev.filter((_, i) => i !== idx))}
                    className="absolute right-1.5 top-1.5 flex h-7 w-7 items-center justify-center rounded-full bg-slate-900/80 text-white hover:bg-slate-900"
                    aria-label={item.isVideo ? 'Remove selected video' : 'Remove selected image'}
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="flex items-center justify-end gap-3 border-t border-slate-100 pt-4">
          <button
            type="button"
            onClick={() => navigate(-1)}
            className="rounded-xl border border-slate-200 px-4 py-2.5 text-sm font-medium text-slate-700 hover:bg-slate-100"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={submitting}
            className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-pink-600 to-purple-600 px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:from-pink-700 hover:to-purple-700 disabled:opacity-60"
          >
            {submitting && <Spinner size="sm" className="border-white/30 border-t-white" />}
            {submitting ? 'Saving...' : isEditing ? 'Save Changes' : 'Publish Post'}
          </button>
        </div>
      </form>
    </div>
  )
}
