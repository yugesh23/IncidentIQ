import { API_CONFIG } from '@/config/env'
import { liveApiClient } from './liveClient'
import { computeDashboardMetrics, mockApiClient } from './mockClient'

/**
 * Active API adapter selected by environment configuration.
 * Defaults to mockApiClient so the application remains fully demonstrable offline.
 */
export const apiClient = API_CONFIG.useLiveBackend ? liveApiClient : mockApiClient

export { computeDashboardMetrics, liveApiClient, mockApiClient }
export type { CreateIncidentInput, IncidentIQApiClient, ResolveIncidentInput } from './apiClient'
