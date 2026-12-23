const ACCESS_TOKEN_KEY = 'gramblog_access_token'
const REFRESH_TOKEN_KEY = 'gramblog_refresh_token'
const USER_KEY = 'gramblog_user'

export const tokenStorage = {
  getAccessToken: () => localStorage.getItem(ACCESS_TOKEN_KEY),
  getRefreshToken: () => localStorage.getItem(REFRESH_TOKEN_KEY),
  getUser: () => {
    try {
      const raw = localStorage.getItem(USER_KEY)
      return raw ? JSON.parse(raw) : null
    } catch {
      return null
    }
  },
  setSession: (authData) => {
    if (authData?.accessToken) {
      localStorage.setItem(ACCESS_TOKEN_KEY, authData.accessToken)
    }
    if (authData?.refreshToken) {
      localStorage.setItem(REFRESH_TOKEN_KEY, authData.refreshToken)
    }
    if (authData?.userId) {
      const user = {
        id: authData.userId,
        userName: authData.userName,
        email: authData.email,
        displayName: authData.displayName,
        roles: Array.isArray(authData.roles) ? authData.roles : [],
      }
      localStorage.setItem(USER_KEY, JSON.stringify(user))
    }
  },
  setUser: (user) => {
    if (user) {
      localStorage.setItem(USER_KEY, JSON.stringify(user))
    } else {
      localStorage.removeItem(USER_KEY)
    }
  },
  clear: () => {
    localStorage.removeItem(ACCESS_TOKEN_KEY)
    localStorage.removeItem(REFRESH_TOKEN_KEY)
    localStorage.removeItem(USER_KEY)
  },
}
