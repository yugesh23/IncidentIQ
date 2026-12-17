import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import {
  apiClient,
  type CreateIncidentInput,
  type ResolveIncidentInput,
} from '@/services/api'
import type {
  AlertItem,
  AppSettings,
  DemoLabState,
  Incident,
  InvestigationHypothesis,
  Playbook,
  PostmortemReport,
} from '@/types/incident'

export const INCIDENTIQ_QUERY_KEY = ['incidentiq-workspace-state'] as const

export function useIncidentIQState() {
  return useQuery({
    queryKey: INCIDENTIQ_QUERY_KEY,
    queryFn: () => apiClient.getFullState(),
    staleTime: 10_000,
  })
}

export function useIncidentIQMutations() {
  const queryClient = useQueryClient()
  const invalidate = () => queryClient.invalidateQueries({ queryKey: INCIDENTIQ_QUERY_KEY })

  const createIncident = useMutation({
    mutationFn: (input: CreateIncidentInput) => apiClient.createIncident(input),
    onSuccess: invalidate,
  })

  const triggerScenario = useMutation({
    mutationFn: ({
      scenarioId,
      useVariantSymptoms,
    }: {
      scenarioId: string
      useVariantSymptoms: boolean
    }) => apiClient.triggerSimulatorScenario(scenarioId, useVariantSymptoms),
    onSuccess: invalidate,
  })

  const updateIncident = useMutation({
    mutationFn: ({
      id,
      patch,
    }: {
      id: string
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
      >
    }) => apiClient.updateIncident(id, patch),
    onSuccess: invalidate,
  })

  const runInvestigation = useMutation({
    mutationFn: ({ id, memoryEnabled }: { id: string; memoryEnabled: boolean }) =>
      apiClient.runInvestigation(id, memoryEnabled),
    onSuccess: invalidate,
  })

  const recordAttempt = useMutation({
    mutationFn: ({ id, attempt, actor }: { id: string; attempt: string; actor?: string }) =>
      apiClient.recordAttempt(id, attempt, actor),
    onSuccess: invalidate,
  })

  const addNote = useMutation({
    mutationFn: ({ id, note, actor }: { id: string; note: string; actor?: string }) =>
      apiClient.addResponderNote(id, note, actor),
    onSuccess: invalidate,
  })

  const updateHypothesis = useMutation({
    mutationFn: ({
      incidentId,
      hypothesisId,
      status,
    }: {
      incidentId: string
      hypothesisId: string
      status: InvestigationHypothesis['status']
    }) => apiClient.updateHypothesisStatus(incidentId, hypothesisId, status),
    onSuccess: invalidate,
  })

  const toggleStep = useMutation({
    mutationFn: ({ incidentId, stepId }: { incidentId: string; stepId: string }) =>
      apiClient.toggleResolutionStep(incidentId, stepId),
    onSuccess: invalidate,
  })

  const resolveIncident = useMutation({
    mutationFn: (input: ResolveIncidentInput) => apiClient.resolveIncident(input),
    onSuccess: invalidate,
  })

  const deleteIncident = useMutation({
    mutationFn: (id: string) => apiClient.deleteIncident(id),
    onSuccess: invalidate,
  })

  const createPlaybook = useMutation({
    mutationFn: (input: Omit<Playbook, 'id' | 'lastUpdated' | 'linkedMemoryCount'>) =>
      apiClient.createPlaybook(input),
    onSuccess: invalidate,
  })

  const recordPlaybookOutcome = useMutation({
    mutationFn: ({
      playbookId,
      stepKey,
      outcome,
    }: {
      playbookId: string
      stepKey: string
      outcome: string
    }) => apiClient.recordPlaybookStepOutcome(playbookId, stepKey, outcome),
    onSuccess: invalidate,
  })

  const updateAlertStatus = useMutation({
    mutationFn: ({ alertId, status }: { alertId: string; status: AlertItem['status'] }) =>
      apiClient.updateAlertStatus(alertId, status),
    onSuccess: invalidate,
  })

  const toggleIntegration = useMutation({
    mutationFn: (integrationId: string) => apiClient.toggleIntegrationStatus(integrationId),
    onSuccess: invalidate,
  })

  const updateSettings = useMutation({
    mutationFn: (patch: Partial<AppSettings>) => apiClient.updateSettings(patch),
    onSuccess: invalidate,
  })

  const updateReportAction = useMutation({
    mutationFn: ({
      reportId,
      actionId,
      status,
    }: {
      reportId: string
      actionId: string
      status: 'Open' | 'In Progress' | 'Done'
    }) => apiClient.updateReportActionItem(reportId, actionId, status),
    onSuccess: invalidate,
  })

  const updatePostmortem = useMutation({
    mutationFn: ({
      reportId,
      patch,
    }: {
      reportId: string
      patch: Partial<Pick<PostmortemReport, 'summary' | 'rootCause' | 'customerImpact'>>
    }) => apiClient.updatePostmortem(reportId, patch),
    onSuccess: invalidate,
  })

  const updateDemoLab = useMutation({
    mutationFn: (patch: Partial<DemoLabState>) => apiClient.updateDemoLab(patch),
    onSuccess: invalidate,
  })

  const resetDemo = useMutation({
    mutationFn: () => apiClient.resetDemo(),
    onSuccess: invalidate,
  })

  return {
    createIncident,
    triggerScenario,
    updateIncident,
    runInvestigation,
    recordAttempt,
    addNote,
    updateHypothesis,
    toggleStep,
    resolveIncident,
    deleteIncident,
    createPlaybook,
    recordPlaybookOutcome,
    updateAlertStatus,
    toggleIntegration,
    updateSettings,
    updateReportAction,
    updatePostmortem,
    updateDemoLab,
    resetDemo,
  }
}
