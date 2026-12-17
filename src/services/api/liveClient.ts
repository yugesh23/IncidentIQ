import { API_CONFIG } from '@/config/env'

import {
  ApiClientError,
  type IncidentIQApiClient,
} from './apiClient'
import {
  getStoredAuthToken,
  notifyUnauthorized,
  setStoredAuthToken,
} from './authStorage'

import type {
  AlertItem,
  AnalyticsSummary,
  AppSettings,
  AuditEvent,
  AuthTokenResponse,
  AuthUser,
  DemoLabState,
  Incident,
  IntegrationHealth,
  MemoryRecord,
  Playbook,
  PostmortemReport,
  ReflectionResponse,
  ServiceEntity,
  UserRole,
} from '@/types/incident'

import type { IncidentIQState } from './storage'


// ==========================================
// REQUEST HANDLER
// ==========================================

async function fetchWithTimeoutAndRetry<T>(
  path: string,
  options: RequestInit = {},
  retries = API_CONFIG.maxRetries,
): Promise<T> {

  const url = `${API_CONFIG.baseUrl}${path}`

  const method = (
    options.method ?? 'GET'
  ).toUpperCase()

  // Prevent automatic retry of write operations.
  const maxRetries = method === 'GET' ? retries : 0

  // Allow additional time for external AI and memory operations.
  const timeoutMs =
    path.includes('/investigate') ||
    path.includes('/resolve') ||
    path.includes('/reflect') ||
    path.endsWith('/retain') ||
    path.endsWith('/check')
      ? 100_000
      : API_CONFIG.requestTimeoutMs

  let attempt = 0

  while (true) {

    const controller = new AbortController()

    const timer = window.setTimeout(
      () => controller.abort(),
      timeoutMs,
    )

    try {

      const headers = new Headers(options.headers)

      headers.set('Accept', 'application/json')

      const authToken = getStoredAuthToken()
      if (authToken && !headers.has('Authorization')) {
        headers.set('Authorization', `Bearer ${authToken}`)
      }

      if (options.body && !headers.has('Content-Type')) {
        headers.set('Content-Type', 'application/json')
      }

      const response = await fetch(url, {
        ...options,
        signal: controller.signal,
        headers,
      })

      // Handle backend errors.
      if (!response.ok) {

        const errorBody = await response
          .json()
          .catch(() => null)

        const detail =
          typeof errorBody?.detail === 'string'
            ? errorBody.detail
            : `Request failed with status ${response.status}`

        if (
          response.status === 401 &&
          !path.startsWith('/auth/login') &&
          !path.startsWith('/auth/register')
        ) {
          setStoredAuthToken(null)
          notifyUnauthorized(detail)
        }

        throw new ApiClientError(
          detail,
          'HTTP_ERROR',
          response.status,
        )
      }

      // Handle endpoints with no response content.
      if (response.status === 204) {
        return undefined as T
      }

      return (await response.json()) as T

    } catch (err) {

      window.clearTimeout(timer)

      const isAbort =
        err instanceof DOMException &&
        err.name === 'AbortError'

      const retryable =
        !(err instanceof ApiClientError) ||
        [408, 429, 502, 503, 504].includes(
          err.status ?? 0,
        )

      // Retry transient read-request failures only.
      if (attempt < maxRetries && retryable) {

        attempt += 1

        await new Promise((resolve) =>
          setTimeout(resolve, 300 * attempt),
        )

        continue
      }

      if (err instanceof ApiClientError) {
        throw err
      }

      if (isAbort) {
        throw new ApiClientError(
          'Backend request timed out',
          'TIMEOUT',
        )
      }

      throw new ApiClientError(
        'Unable to reach IncidentIQ FastAPI backend',
        'NETWORK',
      )

    } finally {
      window.clearTimeout(timer)
    }
  }
}


// ==========================================
// LIVE FASTAPI CLIENT
// ==========================================

export const liveApiClient: IncidentIQApiClient = {

  // ========================================
  // AUTHENTICATION & RBAC
  // ========================================

  login: (input) =>
    fetchWithTimeoutAndRetry<AuthTokenResponse>(
      '/auth/login',
      {
        method: 'POST',
        body: JSON.stringify(input),
      },
    ),

  register: (input) =>
    fetchWithTimeoutAndRetry<AuthTokenResponse>(
      '/auth/register',
      {
        method: 'POST',
        body: JSON.stringify(input),
      },
    ),

  getCurrentUser: () =>
    fetchWithTimeoutAndRetry<AuthUser>(
      '/auth/me',
    ),

  listUsers: () =>
    fetchWithTimeoutAndRetry<AuthUser[]>(
      '/auth/users',
    ),

  updateUserRole: (userId, role: UserRole) =>
    fetchWithTimeoutAndRetry<AuthUser>(
      `/auth/users/${userId}/role`,
      {
        method: 'PATCH',
        body: JSON.stringify({ role }),
      },
    ),


  // ========================================
  // WORKSPACE
  // ========================================

  getFullState: () =>
    fetchWithTimeoutAndRetry<IncidentIQState>(
      '/workspace/state',
    ),

  resetDemo: () =>
    fetchWithTimeoutAndRetry<IncidentIQState>(
      '/workspace/reset',
      {
        method: 'POST',
      },
    ),


  // ========================================
  // INCIDENT MANAGEMENT
  // ========================================

  listIncidents: () =>
    fetchWithTimeoutAndRetry<Incident[]>(
      '/incidents',
    ),

  getIncident: async (id) => {
    try {
      return await fetchWithTimeoutAndRetry<Incident>(
        `/incidents/${id}`,
      )
    } catch (error) {
      if (
        error instanceof ApiClientError &&
        error.status === 404
      ) {
        return undefined
      }

      throw error
    }
  },

  createIncident: (input) =>
    fetchWithTimeoutAndRetry<Incident>(
      '/incidents',
      {
        method: 'POST',
        body: JSON.stringify(input),
      },
    ),

  updateIncident: (id, patch) =>
    fetchWithTimeoutAndRetry<Incident>(
      `/incidents/${id}`,
      {
        method: 'PATCH',
        body: JSON.stringify(patch),
      },
    ),

  deleteIncident: (id) =>
    fetchWithTimeoutAndRetry<void>(
      `/incidents/${id}`,
      {
        method: 'DELETE',
      },
    ),


  // ========================================
  // INCIDENT SIMULATOR
  // ========================================

  triggerSimulatorScenario: (
    scenarioId,
    useVariantSymptoms,
  ) =>
    fetchWithTimeoutAndRetry<Incident>(
      '/simulator/trigger',
      {
        method: 'POST',
        body: JSON.stringify({
          scenarioId,
          useVariantSymptoms,
        }),
      },
    ),


  // ========================================
  // AI INVESTIGATION - GROQ + HINDSIGHT
  // ========================================

  runInvestigation: (id, memoryEnabled) =>
    fetchWithTimeoutAndRetry<Incident>(
      `/incidents/${id}/investigate`,
      {
        method: 'POST',
        body: JSON.stringify({
          memoryEnabled,
        }),
      },
    ),


  // ========================================
  // HUMAN VERIFICATION
  // ========================================

  recordAttempt: (id, attempt, actor) =>
    fetchWithTimeoutAndRetry<Incident>(
      `/incidents/${id}/attempts`,
      {
        method: 'POST',
        body: JSON.stringify({
          attempt,
          actor,
        }),
      },
    ),

  addResponderNote: (id, note, actor) =>
    fetchWithTimeoutAndRetry<Incident>(
      `/incidents/${id}/notes`,
      {
        method: 'POST',
        body: JSON.stringify({
          note,
          actor,
        }),
      },
    ),

  updateHypothesisStatus: (
    incidentId,
    hypothesisId,
    status,
  ) =>
    fetchWithTimeoutAndRetry<Incident>(
      `/incidents/${incidentId}/hypotheses/${hypothesisId}`,
      {
        method: 'PATCH',
        body: JSON.stringify({
          status,
        }),
      },
    ),

  toggleResolutionStep: (
    incidentId,
    stepId,
  ) =>
    fetchWithTimeoutAndRetry<Incident>(
      `/incidents/${incidentId}/steps/${stepId}/toggle`,
      {
        method: 'POST',
      },
    ),

  resolveIncident: (input) =>
    fetchWithTimeoutAndRetry(
      `/incidents/${input.incidentId}/resolve`,
      {
        method: 'POST',
        body: JSON.stringify(input),
      },
    ),


  // ========================================
  // OPERATIONAL MEMORY
  // ========================================

  listMemories: () =>
    fetchWithTimeoutAndRetry<MemoryRecord[]>(
      '/memories',
    ),

  generateReflection: (query) =>
    fetchWithTimeoutAndRetry<ReflectionResponse>(
      '/memories/reflect',
      {
        method: 'POST',
        body: JSON.stringify({ query }),
      },
    ),


  // ========================================
  // SERVICE MANAGEMENT
  // ========================================

  listServices: () =>
    fetchWithTimeoutAndRetry<ServiceEntity[]>(
      '/services',
    ),


  // ========================================
  // ANALYTICS
  // ========================================

  getAnalyticsSummary: () =>
    fetchWithTimeoutAndRetry<AnalyticsSummary>(
      '/analytics/summary',
    ),


  // ========================================
  // INTEGRATIONS
  // ========================================

  listIntegrationHealth: () =>
    fetchWithTimeoutAndRetry<IntegrationHealth[]>(
      '/integrations/health',
    ),

  toggleIntegrationStatus: (integrationId) =>
    fetchWithTimeoutAndRetry<IntegrationHealth>(
      `/integrations/${integrationId}/check`,
      {
        method: 'POST',
      },
    ),


  // ========================================
  // AUDIT LOG
  // ========================================

  listAuditEvents: () =>
    fetchWithTimeoutAndRetry<AuditEvent[]>(
      '/audit',
    ),


  // ========================================
  // PLAYBOOK MANAGEMENT
  // ========================================

  createPlaybook: (input) =>
    fetchWithTimeoutAndRetry<Playbook>(
      '/playbooks',
      {
        method: 'POST',
        body: JSON.stringify(input),
      },
    ),

  recordPlaybookStepOutcome: (
    playbookId,
    stepKey,
    outcome,
  ) =>
    fetchWithTimeoutAndRetry<void>(
      `/playbooks/${playbookId}/outcomes`,
      {
        method: 'POST',
        body: JSON.stringify({
          stepKey,
          outcome,
        }),
      },
    ),


  // ========================================
  // ALERT MANAGEMENT
  // ========================================

  updateAlertStatus: (alertId, status) =>
    fetchWithTimeoutAndRetry<AlertItem>(
      `/alerts/${alertId}`,
      {
        method: 'PATCH',
        body: JSON.stringify({
          status,
        }),
      },
    ),


  // ========================================
  // SETTINGS
  // ========================================

  updateSettings: (patch) =>
    fetchWithTimeoutAndRetry<AppSettings>(
      '/settings',
      {
        method: 'PATCH',
        body: JSON.stringify(patch),
      },
    ),


  // ========================================
  // POSTMORTEM MANAGEMENT
  // ========================================

  updateReportActionItem: (
    reportId,
    actionId,
    status,
  ) =>
    fetchWithTimeoutAndRetry<PostmortemReport>(
      `/reports/${reportId}/actions/${actionId}`,
      {
        method: 'PATCH',
        body: JSON.stringify({
          status,
        }),
      },
    ),

  updatePostmortem: (reportId, patch) =>
    fetchWithTimeoutAndRetry<PostmortemReport>(
      `/reports/${reportId}`,
      {
        method: 'PATCH',
        body: JSON.stringify(patch),
      },
    ),


  // ========================================
  // DEMO LAB
  // ========================================

  updateDemoLab: (patch) =>
    fetchWithTimeoutAndRetry<DemoLabState>(
      '/demo-lab',
      {
        method: 'PATCH',
        body: JSON.stringify(patch),
      },
    ),
}