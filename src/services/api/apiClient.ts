import type {
  AlertItem,
  AnalyticsSummary,
  AppSettings,
  AuditEvent,
  AuthTokenResponse,
  AuthUser,
  DemoLabState,
  Evidence,
  Incident,
  IntegrationHealth,
  Investigation,
  InvestigationHypothesis,
  LoginInput,
  MemoryRecord,
  Playbook,
  PostmortemReport,
  Recommendation,
  ReflectionResponse,
  RegisterInput,
  ServiceEntity,
  UserRole,
} from '@/types/incident'
import type { IncidentIQState } from './storage'

export type {
  AnalyticsSummary,
  AuditEvent,
  Evidence,
  IntegrationHealth,
  Investigation,
  Recommendation,
  ReflectionResponse,
  ServiceEntity,
}

export interface CreateIncidentInput {
  title: string
  summary: string
  serviceName: string
  severity: Incident['severity']
  assignedResponder: string
  businessImpact: string
  initialLogMessage?: string
  uploadedLogFilename?: string
  scenarioId?: string
}

export interface ResolveIncidentInput {
  incidentId: string
  confirmedRootCause: string
  resolutionNotes: string
  successfulActions: string[]
  failedAttempts: string[]
  retainToMemory: boolean
  generatePostmortem?: boolean
}

export class ApiClientError extends Error {
  readonly status?: number
  readonly code: 'TIMEOUT' | 'NETWORK' | 'HTTP_ERROR' | 'VALIDATION'

  constructor(
    message: string,
    code: 'TIMEOUT' | 'NETWORK' | 'HTTP_ERROR' | 'VALIDATION',
    status?: number,
  ) {
    super(message)
    this.name = 'ApiClientError'
    this.code = code
    this.status = status
  }
}

/**
 * Centralized frontend API contract prepared for FastAPI, PostgreSQL, Groq,
 * Hindsight Cloud, Prometheus, WebSockets, and LangGraph orchestration.
 */
export interface IncidentIQApiClient {
  login(input: LoginInput): Promise<AuthTokenResponse>
  register(input: RegisterInput): Promise<AuthTokenResponse>
  getCurrentUser(): Promise<AuthUser>
  listUsers(): Promise<AuthUser[]>
  updateUserRole(userId: string, role: UserRole): Promise<AuthUser>
  getFullState(): Promise<IncidentIQState>
  resetDemo(): Promise<IncidentIQState>
  listIncidents(): Promise<Incident[]>
  getIncident(id: string): Promise<Incident | undefined>
  createIncident(input: CreateIncidentInput): Promise<Incident>
  triggerSimulatorScenario(scenarioId: string, useVariantSymptoms: boolean): Promise<Incident>
  updateIncident(
    id: string,
    patch: Partial<
      Pick<
        Incident,
        | 'title'
        | 'summary'
        | 'severity'
        | 'status'
        | 'assignedResponder'
        | 'businessImpact'
        | 'resolutionNotes'
      >
    >,
  ): Promise<Incident>
  runInvestigation(id: string, memoryEnabled: boolean): Promise<Incident>
  recordAttempt(id: string, attempt: string, actor?: string): Promise<Incident>
  addResponderNote(id: string, note: string, actor?: string): Promise<Incident>
  updateHypothesisStatus(
    incidentId: string,
    hypothesisId: string,
    status: InvestigationHypothesis['status'],
  ): Promise<Incident>
  toggleResolutionStep(incidentId: string, stepId: string): Promise<Incident>
  resolveIncident(input: ResolveIncidentInput): Promise<{
    incident: Incident
    createdMemory?: MemoryRecord
    createdReport?: PostmortemReport
  }>
  deleteIncident(id: string): Promise<void>
  listMemories(): Promise<MemoryRecord[]>
  generateReflection(query: string): Promise<ReflectionResponse>
  listServices(): Promise<ServiceEntity[]>
  getAnalyticsSummary(): Promise<AnalyticsSummary>
  listIntegrationHealth(): Promise<IntegrationHealth[]>
  listAuditEvents(): Promise<AuditEvent[]>
  createPlaybook(
    input: Omit<Playbook, 'id' | 'lastUpdated' | 'linkedMemoryCount'>,
  ): Promise<Playbook>
  recordPlaybookStepOutcome(playbookId: string, stepKey: string, outcome: string): Promise<void>
  updateAlertStatus(alertId: string, status: AlertItem['status']): Promise<AlertItem>
  toggleIntegrationStatus(integrationId: string): Promise<IntegrationHealth>
  updateSettings(patch: Partial<AppSettings>): Promise<AppSettings>
  updateReportActionItem(
    reportId: string,
    actionId: string,
    status: 'Open' | 'In Progress' | 'Done',
  ): Promise<PostmortemReport>
  updatePostmortem(
    reportId: string,
    patch: Partial<Pick<PostmortemReport, 'summary' | 'rootCause' | 'customerImpact'>>,
  ): Promise<PostmortemReport>
  updateDemoLab(patch: Partial<DemoLabState>): Promise<DemoLabState>
}
