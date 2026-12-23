import { apiClient, unwrapData } from './client'

export const adminApi = {
  async getDashboard() {
    const res = await apiClient.get('/admin/dashboard')
    return unwrapData(res)
  },

  async getUsers(params = {}) {
    const res = await apiClient.get('/admin/users', { params })
    return unwrapData(res)
  },

  async lockUser(userId) {
    const res = await apiClient.put(`/admin/users/${userId}/lock`)
    return res?.data
  },

  async unlockUser(userId) {
    const res = await apiClient.put(`/admin/users/${userId}/unlock`)
    return res?.data
  },

  async deleteUser(userId) {
    const res = await apiClient.delete(`/admin/users/${userId}`)
    return res?.data
  },

  async getPosts(params = {}) {
    const res = await apiClient.get('/admin/posts', { params })
    return unwrapData(res)
  },

  async deletePost(postId) {
    const res = await apiClient.delete(`/admin/posts/${postId}`)
    return res?.data
  },

  async getComments(params = {}) {
    const res = await apiClient.get('/admin/comments', { params })
    return unwrapData(res)
  },

  async deleteComment(commentId) {
    const res = await apiClient.delete(`/admin/comments/${commentId}`)
    return res?.data
  },

  async getReports(params = {}) {
    const res = await apiClient.get('/admin/reports', { params })
    return unwrapData(res)
  },

  async reviewReport(reportId, payload) {
    const res = await apiClient.put(`/admin/reports/${reportId}/review`, payload)
    return unwrapData(res)
  },

  async createReport(payload) {
    const res = await apiClient.post('/reports', payload)
    return unwrapData(res)
  },

  async createCategory(payload) {
    const res = await apiClient.post('/categories', payload)
    return unwrapData(res)
  },

  async updateCategory(id, payload) {
    const res = await apiClient.put(`/categories/${id}`, payload)
    return unwrapData(res)
  },

  async deleteCategory(id) {
    const res = await apiClient.delete(`/categories/${id}`)
    return res?.data
  },
}
