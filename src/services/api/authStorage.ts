const AUTH_TOKEN_KEY = 'incidentiq_auth_token'
const MOCK_AUTH_USER_KEY = 'incidentiq_mock_auth_user'
const MOCK_SIGNED_OUT_KEY = 'incidentiq_mock_signed_out'

type UnauthorizedListener = (message?: string) => void

const unauthorizedListeners = new Set<UnauthorizedListener>()

export function getStoredAuthToken(): string | null {
  try {
    return window.localStorage.getItem(AUTH_TOKEN_KEY)
  } catch {
    return null
  }
}

export function setStoredAuthToken(token: string | null): void {
  try {
    if (token) {
      window.localStorage.setItem(AUTH_TOKEN_KEY, token)
    } else {
      window.localStorage.removeItem(AUTH_TOKEN_KEY)
    }
  } catch {
    // Ignore storage errors
  }
}

export function subscribeUnauthorized(listener: UnauthorizedListener): () => void {
  unauthorizedListeners.add(listener)
  return () => {
    unauthorizedListeners.delete(listener)
  }
}

export function notifyUnauthorized(message?: string): void {
  for (const listener of unauthorizedListeners) {
    listener(message)
  }
}

export { MOCK_AUTH_USER_KEY, MOCK_SIGNED_OUT_KEY }
