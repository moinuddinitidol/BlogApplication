import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react'
import { authApi } from '../api/authApi'
import { setAuthExpiredHandler } from '../api/client'
import { tokenStorage } from '../api/storage'

const AuthContext = createContext(null)

export function AuthProvider({ children }) {
  const [user, setUser] = useState(() => tokenStorage.getUser())

  const clearSession = useCallback(() => {
    tokenStorage.clear()
    setUser(null)
  }, [])

  useEffect(() => {
    setAuthExpiredHandler(() => {
      setUser(null)
    })
    return () => setAuthExpiredHandler(null)
  }, [])

  const login = useCallback(async (credentials) => {
    const data = await authApi.login(credentials)
    tokenStorage.setSession(data)
    setUser(tokenStorage.getUser())
    return data
  }, [])

  const register = useCallback(async (payload) => {
    const data = await authApi.register(payload)
    tokenStorage.setSession(data)
    setUser(tokenStorage.getUser())
    return data
  }, [])

  const logout = useCallback(async () => {
    const refreshToken = tokenStorage.getRefreshToken()
    try {
      if (refreshToken) {
        await authApi.logout(refreshToken)
      }
    } catch {
      // Clear local session even if the server token is already revoked/expired.
    } finally {
      clearSession()
    }
  }, [clearSession])

  const updateUser = useCallback((partial) => {
    setUser((prev) => {
      if (!prev) return prev
      const next = { ...prev, ...partial }
      tokenStorage.setUser(next)
      return next
    })
  }, [])

  const roles = user?.roles ?? []
  const isAdmin = roles.includes('Admin')
  const isModerator = roles.includes('Moderator')
  const isStaff = isAdmin || isModerator

  const value = useMemo(
    () => ({
      user,
      roles,
      isAuthenticated: Boolean(user && tokenStorage.getAccessToken()),
      isAdmin,
      isModerator,
      isStaff,
      login,
      register,
      logout,
      clearSession,
      updateUser,
    }),
    [user, roles, isAdmin, isModerator, isStaff, login, register, logout, clearSession, updateUser],
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export function useAuth() {
  const ctx = useContext(AuthContext)
  if (!ctx) {
    throw new Error('useAuth must be used inside <AuthProvider>.')
  }
  return ctx
}
