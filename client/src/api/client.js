import axios from 'axios'
import { API_V1_URL } from './config'
import { tokenStorage } from './storage'

export const apiClient = axios.create({
  baseURL: API_V1_URL,
  headers: {
    'Content-Type': 'application/json',
  },
  timeout: 15000,
})

let isRefreshing = false
let pendingQueue = []
let onAuthExpired = null

export function setAuthExpiredHandler(handler) {
  onAuthExpired = handler
}

function processQueue(error, newAccessToken = null) {
  pendingQueue.forEach(({ resolve, reject }) => {
    if (error) {
      reject(error)
    } else {
      resolve(newAccessToken)
    }
  })
  pendingQueue = []
}

apiClient.interceptors.request.use((config) => {
  const token = tokenStorage.getAccessToken()
  if (token) {
    config.headers.Authorization = `Bearer ${token}`
  }
  return config
})

apiClient.interceptors.response.use(
  (response) => response,
  async (error) => {
    const originalRequest = error?.config
    const status = error?.response?.status
    const url = originalRequest?.url || ''

    const isAuthEndpoint =
      url.includes('/auth/login') ||
      url.includes('/auth/register') ||
      url.includes('/auth/refresh')

    if (status !== 401 || originalRequest?._retry || isAuthEndpoint) {
      return Promise.reject(error)
    }

    const refreshToken = tokenStorage.getRefreshToken()
    if (!refreshToken) {
      tokenStorage.clear()
      onAuthExpired?.()
      return Promise.reject(error)
    }

    // Queue concurrent 401 requests so only ONE refresh call hits the API
    // (critical because the backend enforces single-use refresh token rotation).
    if (isRefreshing) {
      return new Promise((resolve, reject) => {
        pendingQueue.push({ resolve, reject })
      })
        .then((newToken) => {
          originalRequest.headers.Authorization = `Bearer ${newToken}`
          return apiClient(originalRequest)
        })
        .catch((err) => Promise.reject(err))
    }

    originalRequest._retry = true
    isRefreshing = true

    try {
      const response = await axios.post(`${API_V1_URL}/auth/refresh`, {
        refreshToken,
      })
      const authData = response?.data?.data
      if (!authData?.accessToken) {
        throw new Error('Invalid refresh response')
      }

      tokenStorage.setSession(authData)
      processQueue(null, authData.accessToken)

      originalRequest.headers.Authorization = `Bearer ${authData.accessToken}`
      return apiClient(originalRequest)
    } catch (refreshError) {
      processQueue(refreshError, null)
      tokenStorage.clear()
      onAuthExpired?.()
      return Promise.reject(refreshError)
    } finally {
      isRefreshing = false
    }
  },
)

export function extractErrorMessage(error, fallback = 'Something went wrong. Please try again.') {
  const data = error?.response?.data
  if (data) {
    if (Array.isArray(data.errors) && data.errors.length > 0) {
      return data.errors[0]
    }
    if (typeof data.message === 'string' && data.message.trim().length > 0) {
      return data.message
    }
  }
  if (error?.message === 'Network Error') {
    return 'Unable to reach the API server. Please ensure BlogApplication.API is running.'
  }
  return fallback
}

export function unwrapData(response) {
  return response?.data?.data ?? null
}
