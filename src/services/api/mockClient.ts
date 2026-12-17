import { SIMULATOR_SCENARIOS } from '@/data/simulatorData'
import type {
  CreateIncidentInput,
  IncidentIQApiClient,
  ResolveIncidentInput,
} from './apiClient'
import { loadDemoState, resetDemoState, saveDemoState, type IncidentIQState } from './storage'
import type {
  AlertItem,
  AnalyticsSummary,
  AppSettings,
  AuditEvent,
  DemoLabState,
  Incident,
  IncidentStatus,
  IntegrationHealth,
  InvestigationHypothesis,
  MemoryRecord,
  Playbook,
  PostmortemReport,
  ServiceEntity,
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

export const mockApiClient: IncidentIQApiClient = {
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
    await delay(130)
    let state = loadDemoState()
    const idx = state.incidents.findIndex((i) => i.id === id)
    if (idx === -1) throw new Error('Incident not found')
    const current = state.incidents[idx]
    const nowIso = new Date().toISOString()

    const matchedIds = memoryEnabled
      ? Array.from(
          new Set([
            ...current.relatedMemoryIds,
            ...state.memories
              .filter((m) => m.serviceName === current.serviceName)
              .map((m) => m.id),
          ]),
        )
      : current.relatedMemoryIds

    const runCount = (current.investigationRunCount ?? 0) + 1
    const updated: Incident = {
      ...current,
      status: current.status === 'Detected' ? 'Investigating' : current.status,
      updatedAt: nowIso,
      relatedMemoryIds: matchedIds,
      memoryAssisted: memoryEnabled && matchedIds.length > 0,
      investigationRunCount: runCount,
      investigationMemoryEnabled: memoryEnabled,
      timeline: [
        ...current.timeline,
        {
          id: `tl-inv-${Date.now()}`,
          timestamp: nowIso,
          actor: 'AI Investigator (Simulated)',
          type: 'investigation',
          summary: `Ran investigation pass #${runCount} with persistent memory ${
            memoryEnabled ? 'ENABLED' : 'DISABLED'
          }.`,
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
