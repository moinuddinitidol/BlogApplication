import { apiClient, unwrapData } from './client'

export const postsApi = {
  async list(params = {}) {
    const res = await apiClient.get('/posts', { params })
    return unwrapData(res)
  },

  async getById(id) {
    const res = await apiClient.get(`/posts/${id}`)
    return unwrapData(res)
  },

  async getFeed(params = {}) {
    const res = await apiClient.get('/posts/feed', { params })
    return unwrapData(res)
  },

  async getLatest(params = {}) {
    const res = await apiClient.get('/posts/latest', { params })
    return unwrapData(res)
  },

  async getPopular(params = {}) {
    const res = await apiClient.get('/posts/popular', { params })
    return unwrapData(res)
  },

  async getTrending(params = {}) {
    const res = await apiClient.get('/posts/trending', { params })
    return unwrapData(res)
  },

  async getMostViewed(params = {}) {
    const res = await apiClient.get('/posts/most-viewed', { params })
    return unwrapData(res)
  },

  async getByUser(userId, params = {}) {
    const res = await apiClient.get(`/posts/user/${userId}`, { params })
    return unwrapData(res)
  },

  async create(payload) {
    const res = await apiClient.post('/posts', payload)
    return unwrapData(res)
  },

  async createWithImages({ title, content, categoryIds = [], hashtags = [], files = [] }) {
    const formData = new FormData()
    formData.append('Title', title)
    formData.append('Content', content)
    categoryIds.forEach((id) => formData.append('CategoryIds', id))
    hashtags.forEach((tag) => formData.append('Hashtags', tag))
    files.forEach((file) => formData.append('Files', file))

    const res = await apiClient.post('/posts/with-images', formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    })
    return unwrapData(res)
  },

  async update(id, payload) {
    const res = await apiClient.put(`/posts/${id}`, payload)
    return unwrapData(res)
  },

  async remove(id) {
    const res = await apiClient.delete(`/posts/${id}`)
    return res?.data
  },

  async uploadImages(postId, files) {
    const formData = new FormData()
    files.forEach((file) => formData.append('files', file))
    const res = await apiClient.post(`/posts/${postId}/images`, formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    })
    return unwrapData(res)
  },

  async deleteImage(postId, imageId) {
    const res = await apiClient.delete(`/posts/${postId}/images/${imageId}`)
    return res?.data
  },

  async recordView(postId) {
    const res = await apiClient.post(`/posts/${postId}/views`)
    return unwrapData(res)
  },

  async getAnalytics(postId, { fromUtc, toUtc } = {}) {
    const params = {}
    if (fromUtc) params.fromUtc = fromUtc
    if (toUtc) params.toUtc = toUtc
    const res = await apiClient.get(`/analytics/entities/${postId}`, { params })
    return unwrapData(res)
  },

  async likePost(postId) {
    const res = await apiClient.post(`/likes/posts/${postId}`)
    return unwrapData(res)
  },

  async unlikePost(postId) {
    const res = await apiClient.delete(`/likes/posts/${postId}`)
    return unwrapData(res)
  },

  async getCategories() {
    const res = await apiClient.get('/categories')
    return unwrapData(res) ?? []
  },

  async searchHashtags(query = '', limit = 20) {
    const res = await apiClient.get('/hashtags', { params: { query, limit } })
    return unwrapData(res) ?? []
  },
}
