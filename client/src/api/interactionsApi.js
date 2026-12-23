import { apiClient, unwrapData } from './client'

export const commentsApi = {
  async getByPost(postId, params = {}) {
    const res = await apiClient.get(`/comments/post/${postId}`, { params })
    return unwrapData(res)
  },

  async getReplies(commentId) {
    const res = await apiClient.get(`/comments/${commentId}/replies`)
    return unwrapData(res) ?? []
  },

  async create(payload) {
    const res = await apiClient.post('/comments', payload)
    return unwrapData(res)
  },

  async update(commentId, content) {
    const res = await apiClient.put(`/comments/${commentId}`, { content })
    return unwrapData(res)
  },

  async remove(commentId) {
    const res = await apiClient.delete(`/comments/${commentId}`)
    return res?.data
  },
}

export const likesApi = {
  async getUsersWhoLikedPost(postId, params = {}) {
    const res = await apiClient.get(`/likes/posts/${postId}/users`, { params })
    return unwrapData(res)
  },

  async likeComment(commentId) {
    const res = await apiClient.post(`/likes/comments/${commentId}`)
    return unwrapData(res)
  },

  async unlikeComment(commentId) {
    const res = await apiClient.delete(`/likes/comments/${commentId}`)
    return unwrapData(res)
  },
}
