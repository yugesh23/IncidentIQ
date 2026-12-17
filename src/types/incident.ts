export type IncidentSeverity = 'P1' | 'P2' | 'P3' | 'P4'

export type IncidentStatus =
  | 'Detected'
  | 'Investigating'
  | 'Identified'
  | 'Mitigating'
  | 'Monitoring'
  | 'Resolved'

export type ServiceHealth = 'Healthy' | 'Degraded' | 'Outage'

export type IntegrationConnectionState =
  | 'Connected'
  | 'Disconnected'
  | 'Degraded'
  | 'Simulated Local'

export interface LogEntry {
  id: string
  timestamp: string
  level: 'ERROR' | 'WARN' | 'INFO'
  source: string
  message: string
  traceId?: string
}

export interface Evidence {
  id: string
  incidentId: string
  kind: 'log' | 'metric' | 'deployment' | 'trace'
  summary: string
  rawPayload: string
  observedAt: string
  source: string
}

export interface MetricPoint {
  time: string
  latencyMs: number
  errorRatePct: number
  cpuPct: number
  saturationPct: number
}

export interface TimelineEvent {
  id: string
  timestamp: string
  actor: string
  type: 'detection' | 'investigation' | 'memory' | 'action' | 'resolution' | 'note'
  summary: string
}

export interface InvestigationHypothesis {
  id: string
  rank?: number
  title: string
  confidenceLabel: 'High plausibility' | 'Moderate plausibility' | 'Low plausibility'
  reasoning: string
  supportingLogs: string[]
  missingInformation: string[]
  contradictoryEvidence: string[]
  status: 'unverified' | 'approved' | 'rejected'
}

export interface Recommendation {
  id: string
  order: number
  title: string
  commandOrProcedure: string
  safetyNote: string
  risks?: string[]
  completed: boolean
}

export type ResolutionStep = Recommendation

export interface RecalledMemoryItem {
  memoryId: string
  sourceIncidentId?: string
  text: string
}

export interface Investigation {
  incidentId: string
  stage: 1 | 2 | 3 | 4
  memoryEnabled: boolean
  runCount: number
  plainLanguageSummary: string
  evidence: Evidence[]
  hypotheses: InvestigationHypothesis[]
  recommendations: Recommendation[]
  recalledMemoryIds: string[]
  verified: boolean
}

export interface Incident {
  id: string
  title: string
  summary: string
  serviceId: string
  serviceName: string
  severity: IncidentSeverity
  status: IncidentStatus
  assignedResponder: string
  createdAt: string
  updatedAt?: string
  resolvedAt: string | null
  durationMinutes: number | null
  businessImpact: string
  logs: LogEntry[]
  metrics: MetricPoint[]
  timeline: TimelineEvent[]
  hypotheses: InvestigationHypothesis[]
  diagnosticChecks: string[]
  recommendedSteps: Recommendation[]
  relatedMemoryIds: string[]
  usedMemoryIds?: string[]
  recalledMemories?: RecalledMemoryItem[]
  memoryInfluence?: string
  plainLanguageSummary?: string
  responderNotes: string[]
  resolutionNotes: string
  confirmedRootCause: string
  failedAttempts: string[]
  successfulActions?: string[]
  memoryRetained: boolean
  memoryAssisted: boolean
  investigationRunCount?: number
  investigationMemoryEnabled?: boolean
  investigationDurationMs?: number | null
  memoryRecallDurationMs?: number
  aiReasoningDurationMs?: number
  scenarioId?: string
  isSimulated?: boolean
}

export interface MemoryRecord {
  id: string
  incidentId: string
  title: string
  serviceName: string
  category: string
  createdAt: string
  verifiedOutcome: string
  confirmedRootCause: string
  successfulActions: string[]
  failedAttempts: string[]
  lessonsLearned: string
  supportingEvidence: string[]
  relatedIncidentIds: string[]
  tags: string[]
  relevanceExampleLabel: string
  isSimulated: true
}

export interface ReflectPattern {
  id: string
  patternTitle: string
  serviceName: string
  occurrences: number
  summary: string
  recurringSignals: string[]
  recommendedPrevention: string
  linkedMemoryIds: string[]
}

export interface ServiceEntity {
  id: string
  name: string
  tier: 'Tier-0' | 'Tier-1' | 'Tier-2'
  ownerTeam: string
  health: ServiceHealth
  uptimePct: number
  avgLatencyMs: number
  errorRatePct: number
  activeIncidents: number
  dependencies: string[]
  repository: string
}

export interface AlertItem {
  id: string
  title: string
  serviceId: string
  serviceName: string
  severity: IncidentSeverity
  status: 'Firing' | 'Acknowledged' | 'Suppressed' | 'Resolved'
  metricCondition: string
  triggeredAt: string
  linkedIncidentId?: string
}

export interface Playbook {
  id: string
  name: string
  serviceCategory: string
  severityScope: IncidentSeverity[]
  triggerConditions: string[]
  diagnosticChecklist: string[]
  mitigationSteps: string[]
  recoveryVerification: string[]
  safetyConsiderations: string[]
  lastUpdated: string
  linkedMemoryCount: number
}

export interface PostmortemReport {
  id: string
  incidentId: string
  title: string
  serviceName: string
  severity: IncidentSeverity
  createdAt: string
  durationMinutes: number
  summary: string
  rootCause: string
  customerImpact: string
  whatWorked: string[]
  whatFailed: string[]
  actionItems: { id: string; owner: string; task: string; status: 'Open' | 'In Progress' | 'Done' }[]
  memoryRecordId?: string
}

export interface AuditEvent {
  id: string
  timestamp: string
  actor: string
  category: 'incident' | 'investigation' | 'memory' | 'simulator' | 'playbook' | 'settings'
  action: string
  targetId?: string
  targetLabel?: string
}

export type ActivityEvent = AuditEvent

export interface IntegrationHealth {
  id: string
  name: string
  category: 'AI Inference' | 'Persistent Memory' | 'Backend API' | 'Database' | 'Observability'
  status: IntegrationConnectionState
  endpointPreview: string
  description: string
  lastSync: string
  readinessNote: string
  isSimulated: true
}

export type IntegrationItem = IntegrationHealth

export interface AnalyticsSummary {
  totalIncidents: number
  activeIncidents: number
  criticalIncidents: number
  resolvedIncidents: number
  averageResolutionMinutes: number
  memoryAssistedIncidents: number
  verifiedMemoriesCount: number
}

export interface SimulatorAction {
  id: string
  label: string
  description: string
  outcomeEffect: string
  isEffective: boolean
}

export interface SimulatorScenario {
  id: string
  title: string
  serviceId: string
  serviceName: string
  severity: IncidentSeverity
  businessImpact: string
  description: string
  baseLogs: LogEntry[]
  variantLogs: LogEntry[]
  metrics: MetricPoint[]
  potentialRootCause: string
  diagnosticFindings: string[]
  resolutionActions: SimulatorAction[]
  relatedMemoryId: string
  variationNotes: string
}

export interface AppSettings {
  workspaceName: string
  environmentLabel: string
  apiBaseUrlPlaceholder: string
  wsBaseUrlPlaceholder: string
  langGraphOrchestrationPlaceholder: boolean
  autoRecallEnabled: boolean
  requireHumanVerification: true
  memoryRetentionPolicy: 'Verified Outcomes Only' | 'Manual Approval Required'
  defaultResponder: string
  notificationsEnabled: boolean
  notifyOnP1: boolean
  notifyOnMemoryRetain: boolean
  compactDensity: boolean
  sidebarCollapsed: boolean
}

export type UserRole = 'Admin' | 'Responder' | 'Viewer'

export interface AuthUser {
  id: string
  email: string
  fullName: string
  role: UserRole
  isActive: boolean
  createdAt: string
}

export interface AuthTokenResponse {
  accessToken: string
  tokenType: string
  expiresInSeconds: number
  user: AuthUser
}

export interface LoginInput {
  email: string
  password: string
}

export interface RegisterInput {
  email: string
  fullName: string
  password: string
}

export interface ReflectionRequest {
  query: string
}

export interface ReflectionResponse {
  status: string
  provider: string
  query: string
  reflection: string
  generatedAt: string
  durationMs: number
  isSimulated: boolean
}

export interface DemoLabState {
  currentStep: number
  completedSteps: number[]
  primaryIncidentId: string | null
  repeatIncidentId: string | null
  postmortemId: string | null
}
