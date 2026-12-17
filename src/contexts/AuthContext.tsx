import { useCallback, useEffect, useMemo, useState } from 'react'
import { useQueryClient } from '@tanstack/react-query'
import { toast } from 'sonner'
import { API_CONFIG } from '@/config/env'
import { AuthContext, type AuthContextValue } from '@/contexts/useAuth'
import { apiClient, ApiClientError } from '@/services/api'
import {
  getStoredAuthToken,
  MOCK_AUTH_USER_KEY,
  MOCK_SIGNED_OUT_KEY,
  setStoredAuthToken,
  subscribeUnauthorized,
} from '@/services/api/authStorage'
import { DEFAULT_MOCK_ADMIN } from '@/services/api/mockClient'
import type { AuthUser, LoginInput, RegisterInput } from '@/types/incident'

function getInitialOfflineUser(): AuthUser | null {
  if (API_CONFIG.useLiveBackend) return null
  try {
    if (window.localStorage.getItem(MOCK_SIGNED_OUT_KEY) === 'true') {
      return null
    }
    const raw = window.localStorage.getItem(MOCK_AUTH_USER_KEY)
    if (raw) {
      return JSON.parse(raw) as AuthUser
    }
    return DEFAULT_MOCK_ADMIN
  } catch {
    return DEFAULT_MOCK_ADMIN
  }
}

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const queryClient = useQueryClient()
  const initialToken = useMemo(
    () => (API_CONFIG.useLiveBackend ? getStoredAuthToken() : 'mock-session'),
    [],
  )

  const [user, setUser] = useState<AuthUser | null>(() => getInitialOfflineUser())
  const [token, setToken] = useState<string | null>(() =>
    API_CONFIG.useLiveBackend ? initialToken : user ? 'mock-session' : null,
  )
  const [isLoading, setIsLoading] = useState<boolean>(
    () => API_CONFIG.useLiveBackend && Boolean(initialToken),
  )
  const [sessionNotice, setSessionNotice] = useState<string | null>(null)

  const clearSessionState = useCallback(
    (notice?: string) => {
      setStoredAuthToken(null)
      if (!API_CONFIG.useLiveBackend) {
        try {
          window.localStorage.removeItem(MOCK_AUTH_USER_KEY)
          window.localStorage.setItem(MOCK_SIGNED_OUT_KEY, 'true')
        } catch {
          // Ignore storage errors
        }
      }
      setToken(null)
      setUser(null)
      queryClient.clear()
      if (notice) {
        setSessionNotice(notice)
      }
    },
    [queryClient],
  )

  useEffect(() => {
    if (!API_CONFIG.useLiveBackend) return
    return subscribeUnauthorized((message) => {
      const reason = message || 'Your session expired or is no longer valid. Please sign in again.'
      clearSessionState(reason)
      toast.error(reason)
    })
  }, [clearSessionState])

  useEffect(() => {
    if (!API_CONFIG.useLiveBackend) return
    const stored = getStoredAuthToken()
    if (!stored) return

    let cancelled = false

    apiClient
      .getCurrentUser()
      .then((currentUser) => {
        if (cancelled) return
        setUser(currentUser)
        setToken(stored)
        setSessionNotice(null)
      })
      .catch((err) => {
        if (cancelled) return
        const notice =
          err instanceof ApiClientError && err.status === 401
            ? 'Your session has expired. Please sign in again.'
            : err instanceof Error
              ? err.message
              : 'Unable to verify authentication session.'
        clearSessionState(notice)
      })
      .finally(() => {
        if (!cancelled) {
          setIsLoading(false)
        }
      })

    return () => {
      cancelled = true
    }
  }, [clearSessionState])

  const login = useCallback(
    async (input: LoginInput): Promise<AuthUser> => {
      const response = await apiClient.login(input)
      if (API_CONFIG.useLiveBackend) {
        setStoredAuthToken(response.accessToken)
      }
      setToken(response.accessToken)
      setUser(response.user)
      setSessionNotice(null)
      queryClient.clear()
      return response.user
    },
    [queryClient],
  )

  const register = useCallback(
    async (input: RegisterInput): Promise<AuthUser> => {
      const response = await apiClient.register(input)
      if (API_CONFIG.useLiveBackend) {
        setStoredAuthToken(response.accessToken)
      }
      setToken(response.accessToken)
      setUser(response.user)
      setSessionNotice(null)
      queryClient.clear()
      return response.user
    },
    [queryClient],
  )

  const logout = useCallback(() => {
    clearSessionState()
    toast.success('Signed out of IncidentIQ')
  }, [clearSessionState])

  const refreshUser = useCallback(async (): Promise<AuthUser | null> => {
    if (!getStoredAuthToken() && API_CONFIG.useLiveBackend) {
      return null
    }
    try {
      const currentUser = await apiClient.getCurrentUser()
      setUser(currentUser)
      return currentUser
    } catch {
      return null
    }
  }, [])

  const clearSessionNotice = useCallback(() => {
    setSessionNotice(null)
  }, [])

  const value = useMemo<AuthContextValue>(() => {
    const role = user?.role
    return {
      user,
      token,
      isAuthenticated: Boolean(user),
      isLoading,
      sessionNotice,
      isAdmin: role === 'Admin',
      canOperate: role === 'Admin' || role === 'Responder',
      isViewer: role === 'Viewer',
      clearSessionNotice,
      login,
      register,
      logout,
      refreshUser,
    }
  }, [user, token, isLoading, sessionNotice, clearSessionNotice, login, register, logout, refreshUser])

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}
