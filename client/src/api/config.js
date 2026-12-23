const defaultBaseUrl =
  typeof window !== 'undefined'
    ? `${window.location.protocol}//${window.location.hostname}:5028`
    : 'http://localhost:5028'

const rawBaseUrl = import.meta.env.VITE_API_BASE_URL || defaultBaseUrl

export const API_BASE_URL = rawBaseUrl.replace(/\/+$/, '')
export const API_V1_URL = `${API_BASE_URL}/api/v1`

/**
 * Resolves relative media URLs returned by the API (e.g. "/uploads/posts/...")
 * against the active HTTP or HTTPS API origin.
 */
export function resolveMediaUrl(path) {
  if (!path) return ''
  if (/^https?:\/\//i.test(path) || path.startsWith('data:') || path.startsWith('blob:')) {
    return path
  }
  const normalized = path.startsWith('/') ? path : `/${path}`
  return `${API_BASE_URL}${normalized}`
}

const VIDEO_EXTENSION_REGEX = /\.(mp4|webm|mov)(?:[?#].*)?$/i

export function isVideoUrl(path) {
  if (!path) return false
  return VIDEO_EXTENSION_REGEX.test(path)
}
