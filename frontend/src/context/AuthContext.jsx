import { createContext, useCallback, useContext, useState } from 'react'
import {
  authApi,
  clearAccessToken,
  mapFactory,
  setAccessToken,
} from '../services/apiClient.js'

const AuthContext = createContext(null)

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null)
  const [token, setToken] = useState(null)

  const applySession = useCallback((session) => {
    setAccessToken(session.access_token)
    setToken(session.access_token)
    setUser({
      id: session.user.id,
      email: session.user.email,
      fullName: session.user.full_name,
      role: session.user.role,
      factoryId: session.user.factory_id,
      factory: mapFactory(session.user.factory),
    })
  }, [])

  const login = useCallback(
    async (email, password) => {
      const session = await authApi.login({ email, password })
      applySession(session)
      return session
    },
    [applySession],
  )

  const register = useCallback(
    async (payload) => {
      const session = await authApi.register(payload)
      applySession(session)
      return session
    },
    [applySession],
  )

  const logout = useCallback(() => {
    clearAccessToken()
    setToken(null)
    setUser(null)
  }, [])

  return (
    <AuthContext.Provider
      value={{
        user,
        isAuthenticated: Boolean(token && user),
        login,
        register,
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  )
}

export function useAuth() {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider')
  return ctx
}