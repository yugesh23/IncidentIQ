import { SIMULATOR_SCENARIOS } from '@/data/simulatorData'
import {
  ApiClientError,
  type CreateIncidentInput,
  type IncidentIQApiClient,
  type ResolveIncidentInput,
} from './apiClient'
import { MOCK_AUTH_USER_KEY, MOCK_SIGNED_OUT_KEY } from './authStorage'
import { loadDemoState, resetDemoState, saveDemoState, type IncidentIQState } from './storage'
import type {
  AlertItem,
  AnalyticsSummary,
  AppSettings,
  AuditEvent,
  AuthTokenResponse,
  AuthUser,
  DemoLabState,
  Incident,
  IncidentStatus,
  IntegrationHealth,
  InvestigationHypothesis,
  LoginInput,
  MemoryRecord,
  Playbook,
  PostmortemReport,
  ReflectionResponse,
  RegisterInput,
  ServiceEntity,
  UserRole,
} from '@/types/incident'

export type { CreateIncidentInput, ResolveIncidentInput }

const delay = (ms = 80) => new Promise<void>((resolve) => setTimeout(resolve, ms))

function syncServiceHealth(state: IncidentIQState): IncidentIQState {
  const updatedServices: ServiceEntity[] = state.services.map((svc) => {
    const activeForSvc = state.incidents.filter(
      (inc) => inc.serviceName === svc.name && inc.status !== 'Resolved',
    )
    const hasP1 = activeForSvc.some((inc) => inc.severity === 'P1')
    const hasActive = activeForSvc.length > 0
    return {
      ...svc,
      activeIncidents: activeForSvc.length,
      health: hasP1 ? 'Outage' : hasActive ? 'Degraded' : 'Healthy',
    }
  })
  return { ...state, services: updatedServices }
}

function appendActivity(
  state: IncidentIQState,
  event: Omit<AuditEvent, 'id' | 'timestamp'>,
): IncidentIQState {
  const nextEvent: AuditEvent = {
    id: `ACT-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
    timestamp: new Date().toISOString(),
    ...event,
  }
  return {
    ...state,
    activity: [nextEvent, ...state.activity].slice(0, 100),
  }
}

const MOCK_USERS_KEY = 'incidentiq_mock_users_v1'

export const DEFAULT_MOCK_ADMIN: AuthUser = {
  id: 'USR-DEMO-ADMIN',
  email: 'ananya.rao@incidentiq.local',
  fullName: 'Ananya Rao',
  role: 'Admin',
  isActive: true,
  createdAt: '2026-12-01T09:00:00Z',
}

function loadMockUsers(): AuthUser[] {
  try {
    const raw = window.localStorage.getItem(MOCK_USERS_KEY)
    if (!raw) return [DEFAULT_MOCK_ADMIN]
    const parsed = JSON.parse(raw) as AuthUser[]
    return Array.isArray(parsed) && parsed.length > 0 ? parsed : [DEFAULT_MOCK_ADMIN]
  } catch {
    return [DEFAULT_MOCK_ADMIN]
  }
}

function saveMockUsers(users: AuthUser[]): void {
  try {
    window.localStorage.setItem(MOCK_USERS_KEY, JSON.stringify(users))
  } catch {
    // Ignore storage errors
  }
}

export const mockApiClient: IncidentIQApiClient = {
  async login(input: LoginInput): Promise<AuthTokenResponse> {
    await delay(80)
    const email = input.email.trim().toLowerCase()
    if (!email.includes('@') || input.password.length < 1) {
      throw new ApiClientError('Invalid email or password', 'HTTP_ERROR', 401)
    }
    const users = loadMockUsers()
    const match = users.find((u) => u.email === email)
    if (!match) {
      throw new ApiClientError('Invalid email or password', 'HTTP_ERROR', 401)
    }
    window.localStorage.removeItem(MOCK_SIGNED_OUT_KEY)
    window.localStorage.setItem(MOCK_AUTH_USER_KEY, JSON.stringify(match))
    return {
      accessToken: `mock-token-${match.id}`,
      tokenType: 'bearer',
      expiresInSeconds: 3600,
      user: match,
    }
  },

  async register(input: RegisterInput): Promise<AuthTokenResponse> {
    await delay(90)
    const email = input.email.trim().toLowerCase()
    const fullName = input.fullName.trim()
    if (!email.includes('@') || fullName.length < 2 || input.password.length < 8) {
      throw new ApiClientError(
        'Provide a valid email, name, and password (minimum 8 characters).',
        'VALIDATION',
        422,
      )
    }
    const users = loadMockUsers()
    if (users.some((u) => u.email === email)) {
      throw new ApiClientError('An account with this email already exists', 'HTTP_ERROR', 409)
    }
    const created: AuthUser = {
      id: `USR-${Date.now()}`,
      email,
      fullName,
      role: 'Viewer',
      isActive: true,
      createdAt: new Date().toISOString(),
    }
    const nextUsers = [created, ...users]
    saveMockUsers(nextUsers)
    window.localStorage.removeItem(MOCK_SIGNED_OUT_KEY)
    window.localStorage.setItem(MOCK_AUTH_USER_KEY, JSON.stringify(created))
    return {
      accessToken: `mock-token-${created.id}`,
      tokenType: 'bearer',
      expiresInSeconds: 3600,
      user: created,
    }
  },

  async getCurrentUser(): Promise<AuthUser> {
    await delay(30)
    const raw = window.localStorage.getItem(MOCK_AUTH_USER_KEY)
    if (raw) {
      return JSON.parse(raw) as AuthUser
    }
    return DEFAULT_MOCK_ADMIN
  },

  async listUsers(): Promise<AuthUser[]> {
    await delay(40)
    return loadMockUsers()
  },

  async updateUserRole(userId: string, role: UserRole): Promise<AuthUser> {
    await delay(60)
    const users = loadMockUsers()
    const idx = users.findIndex((u) => u.id === userId)
    if (idx === -1) throw new ApiClientError('User not found', 'HTTP_ERROR', 404)
    const updated: AuthUser = { ...users[idx], role }
    users[idx] = updated
    saveMockUsers(users)
    const currentRaw = window.localStorage.getItem(MOCK_AUTH_USER_KEY)
    if (currentRaw) {
      const current = JSON.parse(currentRaw) as AuthUser
      if (current.id === updated.id) {
        window.localStorage.setItem(MOCK_AUTH_USER_KEY, JSON.stringify(updated))
      }
    }
    return updated
  },

  async getFullState(): Promise<IncidentIQState> {
    await delay(50)
    return syncServiceHealth(loadDemoState())
  },

  async resetDemo(): Promise<IncidentIQState> {
    await delay(90)
    const fresh = resetDemoState()
    const withLog = appendActivity(fresh, {
      actor: 'Demo Operator',
      category: 'settings',
      action: 'Reset IncidentIQ demo workspace to baseline synthetic records',
    })
    saveDemoState(withLog)
    return withLog
  },

  async listIncidents(): Promise<Incident[]> {
    await delay(40)
    return loadDemoState().incidents
  },

  async getIncident(id: string): Promise<Incident | undefined> {
    await delay(40)
    return loadDemoState().incidents.find((i) => i.id === id)
  },

  async createIncident(input: CreateIncidentInput): Promise<Incident> {
    await delay(110)
    let state = loadDemoState()
    const svc = state.services.find((s) => s.name === input.serviceName) ?? state.services[0]
    const nextNum =
      1043 +
      state.incidents.filter((i) => i.id.startsWith('INC-')).length +
      Math.floor(Math.random() * 10)
    const id = `INC-${nextNum}`
    const nowIso = new Date().toISOString()

    const matchingMemories = state.settings.autoRecallEnabled
      ? state.memories.filter(
          (m) =>
            m.serviceName === input.serviceName ||
            input.title.toLowerCase().includes(m.tags[0] ?? '') ||
            (input.initialLogMessage ?? '').toLowerCase().includes(m.tags[0] ?? ''),
        )
      : []

    const parsedLogs = (input.initialLogMessage ?? '')
      .split('\n')
      .map((line) => line.trim())
      .filter(Boolean)
      .slice(0, 12)

    const logEntries =
      parsedLogs.length > 0
        ? parsedLogs.map((msg, i) => ({
            id: `log-${Date.now()}-${i}`,
            timestamp: nowIso,
            level: (msg.toLowerCase().includes('warn') ? 'WARN' : 'ERROR') as 'ERROR' | 'WARN',
            source: input.uploadedLogFilename
              ? `${input.serviceName} (${input.uploadedLogFilename})`
              : input.serviceName,
            message: msg,
            traceId: `tr-${Math.random().toString(16).slice(2, 10)}`,
          }))
        : [
            {
              id: `log-${Date.now()}`,
              timestamp: nowIso,
              level: 'ERROR' as const,
              source: input.serviceName,
              message: `Synthetic alert telemetry triggered on ${input.serviceName} (${input.severity})`,
              traceId: `tr-${Math.random().toString(16).slice(2, 10)}`,
            },
          ]

    const newIncident: Incident = {
      id,
      title: input.title,
      summary: input.summary,
      serviceId: svc?.id ?? 'svc-custom',
      serviceName: input.serviceName,
      severity: input.severity,
      status: 'Detected',
      assignedResponder: input.assignedResponder,
      createdAt: nowIso,
      updatedAt: nowIso,
      resolvedAt: null,
      durationMinutes: null,
      businessImpact: input.businessImpact,
      logs: logEntries,
      metrics: [
        { time: 'T-10m', latencyMs: 45, errorRatePct: 0.1, cpuPct: 28, saturationPct: 32 },
        { time: 'T-5m', latencyMs: 320, errorRatePct: 2.1, cpuPct: 54, saturationPct: 71 },
        { time: 'Now', latencyMs: 780, errorRatePct: 5.4, cpuPct: 72, saturationPct: 89 },
      ],
      timeline: [
        {
          id: `tl-${Date.now()}`,
          timestamp: nowIso,
          actor: input.assignedResponder,
          type: 'detection',
          summary: `Created incident ${id} (${input.severity}) for ${input.serviceName}.`,
        },
      ],
      hypotheses: [
        {
          id: `hyp-${Date.now()}`,
          rank: 1,
          title: `${input.serviceName} is experiencing resource or dependency saturation`,
          confidenceLabel: matchingMemories.length > 0 ? 'High plausibility' : 'Moderate plausibility',
          reasoning:
            matchingMemories.length > 0
              ? `Simulated log pattern correlates with historical memory ${matchingMemories[0].id} (${matchingMemories[0].title}). Requires engineer verification.`
              : 'Initial telemetry shows latency and error rate climb; inspect logs and run diagnostic checks before mitigation.',
          supportingLogs: logEntries.slice(0, 2).map((l) => l.message),
          missingInformation: [
            'Recent deployment diff or config change audit',
            'Downstream dependency saturation metrics',
          ],
          contradictoryEvidence: ['Awaiting operator log correlation to rule out transient spike.'],
          status: 'unverified',
        },
      ],
      diagnosticChecks: [
        `Inspect recent logs and trace IDs on ${input.serviceName}`,
        'Verify upstream/downstream dependency health metrics',
        'Review recent release commits before applying mitigation',
      ],
      recommendedSteps: [
        {
          id: `step-${Date.now()}-1`,
          order: 1,
          title: 'Validate diagnostic telemetry and memory match',
          commandOrProcedure: `Inspect ${input.serviceName} metrics and confirm hypothesis before executing change`,
          safetyNote: 'Human verification required before applying any remediation.',
          risks: ['No automated changes executed; read-only inspection step.'],
          completed: false,
        },
      ],
      relatedMemoryIds: matchingMemories.slice(0, 2).map((m) => m.id),
      responderNotes: [],
      resolutionNotes: '',
      confirmedRootCause: '',
      failedAttempts: [],
      memoryRetained: false,
      memoryAssisted: matchingMemories.length > 0,
      investigationRunCount: 0,
      investigationMemoryEnabled: state.settings.autoRecallEnabled,
      scenarioId: input.scenarioId,
    }

    state.incidents = [newIncident, ...state.incidents]
    state = syncServiceHealth(state)
    state = appendActivity(state, {
      actor: input.assignedResponder,
      category: 'incident',
      action: `Created ${input.severity} incident ${id}: ${input.title}`,
      targetId: id,
      targetLabel: id,
    })
    saveDemoState(state)
    return newIncident
  },

  async triggerSimulatorScenario(
    scenarioId: string,
    useVariantSymptoms: boolean,
  ): Promise<Incident> {
    await delay(110)
    const scenario = SIMULATOR_SCENARIOS.find((s) => s.id === scenarioId)
    if (!scenario) throw new Error('Scenario not found')

    let state = loadDemoState()
    const id = `INC-${1100 + state.incidents.length}`
    const nowIso = new Date().toISOString()
    const logs = useVariantSymptoms ? scenario.variantLogs : scenario.baseLogs

    const dynamicMemories = state.memories
      .filter(
        (m) =>
          m.id === scenario.relatedMemoryId || m.serviceName === scenario.serviceName,
      )
      .map((m) => m.id)

    const newIncident: Incident = {
      id,
      title: `${scenario.title}${useVariantSymptoms ? ' (Modified Symptom)' : ''} — ${scenario.serviceName}`,
      summary: scenario.description,
      serviceId: scenario.serviceId,
      serviceName: scenario.serviceName,
      severity: scenario.severity,
      status: 'Investigating',
      assignedResponder: state.settings.defaultResponder.split(' (')[0],
      createdAt: nowIso,
      updatedAt: nowIso,
      resolvedAt: null,
      durationMinutes: null,
      businessImpact: scenario.businessImpact,
      logs: logs.map((l, idx) => ({
        ...l,
        id: `${l.id}-${Date.now()}-${idx}`,
        timestamp: nowIso,
      })),
      metrics: scenario.metrics,
      timeline: [
        {
          id: `tl-sim-${Date.now()}`,
          timestamp: nowIso,
          actor: 'Incident Simulator (Synthetic)',
          type: 'detection',
          summary: `Triggered simulated scenario "${scenario.title}" (${useVariantSymptoms ? 'Modified' : 'Standard'} symptoms).`,
        },
        {
          id: `tl-sim-mem-${Date.now() + 1}`,
          timestamp: nowIso,
          actor: 'Memory Adapter (Simulated)',
          type: 'memory',
          summary: `Recalled ${dynamicMemories.length} related memory record(s) (${dynamicMemories.join(', ')}) based on service & symptom signature.`,
        },
      ],
      hypotheses: [
        {
          id: `hyp-sim-${Date.now()}`,
          rank: 1,
          title: scenario.potentialRootCause,
          confidenceLabel: 'High plausibility',
          reasoning: `${scenario.diagnosticFindings.join(' ')} (Unverified simulated hypothesis awaiting engineer confirmation.)`,
          supportingLogs: logs.map((l) => l.message),
          missingInformation: ['Live engineer verification of proposed mitigation safety check'],
          contradictoryEvidence: [
            useVariantSymptoms
              ? 'Symptom variant differs in log wording from baseline historical incident.'
              : 'No contradictory signals observed in synthetic telemetry.',
          ],
          status: 'unverified',
        },
        {
          id: `hyp-sim-alt-${Date.now()}`,
          rank: 2,
          title: `Secondary transient traffic burst or downstream timeout on ${scenario.serviceName}`,
          confidenceLabel: 'Low plausibility',
          reasoning: 'Included as alternative hypothesis to verify before applying production changes.',
          supportingLogs: [logs[0]?.message ?? 'Elevated error rate'],
          missingInformation: ['Upstream client traffic distribution by region'],
          contradictoryEvidence: ['Error signature persists even under normal RPS load.'],
          status: 'unverified',
        },
      ],
      diagnosticChecks: scenario.diagnosticFindings,
      recommendedSteps: scenario.resolutionActions.map((act, idx) => ({
        id: act.id,
        order: idx + 1,
        title: act.label,
        commandOrProcedure: act.description,
        safetyNote: act.isEffective
          ? 'Recommended simulated mitigation — requires human verification.'
          : 'Simulated anti-pattern / ineffective action — inspect historical memory before running.',
        risks: act.isEffective
          ? ['Verify parameter scope on target cluster before applying.', 'Monitor error budget for 5m after change.']
          : ['Historical records indicate this action can worsen contention or fail to resolve root cause.'],
        completed: false,
      })),
      relatedMemoryIds: Array.from(new Set(dynamicMemories)),
      responderNotes: [`Simulated incident generated from scenario "${scenario.title}".`],
      resolutionNotes: '',
      confirmedRootCause: '',
      failedAttempts: [],
      memoryRetained: false,
      memoryAssisted: true,
      investigationRunCount: 1,
      investigationMemoryEnabled: true,
      scenarioId: scenario.id,
    }

    state.incidents = [newIncident, ...state.incidents]
    state = syncServiceHealth(state)
    state = appendActivity(state, {
      actor: 'Incident Simulator',
      category: 'simulator',
      action: `Triggered simulated ${scenario.severity} scenario "${scenario.title}" as ${id}`,
      targetId: id,
      targetLabel: id,
    })
    saveDemoState(state)
    return newIncident
  },

  async updateIncident(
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
  ): Promise<Incident> {
    await delay(70)
    let state = loadDemoState()
    const idx = state.incidents.findIndex((i) => i.id === id)
    if (idx === -1) throw new Error(`Incident ${id} not found`)

    const current = state.incidents[idx]
    const nowIso = new Date().toISOString()
    const updated: Incident = {
      ...current,
      ...patch,
      updatedAt: nowIso,
      timeline: [
        ...current.timeline,
        {
          id: `tl-${Date.now()}`,
          timestamp: nowIso,
          actor: patch.assignedResponder || current.assignedResponder,
          type: 'action',
          summary: `Updated incident (${Object.keys(patch).join(', ')}).`,
        },
      ],
    }

    state.incidents[idx] = updated
    state = syncServiceHealth(state)
    state = appendActivity(state, {
      actor: updated.assignedResponder,
      category: 'incident',
      action: `Updated ${id}: ${Object.keys(patch).join(', ')}`,
      targetId: id,
      targetLabel: id,
    })
    saveDemoState(state)
    return updated
  },

  async runInvestigation(id: string, memoryEnabled: boolean): Promise<Incident> {
    const started = performance.now()
    await delay(130)
    let state = loadDemoState()
    const idx = state.incidents.findIndex((i) => i.id === id)
    if (idx === -1) throw new Error('Incident not found')
    const current = state.incidents[idx]
    const nowIso = new Date().toISOString()
    const scenario = current.scenarioId
      ? SIMULATOR_SCENARIOS.find((s) => s.id === current.scenarioId)
      : undefined

    const matchingMemories = memoryEnabled
      ? state.memories.filter(
          (m) =>
            m.serviceName === current.serviceName ||
            (scenario?.relatedMemoryId ? m.id === scenario.relatedMemoryId : false),
        )
      : []

    const matchedIds = Array.from(new Set(matchingMemories.map((m) => m.id)))
    const recalledMemories = matchingMemories.slice(0, 10).map((m) => ({
      memoryId: m.id,
      sourceIncidentId: m.incidentId,
      text: JSON.stringify({
        memoryId: m.id,
        incidentId: m.incidentId,
        title: m.title,
        serviceName: m.serviceName,
        confirmedRootCause: m.confirmedRootCause,
        successfulActions: m.successfulActions,
        failedAttempts: m.failedAttempts,
        verifiedOutcome: m.verifiedOutcome,
      }),
    }))

    const logMessages = current.logs.slice(0, 3).map((l) => l.message)

    const hypotheses: InvestigationHypothesis[] = memoryEnabled
      ? [
          {
            id: `hyp-${Date.now()}-1`,
            rank: 1,
            title:
              scenario?.potentialRootCause ??
              matchingMemories[0]?.confirmedRootCause ??
              `${current.serviceName} dependency or pool saturation matching ${matchedIds[0] ?? 'telemetry'}`,
            confidenceLabel: matchingMemories.length > 0 ? 'High plausibility' : 'Moderate plausibility',
            reasoning:
              matchingMemories.length > 0
                ? `Simulated log pattern aligns with recalled historical incident ${matchingMemories[0].incidentId} (${matchingMemories[0].id}). Requires engineer verification before confirming root cause.`
                : 'Derived from current synthetic logs without matching prior memory.',
            supportingLogs: logMessages,
            missingInformation: [
              'Live cluster runtime verification of proposed parameter adjustment',
            ],
            contradictoryEvidence: [
              'Historical pattern similarity alone does not confirm current incident cause.',
            ],
            status: 'unverified',
          },
          {
            id: `hyp-${Date.now()}-2`,
            rank: 2,
            title: `Localized traffic spike or transient downstream latency on ${current.serviceName}`,
            confidenceLabel: 'Low plausibility',
            reasoning: 'Alternative baseline hypothesis included for differential checks.',
            supportingLogs: logMessages.slice(0, 1),
            missingInformation: ['Per-region client request rate breakdown'],
            contradictoryEvidence: ['Error signature persists across steady request volume.'],
            status: 'unverified',
          },
        ]
      : [
          {
            id: `hyp-${Date.now()}-base-1`,
            rank: 1,
            title: `Unclassified saturation or dependency timeout affecting ${current.serviceName}`,
            confidenceLabel: 'Moderate plausibility',
            reasoning:
              'Stateless triage based solely on current error logs and latency spike without historical incident context. Multiple upstream and resource causes remain plausible.',
            supportingLogs: logMessages,
            missingInformation: [
              'Prior incident outcomes and ineffective remediation history',
              'Downstream dependency saturation vs. application thread hold breakdown',
              'Recent configuration and release diff audit',
            ],
            contradictoryEvidence: [
              'Insufficient historical context to rule out ineffective pool/restart mitigations.',
            ],
            status: 'unverified',
          },
          {
            id: `hyp-${Date.now()}-base-2`,
            rank: 2,
            title: `Compute or container resource exhaustion on ${current.serviceName}`,
            confidenceLabel: 'Low plausibility',
            reasoning: 'Standard stateless check required when dependency vs. host saturation is unverified.',
            supportingLogs: logMessages.slice(0, 1),
            missingInformation: ['Container CPU throttling and GC pause telemetry'],
            contradictoryEvidence: ['Latency elevation may be downstream wait rather than CPU burn.'],
            status: 'unverified',
          },
        ]

    const recommendedSteps = memoryEnabled
      ? [
          ...(matchingMemories[0]?.successfulActions ?? []).map((act, index) => ({
            id: `step-mem-${Date.now()}-${index}`,
            order: index + 1,
            title: act,
            commandOrProcedure: `Validate conditions from historical memory ${matchingMemories[0].id} and apply safely after engineer sign-off`,
            safetyNote: `Informed by verified historical resolution ${matchingMemories[0].incidentId}; avoid previously failed action: ${matchingMemories[0].failedAttempts[0] ?? 'none recorded'}.`,
            risks: [
              'Requires human confirmation before execution.',
              ...(matchingMemories[0].failedAttempts.length > 0
                ? [`Warning from memory: avoid "${matchingMemories[0].failedAttempts[0]}"`]
                : []),
            ],
            completed: false,
          })),
          ...(matchingMemories.length === 0
            ? (scenario?.resolutionActions ?? []).map((act, index) => ({
                id: `step-sc-${Date.now()}-${index}`,
                order: index + 1,
                title: act.label,
                commandOrProcedure: act.description,
                safetyNote: 'Requires human verification before execution.',
                risks: ['Simulated recommendation; no historical memory matched.'],
                completed: false,
              }))
            : []),
        ]
      : [
          {
            id: `step-base-${Date.now()}-1`,
            order: 1,
            title: `Inspect live worker threads, connections, and upstream latency on ${current.serviceName}`,
            commandOrProcedure: 'Collect thread dumps, pool stats, and downstream response timings manually',
            safetyNote: 'Read-only diagnostic check; stateless investigation has no prior failed-attempt warnings.',
            risks: ['Manual triage may require multiple elimination passes.'],
            completed: false,
          },
          {
            id: `step-base-${Date.now()}-2`,
            order: 2,
            title: `Audit recent deployments and evaluate pod restart / pool sizing tradeoffs`,
            commandOrProcedure: 'Compare release SHA and verify whether scaling pool or restarting workers helps or worsens contention',
            safetyNote: 'Verify downstream lock behavior before scaling pools or restarting pods.',
            risks: ['Without historical recall, ineffective mitigations are not flagged automatically.'],
            completed: false,
          },
        ]

    const diagnosticChecks = memoryEnabled
      ? [
          ...(scenario?.diagnosticFindings ?? [
            `Compare ${current.serviceName} error signatures against ${matchedIds[0] ?? 'prior incidents'}`,
            'Verify whether previously failed remediation applies to current topology',
          ]),
        ]
      : [
          `Inspect raw error logs and trace IDs on ${current.serviceName}`,
          'Measure downstream dependency latency vs. local CPU/memory utilization',
          'Audit recent deployment changes across upstream callers',
        ]

    const recallDurationMs = memoryEnabled ? 42 : 0
    const totalDurationMs = Math.max(1, Math.round(performance.now() - started))
    const aiDurationMs = Math.max(1, totalDurationMs - recallDurationMs)
    const runCount = (current.investigationRunCount ?? 0) + 1

    const memoryInfluence = memoryEnabled
      ? matchingMemories.length > 0
        ? `Recalled ${matchingMemories.map((m) => `${m.id} (${m.incidentId})`).join(', ')}: prioritized "${matchingMemories[0].successfulActions[0] ?? 'verified mitigation'}" and warned against previously failed approach "${matchingMemories[0].failedAttempts[0] ?? 'none recorded'}".`
        : 'Memory retrieval was enabled, but no matching verified historical memories were found for this service.'
      : 'Memory retrieval was disabled for this baseline run (stateless triage only).'

    const plainLanguageSummary = memoryEnabled
      ? `Investigated ${current.serviceName} with simulated Hindsight recall ${matchingMemories.length > 0 ? `(${matchedIds.join(', ')})` : '(no matching memories found)'}; generated ${hypotheses.length} unverified candidate hypotheses.`
      : `Stateless baseline investigation of ${current.serviceName} using only current synthetic logs and metrics.`

    const updated: Incident = {
      ...current,
      status: current.status === 'Detected' ? 'Investigating' : current.status,
      updatedAt: nowIso,
      hypotheses,
      diagnosticChecks,
      recommendedSteps,
      relatedMemoryIds: matchedIds,
      usedMemoryIds: memoryEnabled ? matchedIds : [],
      recalledMemories,
      memoryInfluence,
      plainLanguageSummary,
      memoryAssisted: memoryEnabled && matchedIds.length > 0,
      investigationRunCount: runCount,
      investigationMemoryEnabled: memoryEnabled,
      investigationDurationMs: totalDurationMs,
      memoryRecallDurationMs: recallDurationMs,
      aiReasoningDurationMs: aiDurationMs,
      timeline: [
        ...current.timeline,
        {
          id: `tl-inv-${Date.now()}`,
          timestamp: nowIso,
          actor: 'AI Investigator (Simulated)',
          type: 'investigation',
          summary: `Ran investigation pass #${runCount} with persistent memory ${
            memoryEnabled ? 'ENABLED' : 'DISABLED'
          } (${totalDurationMs} ms).`,
        },
      ],
    }
    state.incidents[idx] = updated
    state = appendActivity(state, {
      actor: current.assignedResponder,
      category: 'investigation',
      action: `Ran investigation #${runCount} on ${id} (Memory ${memoryEnabled ? 'ON' : 'OFF'})`,
      targetId: id,
      targetLabel: id,
    })
    saveDemoState(state)
    return updated
  },

  async recordAttempt(id: string, attempt: string, actor = 'On-Call SRE'): Promise<Incident> {
    await delay(70)
    let state = loadDemoState()
    const idx = state.incidents.findIndex((i) => i.id === id)
    if (idx === -1) throw new Error('Incident not found')
    const current = state.incidents[idx]
    const nowIso = new Date().toISOString()
    const updated: Incident = {
      ...current,
      updatedAt: nowIso,
      failedAttempts: [...current.failedAttempts, attempt],
      timeline: [
        ...current.timeline,
        {
          id: `tl-att-${Date.now()}`,
          timestamp: nowIso,
          actor,
          type: 'action',
          summary: `Recorded attempted resolution: ${attempt}`,
        },
      ],
    }
    state.incidents[idx] = updated
    state = appendActivity(state, {
      actor,
      category: 'investigation',
      action: `Recorded troubleshooting attempt on ${id}: ${attempt}`,
      targetId: id,
      targetLabel: id,
    })
    saveDemoState(state)
    return updated
  },

  async addResponderNote(id: string, note: string, actor = 'On-Call SRE'): Promise<Incident> {
    await delay(70)
    let state = loadDemoState()
    const idx = state.incidents.findIndex((i) => i.id === id)
    if (idx === -1) throw new Error('Incident not found')
    const current = state.incidents[idx]
    const nowIso = new Date().toISOString()
    const updated: Incident = {
      ...current,
      updatedAt: nowIso,
      responderNotes: [...current.responderNotes, note],
      timeline: [
        ...current.timeline,
        {
          id: `tl-${Date.now()}`,
          timestamp: nowIso,
          actor,
          type: 'note',
          summary: `Note added: ${note}`,
        },
      ],
    }
    state.incidents[idx] = updated
    saveDemoState(state)
    return updated
  },

  async updateHypothesisStatus(
    incidentId: string,
    hypothesisId: string,
    status: InvestigationHypothesis['status'],
  ): Promise<Incident> {
    await delay(70)
    let state = loadDemoState()
    const idx = state.incidents.findIndex((i) => i.id === incidentId)
    if (idx === -1) throw new Error('Incident not found')
    const current = state.incidents[idx]
    const nowIso = new Date().toISOString()
    const updated: Incident = {
      ...current,
      updatedAt: nowIso,
      status: status === 'approved' && current.status === 'Investigating' ? 'Identified' : current.status,
      hypotheses: current.hypotheses.map((h) =>
        h.id === hypothesisId ? { ...h, status } : h,
      ),
      timeline: [
        ...current.timeline,
        {
          id: `tl-${Date.now()}`,
          timestamp: nowIso,
          actor: current.assignedResponder,
          type: 'investigation',
          summary: `Engineer marked hypothesis as ${status}.`,
        },
      ],
    }
    state.incidents[idx] = updated
    state = appendActivity(state, {
      actor: current.assignedResponder,
      category: 'investigation',
      action: `Marked investigation hypothesis ${status} on ${incidentId}`,
      targetId: incidentId,
      targetLabel: incidentId,
    })
    saveDemoState(state)
    return updated
  },

  async toggleResolutionStep(incidentId: string, stepId: string): Promise<Incident> {
    await delay(60)
    let state = loadDemoState()
    const idx = state.incidents.findIndex((i) => i.id === incidentId)
    if (idx === -1) throw new Error('Incident not found')
    const current = state.incidents[idx]
    const updated: Incident = {
      ...current,
      updatedAt: new Date().toISOString(),
      status: current.status === 'Identified' ? 'Mitigating' : current.status,
      recommendedSteps: current.recommendedSteps.map((s) =>
        s.id === stepId ? { ...s, completed: !s.completed } : s,
      ),
    }
    state.incidents[idx] = updated
    saveDemoState(state)
    return updated
  },

  async resolveIncident(input: ResolveIncidentInput): Promise<{
    incident: Incident
    createdMemory?: MemoryRecord
    createdReport?: PostmortemReport
  }> {
    await delay(120)
    let state = loadDemoState()
    const idx = state.incidents.findIndex((i) => i.id === input.incidentId)
    if (idx === -1) throw new Error('Incident not found')

    if (!input.confirmedRootCause.trim() || !input.resolutionNotes.trim()) {
      throw new Error('Verified root cause and resolution notes are required before resolving.')
    }

    const current = state.incidents[idx]
    const nowIso = new Date().toISOString()
    const durationMinutes =
      current.durationMinutes ??
      Math.max(4, Math.round((Date.now() - new Date(current.createdAt).getTime()) / 60000))

    const mergedFailed = Array.from(
      new Set([...current.failedAttempts, ...input.failedAttempts].filter(Boolean)),
    )

    let createdMemory: MemoryRecord | undefined
    if (input.retainToMemory && !current.memoryRetained) {
      const memId = `MEM-${207 + state.memories.length}`
      createdMemory = {
        id: memId,
        incidentId: current.id,
        title: current.title,
        serviceName: current.serviceName,
        category: 'Verified Operational Experience',
        createdAt: nowIso,
        verifiedOutcome: input.resolutionNotes,
        confirmedRootCause: input.confirmedRootCause,
        successfulActions:
          input.successfulActions.length > 0
            ? input.successfulActions
            : [input.resolutionNotes],
        failedAttempts: mergedFailed,
        lessonsLearned: `Verified resolution for ${current.serviceName}: ${input.confirmedRootCause}`,
        supportingEvidence: current.logs.slice(0, 2).map((l) => l.message),
        relatedIncidentIds: [current.id],
        tags: [
          current.serviceName.split('-')[0],
          current.severity.toLowerCase(),
          'verified-retain',
        ],
        relevanceExampleLabel: 'Newly Retained Verified Memory',
        isSimulated: true,
      }
      state.memories = [createdMemory, ...state.memories]
    }

    let createdReport: PostmortemReport | undefined
    if (input.generatePostmortem) {
      const pmId = `PM-${303 + state.reports.length}`
      createdReport = {
        id: pmId,
        incidentId: current.id,
        title: `Postmortem: ${current.title}`,
        serviceName: current.serviceName,
        severity: current.severity,
        createdAt: nowIso,
        durationMinutes,
        summary: current.summary,
        rootCause: input.confirmedRootCause,
        customerImpact: current.businessImpact,
        whatWorked:
          input.successfulActions.length > 0
            ? input.successfulActions
            : [input.resolutionNotes],
        whatFailed:
          mergedFailed.length > 0 ? mergedFailed : ['No failed mitigation attempts recorded.'],
        actionItems: [
          {
            id: `AI-${Date.now()}`,
            owner: current.assignedResponder,
            task: `Verify preventive guardrail for ${current.serviceName}`,
            status: 'Open',
          },
        ],
        memoryRecordId: createdMemory?.id ?? current.relatedMemoryIds[0],
      }
      state.reports = [createdReport, ...state.reports]
    }

    const updated: Incident = {
      ...current,
      status: 'Resolved',
      updatedAt: nowIso,
      resolvedAt: current.resolvedAt ?? nowIso,
      durationMinutes,
      confirmedRootCause: input.confirmedRootCause,
      resolutionNotes: input.resolutionNotes,
      failedAttempts: mergedFailed,
      memoryRetained: current.memoryRetained || Boolean(createdMemory),
      relatedMemoryIds: createdMemory
        ? [createdMemory.id, ...current.relatedMemoryIds]
        : current.relatedMemoryIds,
      timeline: [
        ...current.timeline,
        {
          id: `tl-res-${Date.now()}`,
          timestamp: nowIso,
          actor: current.assignedResponder,
          type: 'resolution',
          summary: `Verified resolution confirmed (${durationMinutes}m). ${
            createdMemory ? `Retained as ${createdMemory.id}.` : ''
          }`,
        },
      ],
    }

    state.incidents[idx] = updated
    state.alerts = state.alerts.map((a) =>
      a.linkedIncidentId === current.id ? { ...a, status: 'Resolved' } : a,
    )
    state = syncServiceHealth(state)
    state = appendActivity(state, {
      actor: current.assignedResponder,
      category: createdMemory ? 'memory' : 'incident',
      action: `Resolved ${current.id} (${durationMinutes}m)${
        createdMemory ? ` & retained verified memory ${createdMemory.id}` : ''
      }`,
      targetId: current.id,
      targetLabel: current.id,
    })

    saveDemoState(state)
    return { incident: updated, createdMemory, createdReport }
  },

  async deleteIncident(id: string): Promise<void> {
    await delay(80)
    let state = loadDemoState()
    const target = state.incidents.find((i) => i.id === id)
    state.incidents = state.incidents.filter((i) => i.id !== id)
    state = syncServiceHealth(state)
    if (target) {
      state = appendActivity(state, {
        actor: 'Demo Operator',
        category: 'incident',
        action: `Deleted demo incident ${id} (${target.title})`,
      })
    }
    saveDemoState(state)
  },

  async listMemories(): Promise<MemoryRecord[]> {
    await delay(40)
    return loadDemoState().memories
  },

  async generateReflection(query: string): Promise<ReflectionResponse> {
    const trimmed = query.trim()
    if (!trimmed) {
      throw new Error('Reflection query must not be empty.')
    }
    const started = performance.now()
    await delay(260)
    const state = loadDemoState()

    const terms = trimmed
      .toLowerCase()
      .split(/\s+/)
      .filter((t) => t.length > 3)

    const matchedMemories = state.memories.filter((m) =>
      terms.some(
        (t) =>
          m.serviceName.toLowerCase().includes(t) ||
          m.title.toLowerCase().includes(t) ||
          m.confirmedRootCause.toLowerCase().includes(t) ||
          m.tags.some((tag) => tag.toLowerCase().includes(t)),
      ),
    )

    const scopeMemories = matchedMemories.length > 0 ? matchedMemories : state.memories
    const failedItems = scopeMemories.flatMap((m) =>
      m.failedAttempts.map((f) => `- **${m.serviceName}** (${m.incidentId}): ${f}`),
    )
    const resolvedItems = scopeMemories
      .slice(0, 4)
      .map(
        (m) =>
          `- **${m.serviceName}** (\`${m.incidentId}\` / \`${m.id}\`): ${m.successfulActions[0] ?? m.verifiedOutcome}`,
      )
    const patternItems = state.reflectPatterns.map(
      (p) => `- **${p.patternTitle}** (${p.serviceName}, ${p.occurrences}x): ${p.recommendedPrevention}`,
    )

    const markdown = [
      `## Local Simulated Reflection Summary`,
      `> Note: Running in offline frontend demo mode against ${scopeMemories.length} synthetic local memory record(s). Connect FastAPI + Hindsight Cloud (\`VITE_USE_LIVE_API=true\`) for live cloud reflection.`,
      ``,
      `### Query Evaluated`,
      `${trimmed}`,
      ``,
      `### Successful Resolutions Observed`,
      ...(resolvedItems.length > 0 ? resolvedItems : ['- No matching verified memories in local storage.']),
      ``,
      `### Failed Attempts to Avoid`,
      ...(failedItems.length > 0 ? failedItems : ['- No failed attempts recorded in matched local records.']),
      ``,
      `### Preventive Recommendations`,
      ...(patternItems.length > 0 ? patternItems : ['- Continue retaining verified incident outcomes to build pattern coverage.']),
    ].join('\n')

    return {
      status: 'simulated',
      provider: 'Simulated Local Adapter',
      query: trimmed,
      reflection: markdown,
      generatedAt: new Date().toISOString(),
      durationMs: Math.max(120, Math.round(performance.now() - started)),
      isSimulated: true,
    }
  },

  async listServices(): Promise<ServiceEntity[]> {
    await delay(40)
    return syncServiceHealth(loadDemoState()).services
  },

  async getAnalyticsSummary(): Promise<AnalyticsSummary> {
    await delay(40)
    const state = loadDemoState()
    const metrics = computeDashboardMetrics(state)
    return {
      totalIncidents: state.incidents.length,
      activeIncidents: metrics.activeCount,
      criticalIncidents: metrics.criticalCount,
      resolvedIncidents: metrics.resolvedCount,
      averageResolutionMinutes: metrics.mttrMinutes,
      memoryAssistedIncidents: metrics.memoryAssistedCount,
      verifiedMemoriesCount: metrics.storedMemoriesCount,
    }
  },

  async listIntegrationHealth(): Promise<IntegrationHealth[]> {
    await delay(40)
    return loadDemoState().integrations
  },

  async listAuditEvents(): Promise<AuditEvent[]> {
    await delay(40)
    return loadDemoState().activity
  },

  async createPlaybook(
    input: Omit<Playbook, 'id' | 'lastUpdated' | 'linkedMemoryCount'>,
  ): Promise<Playbook> {
    await delay(80)
    let state = loadDemoState()
    const pb: Playbook = {
      ...input,
      id: `PB-0${state.playbooks.length + 1}`,
      lastUpdated: new Date().toISOString(),
      linkedMemoryCount: 0,
    }
    state.playbooks = [pb, ...state.playbooks]
    state = appendActivity(state, {
      actor: 'SRE Lead',
      category: 'playbook',
      action: `Created playbook ${pb.id}: ${pb.name}`,
      targetId: pb.id,
      targetLabel: pb.name,
    })
    saveDemoState(state)
    return pb
  },

  async recordPlaybookStepOutcome(
    playbookId: string,
    stepKey: string,
    outcome: string,
  ): Promise<void> {
    await delay(50)
    let state = loadDemoState()
    state.playbookStepOutcomes[`${playbookId}:${stepKey}`] = outcome
    state = appendActivity(state, {
      actor: state.settings.defaultResponder.split(' (')[0],
      category: 'playbook',
      action: `Recorded playbook ${playbookId} step outcome: ${outcome}`,
      targetId: playbookId,
      targetLabel: playbookId,
    })
    saveDemoState(state)
  },

  async updateAlertStatus(alertId: string, status: AlertItem['status']): Promise<AlertItem> {
    await delay(70)
    const state = loadDemoState()
    const idx = state.alerts.findIndex((a) => a.id === alertId)
    if (idx === -1) throw new Error('Alert not found')
    state.alerts[idx] = { ...state.alerts[idx], status }
    saveDemoState(state)
    return state.alerts[idx]
  },

  async toggleIntegrationStatus(integrationId: string): Promise<IntegrationHealth> {
    await delay(60)
    const state = loadDemoState()
    const idx = state.integrations.findIndex((i) => i.id === integrationId)
    if (idx === -1) throw new Error('Integration not found')
    const current = state.integrations[idx]
    state.integrations[idx] = {
      ...current,
      lastSync:
        current.status === 'Simulated Local'
          ? 'Checked just now — local simulated adapter active'
          : `Checked just now — ${current.status.toLowerCase()}`,
    }
    saveDemoState(state)
    return state.integrations[idx]
  },

  async updateSettings(patch: Partial<AppSettings>): Promise<AppSettings> {
    await delay(60)
    let state = loadDemoState()
    state.settings = {
      ...state.settings,
      ...patch,
      requireHumanVerification: true,
    }
    state = appendActivity(state, {
      actor: 'Workspace Admin',
      category: 'settings',
      action: `Updated workspace settings (${Object.keys(patch).join(', ')})`,
    })
    saveDemoState(state)
    return state.settings
  },

  async updateReportActionItem(
    reportId: string,
    actionId: string,
    status: 'Open' | 'In Progress' | 'Done',
  ): Promise<PostmortemReport> {
    await delay(60)
    const state = loadDemoState()
    const idx = state.reports.findIndex((r) => r.id === reportId)
    if (idx === -1) throw new Error('Report not found')
    const report = state.reports[idx]
    const updated: PostmortemReport = {
      ...report,
      actionItems: report.actionItems.map((item) =>
        item.id === actionId ? { ...item, status } : item,
      ),
    }
    state.reports[idx] = updated
    saveDemoState(state)
    return updated
  },

  async updatePostmortem(
    reportId: string,
    patch: Partial<Pick<PostmortemReport, 'summary' | 'rootCause' | 'customerImpact'>>,
  ): Promise<PostmortemReport> {
    await delay(70)
    let state = loadDemoState()
    const idx = state.reports.findIndex((r) => r.id === reportId)
    if (idx === -1) throw new Error('Report not found')
    const updated: PostmortemReport = {
      ...state.reports[idx],
      ...patch,
    }
    state.reports[idx] = updated
    state = appendActivity(state, {
      actor: state.settings.defaultResponder.split(' (')[0],
      category: 'incident',
      action: `Updated postmortem ${reportId}`,
      targetId: reportId,
      targetLabel: reportId,
    })
    saveDemoState(state)
    return updated
  },

  async updateDemoLab(patch: Partial<DemoLabState>): Promise<DemoLabState> {
    await delay(50)
    const state = loadDemoState()
    state.demoLab = { ...state.demoLab, ...patch }
    saveDemoState(state)
    return state.demoLab
  },
}

export function computeDashboardMetrics(state: IncidentIQState) {
  const activeIncidents = state.incidents.filter((i) => i.status !== 'Resolved')
  const criticalIncidents = activeIncidents.filter((i) => i.severity === 'P1')
  const resolvedIncidents = state.incidents.filter((i) => i.status === 'Resolved')
  const durations = resolvedIncidents
    .map((i) => i.durationMinutes)
    .filter((d): d is number => typeof d === 'number')
  const mttrMinutes =
    durations.length > 0
      ? Math.round(durations.reduce((acc, v) => acc + v, 0) / durations.length)
      : 0
  const memoryAssistedCount = state.incidents.filter((i) => i.memoryAssisted).length

  return {
    activeCount: activeIncidents.length,
    criticalCount: criticalIncidents.length,
    mttrMinutes,
    resolvedCount: resolvedIncidents.length,
    memoryAssistedCount,
    storedMemoriesCount: state.memories.length,
  }
}

export function filterValidStatusTransition(status: string): IncidentStatus {
  const valid: IncidentStatus[] = [
    'Detected',
    'Investigating',
    'Identified',
    'Mitigating',
    'Monitoring',
    'Resolved',
  ]
  return valid.includes(status as IncidentStatus) ? (status as IncidentStatus) : 'Investigating'
}
