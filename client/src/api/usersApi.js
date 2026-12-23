import { apiClient, unwrapData } from './client'

export const usersApi = {
  async getMe() {
    const res = await apiClient.get('/users/me')
    return unwrapData(res)
  },

  async getById(id) {
    const res = await apiClient.get(`/users/${id}`)
    return unwrapData(res)
  },

  async getByUserName(userName) {
    const res = await apiClient.get(`/users/by-username/${encodeURIComponent(userName)}`)
    return unwrapData(res)
  },

  async updateMe(payload) {
    const res = await apiClient.put('/users/me', payload)
    return unwrapData(res)
  },

  async uploadProfileImage(file) {
    const formData = new FormData()
    formData.append('file', file)
    const res = await apiClient.post('/users/me/profile-image', formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    })
    return unwrapData(res)
  },

  async follow(targetUserId) {
    const res = await apiClient.post(`/users/${targetUserId}/follow`)
    return res?.data
  },

  async unfollow(targetUserId) {
    const res = await apiClient.delete(`/users/${targetUserId}/follow`)
    return res?.data
  },

  async getFollowers(userId, params = {}) {
    const res = await apiClient.get(`/users/${userId}/followers`, { params })
    return unwrapData(res)
  },

  async getFollowing(userId, params = {}) {
    const res = await apiClient.get(`/users/${userId}/following`, { params })
    return unwrapData(res)
  },
}

export const notificationsApi = {
  async list(params = {}) {
    const res = await apiClient.get('/notifications', { params })
    return unwrapData(res)
  },

  async getUnreadCount() {
    const res = await apiClient.get('/notifications/unread-count')
    return unwrapData(res)?.count ?? 0
  },

  async markAsRead(id) {
    const res = await apiClient.put(`/notifications/${id}/read`)
    return res?.data
  },

  async markAllAsRead() {
    const res = await apiClient.put('/notifications/read-all')
    return res?.data
  },
}
