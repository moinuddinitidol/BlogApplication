import { apiClient, unwrapData } from './client'

export const authApi = {
  async register(payload) {
    const res = await apiClient.post('/auth/register', payload)
    return unwrapData(res)
  },

  async login(payload) {
    const res = await apiClient.post('/auth/login', payload)
    return unwrapData(res)
  },

  async refresh(refreshToken) {
    const res = await apiClient.post('/auth/refresh', { refreshToken })
    return unwrapData(res)
  },

  async logout(refreshToken) {
    const res = await apiClient.post('/auth/logout', { refreshToken })
    return res?.data
  },

  async changePassword(payload) {
    const res = await apiClient.post('/auth/change-password', payload)
    return res?.data
  },

  async forgotPassword(email) {
    const res = await apiClient.post('/auth/forgot-password', { email })
    return unwrapData(res)
  },

  async resetPassword(payload) {
    const res = await apiClient.post('/auth/reset-password', payload)
    return res?.data
  },
}
