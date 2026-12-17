/**
 * Centralized frontend environment configuration for IncidentIQ.
 * Never store API secrets or third-party provider keys in VITE_* variables.
 */
export const API_CONFIG = {
  baseUrl:
    (import.meta.env.VITE_API_BASE_URL as string | undefined) || 'http://localhost:8000/api/v1',
  wsUrl: (import.meta.env.VITE_WS_BASE_URL as string | undefined) || 'ws://localhost:8000/ws',
  useLiveBackend: import.meta.env.VITE_USE_LIVE_API === 'true',
  requestTimeoutMs: 8000,
  maxRetries: 2,
} as const
