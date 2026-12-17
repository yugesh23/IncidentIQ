import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  AlertTriangle,
  ArrowUpRight,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Clock,
  Database,
  Loader2,
  Play,
  RotateCcw,
  ShieldAlert,
  Sparkles,
  XCircle,
} from 'lucide-react'
import { toast } from 'sonner'
import { DemoLabNav } from '@/components/shared/DemoLabNav'
import { PageHeader } from '@/components/shared/PageHeader'
import { SeverityBadge, SimulatedBadge } from '@/components/shared/StatusBadges'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Select } from '@/components/ui/input'
import { Switch } from '@/components/ui/switch'
import { API_CONFIG } from '@/config/env'
import { useAuth } from '@/contexts/useAuth'
import { SIMULATOR_SCENARIOS } from '@/data/simulatorData'
import { useIncidentIQMutations, useIncidentIQState } from '@/hooks/useIncidentIQData'
import { cn, formatDateTime } from '@/lib/utils'
import type { Incident, MemoryRecord, RecalledMemoryItem } from '@/types/incident'

const COMPARISON_STORAGE_KEY = 'incidentiq_comparison_session_v2'

type SideStatus = 'idle' | 'creating' | 'investigating' | 'success' | 'error'

interface ComparisonSideState {
  status: SideStatus
  incident: Incident | null
  error: string | null
  completedAt: string | null
}

interface PersistedComparisonState {
  selectedSource: string
  useVariantSymptoms: boolean
  baseline: ComparisonSideState
  memoryAssisted: ComparisonSideState
}

interface ParsedMemoryText {
  title?: string
  confirmedRootCause?: string
  verifiedOutcome?: string
  successfulActions?: string[]
  failedAttempts?: string[]
  rawText?: string
}

const EMPTY_SIDE: ComparisonSideState = {
  status: 'idle',
  incident: null,
  error: null,
  completedAt: null,
}

function parseRecalledMemoryText(text: string): ParsedMemoryText {
  try {
    const parsed = JSON.parse(text) as Record<string, unknown>
    if (parsed && typeof parsed === 'object') {
      return {
        title: typeof parsed.title === 'string' ? parsed.title : undefined,
        confirmedRootCause:
          typeof parsed.confirmedRootCause === 'string' ? parsed.confirmedRootCause : undefined,
        verifiedOutcome:
          typeof parsed.verifiedOutcome === 'string' ? parsed.verifiedOutcome : undefined,
        successfulActions: Array.isArray(parsed.successfulActions)
          ? parsed.successfulActions.filter((v): v is string => typeof v === 'string')
          : undefined,
        failedAttempts: Array.isArray(parsed.failedAttempts)
          ? parsed.failedAttempts.filter((v): v is string => typeof v === 'string')
          : undefined,
      }
    }
  } catch {
    // Plain text memory item from Hindsight
  }
  return { rawText: text }
}

function formatDurationMs(durationMs?: number | null): string {
  if (durationMs == null || Number.isNaN(durationMs)) return 'Not recorded'
  if (durationMs < 1000) return `${durationMs} ms`
  return `${(durationMs / 1000).toFixed(2)}s (${durationMs} ms)`
}

function loadSessionComparison(): PersistedComparisonState | null {
  try {
    const raw = window.sessionStorage.getItem(COMPARISON_STORAGE_KEY)
    if (!raw) return null
    const parsed = JSON.parse(raw) as PersistedComparisonState
    if (!parsed || typeof parsed !== 'object') return null

    const normalizeSide = (side?: ComparisonSideState): ComparisonSideState => {
      if (!side) return EMPTY_SIDE
      if (side.status === 'creating' || side.status === 'investigating') {
        return {
          status: side.incident ? 'success' : 'idle',
          incident: side.incident ?? null,
          error: null,
          completedAt: side.completedAt ?? null,
        }
      }
      return side
    }

    return {
      selectedSource: parsed.selectedSource || SIMULATOR_SCENARIOS[0].id,
      useVariantSymptoms: Boolean(parsed.useVariantSymptoms),
      baseline: normalizeSide(parsed.baseline),
      memoryAssisted: normalizeSide(parsed.memoryAssisted),
    }
  } catch {
    return null
  }
}

export function ComparisonPage() {
  const { canOperate } = useAuth()
  const { data: state } = useIncidentIQState()
  const { triggerScenario, createIncident, runInvestigation } = useIncidentIQMutations()

  const initialPersisted = useMemo(() => loadSessionComparison(), [])

  const [selectedSource, setSelectedSource] = useState<string>(
    initialPersisted?.selectedSource ?? SIMULATOR_SCENARIOS[0].id,
  )
  const [useVariantSymptoms, setUseVariantSymptoms] = useState<boolean>(
    initialPersisted?.useVariantSymptoms ?? false,
  )
  const [baseline, setBaseline] = useState<ComparisonSideState>(
    initialPersisted?.baseline ?? EMPTY_SIDE,
  )
  const [memoryAssisted, setMemoryAssisted] = useState<ComparisonSideState>(
    initialPersisted?.memoryAssisted ?? EMPTY_SIDE,
  )
  const [showDetails, setShowDetails] = useState(false)

  useEffect(() => {
    try {
      const payload: PersistedComparisonState = {
        selectedSource,
        useVariantSymptoms,
        baseline,
        memoryAssisted,
      }
      window.sessionStorage.setItem(COMPARISON_STORAGE_KEY, JSON.stringify(payload))
    } catch {
      // Ignore storage quota errors
    }
  }, [selectedSource, useVariantSymptoms, baseline, memoryAssisted])

  const activeIncident = useMemo(
    () => state?.incidents.find((i) => i.id === selectedSource) ?? null,
    [state?.incidents, selectedSource],
  )

  const selectedScenario = useMemo(
    () => SIMULATOR_SCENARIOS.find((s) => s.id === selectedSource) ?? null,
    [selectedSource],
  )

  const fallbackScenario = useMemo(() => {
    if (selectedScenario) return selectedScenario
    if (activeIncident?.scenarioId) {
      return (
        SIMULATOR_SCENARIOS.find((s) => s.id === activeIncident.scenarioId) ??
        SIMULATOR_SCENARIOS[0]
      )
    }
    return (
      SIMULATOR_SCENARIOS.find((s) => s.serviceName === activeIncident?.serviceName) ??
      SIMULATOR_SCENARIOS[0]
    )
  }, [selectedScenario, activeIncident])

  const displayTitle = activeIncident
    ? `${activeIncident.id}: ${activeIncident.title}`
    : fallbackScenario.title
  const displayService = activeIncident ? activeIncident.serviceName : fallbackScenario.serviceName
  const displaySeverity = activeIncident ? activeIncident.severity : fallbackScenario.severity
  const displaySummary = activeIncident ? activeIncident.summary : fallbackScenario.description
  const displayLogs = useMemo(() => {
    if (activeIncident) {
      return activeIncident.logs.map((l) => l.message)
    }
    const sourceLogs = useVariantSymptoms
      ? fallbackScenario.variantLogs
      : fallbackScenario.baseLogs
    return sourceLogs.map((l) => l.message)
  }, [activeIncident, fallbackScenario, useVariantSymptoms])

  const isRunning =
    baseline.status === 'creating' ||
    baseline.status === 'investigating' ||
    memoryAssisted.status === 'creating' ||
    memoryAssisted.status === 'investigating'

  async function createFreshIncidentForRun(): Promise<Incident> {
    if (selectedScenario) {
      return triggerScenario.mutateAsync({
        scenarioId: selectedScenario.id,
        useVariantSymptoms,
      })
    }

    if (activeIncident) {
      const joinedLogs = activeIncident.logs
        .map((l) => l.message)
        .join('\n')
        .slice(0, 20000)

      return createIncident.mutateAsync({
        title: activeIncident.title,
        summary: activeIncident.summary,
        serviceName: activeIncident.serviceName,
        severity: activeIncident.severity,
        assignedResponder: activeIncident.assignedResponder,
        businessImpact: activeIncident.businessImpact,
        initialLogMessage: joinedLogs || undefined,
        scenarioId: activeIncident.scenarioId,
      })
    }

    return triggerScenario.mutateAsync({
      scenarioId: SIMULATOR_SCENARIOS[0].id,
      useVariantSymptoms,
    })
  }

  async function runSingleSide(mode: 'baseline' | 'memory'): Promise<Incident | null> {
    const memoryEnabled = mode === 'memory'
    const setSide = mode === 'baseline' ? setBaseline : setMemoryAssisted

    setSide({
      status: 'creating',
      incident: null,
      error: null,
      completedAt: null,
    })

    try {
      const freshIncident = await createFreshIncidentForRun()

      setSide({
        status: 'investigating',
        incident: freshIncident,
        error: null,
        completedAt: null,
      })

      const investigated = await runInvestigation.mutateAsync({
        id: freshIncident.id,
        memoryEnabled,
      })

      setSide({
        status: 'success',
        incident: investigated,
        error: null,
        completedAt: new Date().toISOString(),
      })

      return investigated
    } catch (err) {
      const message =
        err instanceof Error
          ? err.message
          : `Failed to execute ${memoryEnabled ? 'memory-assisted' : 'baseline'} investigation.`
      setSide((prev) => ({
        status: 'error',
        incident: prev.incident,
        error: message,
        completedAt: null,
      }))
      return null
    }
  }

  async function handleRunComparison() {
    if (isRunning) return

    const baselineOutcome = await runSingleSide('baseline')
    const memoryOutcome = await runSingleSide('memory')

    if (baselineOutcome && memoryOutcome) {
      toast.success('Memory ON vs OFF comparison completed on two separate fresh incidents')
    } else if (baselineOutcome || memoryOutcome) {
      toast.warning(
        'One comparison investigation failed. The completed side was preserved — you can retry the failed mode.',
      )
    } else {
      toast.error('Both comparison investigations failed. Review backend connectivity and retry.')
    }
  }

  async function handleRetrySide(mode: 'baseline' | 'memory') {
    if (isRunning) return
    const result = await runSingleSide(mode)
    if (result) {
      toast.success(
        `${mode === 'baseline' ? 'Baseline (Memory OFF)' : 'Memory-assisted (Memory ON)'} investigation completed`,
      )
    }
  }

  function handleResetComparison() {
    if (isRunning) return
    setBaseline(EMPTY_SIDE)
    setMemoryAssisted(EMPTY_SIDE)
    try {
      window.sessionStorage.removeItem(COMPARISON_STORAGE_KEY)
    } catch {
      // Ignore storage errors
    }
  }

  const baselineInc = baseline.incident
  const memoryInc = memoryAssisted.incident

  const memoryCitedIds = useMemo(() => {
    if (!memoryInc) return []
    return memoryInc.usedMemoryIds ?? (memoryInc.memoryAssisted ? memoryInc.relatedMemoryIds : [])
  }, [memoryInc])

  const memoryRecalledItems = useMemo(() => {
    if (!memoryInc) return []
    if (memoryInc.recalledMemories && memoryInc.recalledMemories.length > 0) {
      return memoryInc.recalledMemories
    }
    // Fallback for local records without recalledMemories payload
    return (memoryInc.relatedMemoryIds ?? [])
      .map((memId): RecalledMemoryItem | null => {
        const mem: MemoryRecord | undefined = state?.memories.find((m) => m.id === memId)
        if (!mem) return null
        return {
          memoryId: mem.id,
          sourceIncidentId: mem.incidentId,
          text: JSON.stringify({
            title: mem.title,
            confirmedRootCause: mem.confirmedRootCause,
            successfulActions: mem.successfulActions,
            failedAttempts: mem.failedAttempts,
            verifiedOutcome: mem.verifiedOutcome,
          }),
        }
      })
      .filter((item): item is RecalledMemoryItem => item !== null)
  }, [memoryInc, state])

  return (
    <div className="space-y-6">
      <PageHeader
        title="Memory Comparison"
        description="Execute identical synthetic incident inputs across two separate fresh incidents using the same AI model: stateless baseline (Memory OFF) versus Hindsight-assisted (Memory ON)."
        actions={
          <div className="flex items-center gap-2 flex-wrap">
            <DemoLabNav />
            <Select
              aria-label="Select incident or scenario to compare"
              value={selectedSource}
              onChange={(e) => setSelectedSource(e.target.value)}
              disabled={isRunning}
              className="w-full sm:w-64 h-9 text-xs"
            >
              <optgroup label="Simulator Scenarios">
                {SIMULATOR_SCENARIOS.map((sc) => (
                  <option key={sc.id} value={sc.id}>
                    {sc.title} ({sc.serviceName})
                  </option>
                ))}
              </optgroup>
              <optgroup label="Current Workspace Incidents">
                {(state?.incidents ?? []).map((inc) => (
                  <option key={inc.id} value={inc.id}>
                    {inc.id} — {inc.serviceName}
                  </option>
                ))}
              </optgroup>
            </Select>
            <Button
              onClick={handleRunComparison}
              disabled={isRunning || !canOperate}
              title={canOperate ? undefined : 'Responder or Admin role required to run investigations'}
              className="gap-1.5"
            >
              {isRunning ? (
                <>
                  <Loader2 className="h-3.5 w-3.5 animate-spin" /> Running Comparison...
                </>
              ) : (
                <>
                  <Play className="h-3.5 w-3.5" />{' '}
                  {baselineInc || memoryInc ? 'Re-run Comparison' : 'Run Comparison'}
                </>
              )}
            </Button>
            {(baseline.status !== 'idle' || memoryAssisted.status !== 'idle') && (
              <Button
                variant="outline"
                size="sm"
                onClick={handleResetComparison}
                disabled={isRunning}
                className="gap-1.5"
              >
                <RotateCcw className="h-3.5 w-3.5" /> Reset
              </Button>
            )}
          </div>
        }
      />

      {/* Shared Synthetic Input Blueprint */}
      <Card>
        <CardHeader className="pb-3">
          <div className="flex items-center justify-between flex-wrap gap-2">
            <div className="flex items-center gap-2 flex-wrap">
              <CardTitle className="text-base">{displayTitle}</CardTitle>
              <SeverityBadge severity={displaySeverity} compact />
              <SimulatedBadge label="Synthetic Incident Evidence" />
              <Badge variant={API_CONFIG.useLiveBackend ? 'success' : 'neutral'}>
                {API_CONFIG.useLiveBackend
                  ? 'Live FastAPI · Groq + Hindsight'
                  : 'Simulated Local Adapter'}
              </Badge>
            </div>
            <div className="flex items-center gap-3 flex-wrap">
              {selectedScenario && (
                <label className="flex items-center gap-2 text-xs text-[#566760]">
                  <Switch
                    checked={useVariantSymptoms}
                    onCheckedChange={setUseVariantSymptoms}
                    disabled={isRunning}
                    aria-label="Use modified symptom variant"
                  />
                  <span>Modified symptom variant</span>
                </label>
              )}
              <Button variant="ghost" size="sm" onClick={() => setShowDetails((p) => !p)}>
                {showDetails ? (
                  <>
                    <ChevronUp className="h-3.5 w-3.5" /> Hide Supporting Details
                  </>
                ) : (
                  <>
                    <ChevronDown className="h-3.5 w-3.5" /> Expand Supporting Details
                  </>
                )}
              </Button>
            </div>
          </div>
          <CardDescription>
            Both runs use identical synthetic inputs for{' '}
            <span className="font-mono text-[#182824]">{displayService}</span> on{' '}
            <strong>two separate fresh incidents</strong> so baseline analysis cannot contaminate
            memory-assisted reasoning. {displaySummary}
          </CardDescription>
        </CardHeader>
        <CardContent className="pt-2 space-y-2">
          <div className="text-[11px] font-medium uppercase tracking-wider text-[#566760]">
            Supplied Synthetic Log Telemetry
          </div>
          <div className="rounded-[8px] border border-[#DDE5E0] bg-[#F6F8F7] p-2.5 font-mono text-[11px] text-[#182824] space-y-1 overflow-x-auto">
            {displayLogs.length > 0 ? (
              displayLogs.map((msg, idx) => <div key={idx}>{msg}</div>)
            ) : (
              <div>No log messages attached to source incident.</div>
            )}
          </div>
        </CardContent>
      </Card>

      {/* Side-by-Side Comparison Panels */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <ComparisonResultCard
          title="Without Memory"
          badgeLabel="memoryEnabled = false"
          badgeVariant="neutral"
          memoryEnabled={false}
          sideState={baseline}
          recalledItems={[]}
          citedMemoryIds={[]}
          showDetails={showDetails}
          onRetry={() => handleRetrySide('baseline')}
          disabled={isRunning || !canOperate}
        />

        <ComparisonResultCard
          title="With Memory"
          badgeLabel="memoryEnabled = true"
          badgeVariant="default"
          memoryEnabled={true}
          sideState={memoryAssisted}
          recalledItems={memoryRecalledItems}
          citedMemoryIds={memoryCitedIds}
          showDetails={showDetails}
          onRetry={() => handleRetrySide('memory')}
          disabled={isRunning || !canOperate}
        />
      </div>

      {/* Honest Summary of Observed Memory Contribution */}
      <Card className="border-[#C6DDD1] bg-[#E3EFE9]/40">
        <CardContent className="p-4 sm:p-5 flex items-start gap-3 text-xs">
          <Sparkles className="h-4 w-4 text-[#356859] shrink-0 mt-0.5" />
          <div className="space-y-2 flex-1 min-w-0">
            <div className="flex items-center justify-between gap-2 flex-wrap">
              <div className="font-semibold text-[#182824] text-sm">
                What the Retrieved Memory Contributed
              </div>
              <SimulatedBadge label="Synthetic Incident Evidence · Observed Execution Only" />
            </div>

            {baselineInc && memoryInc ? (
              <div className="space-y-2 text-[#182824]">
                <p className="text-[#566760] leading-relaxed">
                  Compared fresh baseline incident{' '}
                  <Link
                    to={`/app/investigate/${baselineInc.id}`}
                    className="font-mono font-semibold text-[#356859] hover:underline"
                  >
                    {baselineInc.id}
                  </Link>{' '}
                  (<span className="font-mono">memoryEnabled=false</span>,{' '}
                  {formatDurationMs(baselineInc.investigationDurationMs)}) against fresh
                  memory-assisted incident{' '}
                  <Link
                    to={`/app/investigate/${memoryInc.id}`}
                    className="font-mono font-semibold text-[#356859] hover:underline"
                  >
                    {memoryInc.id}
                  </Link>{' '}
                  (<span className="font-mono">memoryEnabled=true</span>,{' '}
                  {formatDurationMs(memoryInc.investigationDurationMs)}).
                </p>

                <div className="rounded-[8px] border border-[#C6DDD1] bg-white p-3 space-y-1.5">
                  <div className="font-semibold text-[#182824]">
                    Observed Memory Influence (Memory ON)
                  </div>
                  <p className="text-[#566760] leading-relaxed">
                    {memoryInc.memoryInfluence ||
                      'No memory influence summary was returned by the model.'}
                  </p>
                  <div className="flex flex-wrap gap-1.5 pt-1">
                    <Badge variant="neutral">
                      Recalled: {memoryRecalledItems.length} record(s)
                    </Badge>
                    <Badge variant={memoryCitedIds.length > 0 ? 'success' : 'neutral'}>
                      Cited by AI: {memoryCitedIds.length} ({memoryCitedIds.join(', ') || 'none'})
                    </Badge>
                    <Badge variant="neutral">
                      Hypotheses: {baselineInc.hypotheses.length} (OFF) vs{' '}
                      {memoryInc.hypotheses.length} (ON)
                    </Badge>
                    <Badge variant="neutral">
                      Recommendations: {baselineInc.recommendedSteps.length} (OFF) vs{' '}
                      {memoryInc.recommendedSteps.length} (ON)
                    </Badge>
                  </div>
                </div>

                <p className="text-[11px] text-[#566760]">
                  Note: Reported durations measure actual investigation API execution time only, not
                  production MTTR savings or accuracy benchmarks. All hypotheses remain unverified
                  until confirmed by an engineer.
                </p>
              </div>
            ) : (
              <p className="text-[#566760] leading-relaxed">
                Click <strong>Run Comparison</strong> above to create two separate fresh incidents
                from the same synthetic telemetry and compare the actual AI hypotheses,
                recommendations, recalled Hindsight experiences, memory influence, and measured
                execution durations side by side without fabricated metrics.
              </p>
            )}
          </div>
        </CardContent>
      </Card>
    </div>
  )
}

interface ComparisonResultCardProps {
  title: string
  badgeLabel: string
  badgeVariant: 'neutral' | 'default'
  memoryEnabled: boolean
  sideState: ComparisonSideState
  recalledItems: RecalledMemoryItem[]
  citedMemoryIds: string[]
  showDetails: boolean
  onRetry: () => void
  disabled: boolean
}

function ComparisonResultCard({
  title,
  badgeLabel,
  badgeVariant,
  memoryEnabled,
  sideState,
  recalledItems,
  citedMemoryIds,
  showDetails,
  onRetry,
  disabled,
}: ComparisonResultCardProps) {
  const inc = sideState.incident

  return (
    <Card className={cn(memoryEnabled && 'border-[#C6DDD1]')}>
      <CardHeader className={cn(memoryEnabled ? 'bg-[#E3EFE9]/65' : 'bg-[#F6F8F7]')}>
        <div className="flex items-center justify-between gap-2 flex-wrap">
          <CardTitle
            className={cn(
              'flex items-center gap-2',
              memoryEnabled ? 'text-[#356859]' : 'text-[#566760]',
            )}
          >
            {memoryEnabled ? (
              <Database className="h-4 w-4 shrink-0" />
            ) : (
              <XCircle className="h-4 w-4 shrink-0 text-[#566760]" />
            )}
            {title}
          </CardTitle>
          <Badge variant={badgeVariant} className="font-mono">
            {badgeLabel}
          </Badge>
        </div>
        {inc && (
          <div className="mt-2 flex items-center justify-between gap-2 flex-wrap text-[11px]">
            <div className="flex items-center gap-2 flex-wrap">
              <Link
                to={`/app/investigate/${inc.id}`}
                className="inline-flex items-center gap-1 font-mono font-semibold text-[#356859] hover:underline"
              >
                {inc.id} <ArrowUpRight className="h-3 w-3" />
              </Link>
              <SimulatedBadge label="Synthetic Incident Evidence" />
            </div>
            {sideState.completedAt && (
              <span className="text-[#566760]">
                Completed {formatDateTime(sideState.completedAt)}
              </span>
            )}
          </div>
        )}
      </CardHeader>

      <CardContent className="pt-5 space-y-4 text-xs">
        {(sideState.status === 'creating' || sideState.status === 'investigating') && (
          <div className="rounded-[8px] border border-[#DDE5E0] bg-[#F6F8F7] p-4 flex items-center gap-3">
            <Loader2 className="h-4 w-4 animate-spin text-[#356859] shrink-0" />
            <div>
              <div className="font-semibold text-[#182824]">
                {sideState.status === 'creating'
                  ? 'Creating fresh isolated incident...'
                  : memoryEnabled
                    ? 'Recalling Hindsight memories & analyzing with Groq...'
                    : 'Running baseline Groq investigation without memory...'}
              </div>
              <div className="text-[11px] text-[#566760] mt-0.5">
                {sideState.incident
                  ? `Isolated incident ${sideState.incident.id} created from identical synthetic input.`
                  : 'Preparing fresh database record so prior runs cannot contaminate results.'}
              </div>
            </div>
          </div>
        )}

        {sideState.status === 'error' && (
          <div className="rounded-[8px] border border-[#FECACA] bg-[#FEF2F2] p-3.5 space-y-2.5 text-[#B91C1C]">
            <div className="flex items-start gap-2">
              <AlertTriangle className="h-4 w-4 shrink-0 mt-0.5" />
              <div>
                <div className="font-semibold">Investigation failed</div>
                <p className="mt-0.5 text-[#7F1D1D]">{sideState.error}</p>
              </div>
            </div>
            <Button
              variant="outline"
              size="sm"
              onClick={onRetry}
              disabled={disabled}
              className="gap-1.5 bg-white"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              Retry {title}
            </Button>
          </div>
        )}

        {sideState.status === 'idle' && !inc && (
          <div className="rounded-[8px] border border-dashed border-[#DDE5E0] bg-[#F6F8F7]/60 p-4 space-y-2 text-[#566760]">
            <div className="font-semibold text-[#182824]">Ready to Run ({badgeLabel})</div>
            <p className="leading-relaxed">
              {memoryEnabled
                ? 'Creates a separate fresh incident, recalls verified Hindsight Cloud experiences, and feeds both logs and memories to Groq.'
                : 'Creates a fresh baseline incident and runs Groq solely on current synthetic telemetry with memory retrieval disabled.'}
            </p>
          </div>
        )}

        {inc && sideState.status !== 'creating' && sideState.status !== 'investigating' && (
          <>
            {/* Actual Measured Metrics */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div
                className={cn(
                  'rounded-[8px] border p-3',
                  memoryEnabled
                    ? 'border-[#C6DDD1] bg-[#E3EFE9]/40'
                    : 'border-[#DDE5E0] bg-[#F6F8F7]/50',
                )}
              >
                <div className="text-[#566760]">Historical Memories</div>
                <div
                  className={cn(
                    'mt-1 text-sm font-semibold',
                    memoryEnabled ? 'text-[#356859]' : 'text-[#182824]',
                  )}
                >
                  {memoryEnabled
                    ? `${recalledItems.length} recalled · ${citedMemoryIds.length} cited`
                    : '0 recalled (disabled)'}
                </div>
              </div>
              <div
                className={cn(
                  'rounded-[8px] border p-3',
                  memoryEnabled
                    ? 'border-[#C6DDD1] bg-[#E3EFE9]/40'
                    : 'border-[#DDE5E0] bg-[#F6F8F7]/50',
                )}
              >
                <div className="text-[#566760] flex items-center gap-1">
                  <Clock className="h-3 w-3" /> Investigation Duration
                </div>
                <div className="mt-1 text-sm font-semibold text-[#182824]">
                  {formatDurationMs(inc.investigationDurationMs)}
                </div>
                {memoryEnabled &&
                  inc.memoryRecallDurationMs != null &&
                  inc.aiReasoningDurationMs != null && (
                    <div className="mt-0.5 text-[11px] text-[#566760]">
                      Recall {inc.memoryRecallDurationMs} ms · AI {inc.aiReasoningDurationMs} ms
                    </div>
                  )}
              </div>
            </div>

            {/* Plain Language Summary */}
            {inc.plainLanguageSummary && (
              <div>
                <div className="font-semibold text-[#182824] mb-1">AI Investigation Summary</div>
                <p className="text-[#566760] leading-relaxed">{inc.plainLanguageSummary}</p>
              </div>
            )}

            {/* Memory Influence & Historical Experiences */}
            <div>
              <div className="font-semibold text-[#182824] mb-1.5">
                Memory Influence & Historical Experiences
              </div>
              {!memoryEnabled ? (
                <div className="rounded-[8px] border border-[#DDE5E0] bg-[#F6F8F7] p-2.5 text-[#566760]">
                  {inc.memoryInfluence ||
                    'Memory retrieval disabled (`memoryEnabled=false`). No historical experiences were supplied to the model.'}
                </div>
              ) : (
                <div className="space-y-2.5">
                  <div className="rounded-[8px] border border-[#C6DDD1] bg-[#E3EFE9]/45 p-2.5 text-[#182824]">
                    {inc.memoryInfluence || 'No historical memory influence recorded.'}
                  </div>
                  {recalledItems.length > 0 ? (
                    <div className="space-y-2">
                      {recalledItems.map((item, index) => {
                        const parsed = parseRecalledMemoryText(item.text)
                        const isCited = citedMemoryIds.includes(item.memoryId)
                        return (
                          <div
                            key={`${item.memoryId}-${index}`}
                            className="rounded-[8px] border border-[#DDE5E0] bg-white p-2.5 space-y-1"
                          >
                            <div className="flex items-center justify-between gap-2 flex-wrap">
                              <div className="flex items-center gap-1.5 flex-wrap">
                                <span className="font-mono font-semibold text-[#356859]">
                                  {item.memoryId}
                                </span>
                                {item.sourceIncidentId && (
                                  <span className="font-mono text-[11px] text-[#566760]">
                                    (from {item.sourceIncidentId})
                                  </span>
                                )}
                              </div>
                              <Badge variant={isCited ? 'success' : 'neutral'}>
                                {isCited ? 'Cited in Analysis' : 'Recalled'}
                              </Badge>
                            </div>
                            {parsed.title && (
                              <div className="font-medium text-[#182824]">{parsed.title}</div>
                            )}
                            {parsed.confirmedRootCause && (
                              <p className="text-[#566760]">
                                <strong>Prior Root Cause:</strong> {parsed.confirmedRootCause}
                              </p>
                            )}
                            {parsed.failedAttempts && parsed.failedAttempts.length > 0 && (
                              <p className="text-[#B91C1C]">
                                <strong>Prior Failed Attempt:</strong> {parsed.failedAttempts[0]}
                              </p>
                            )}
                            {parsed.successfulActions && parsed.successfulActions.length > 0 && (
                              <p className="text-[#15803D]">
                                <strong>Prior Verified Fix:</strong> {parsed.successfulActions[0]}
                              </p>
                            )}
                            {parsed.rawText && (
                              <p className="text-[#566760] whitespace-pre-wrap break-words">
                                {parsed.rawText}
                              </p>
                            )}
                          </div>
                        )
                      })}
                    </div>
                  ) : (
                    <p className="text-[#566760]">
                      No verified historical memory records matched this incident query.
                    </p>
                  )}
                </div>
              )}
            </div>

            {/* AI-Generated Hypotheses (Unverified) */}
            <div className="space-y-2">
              <div className="flex items-center justify-between gap-2 flex-wrap">
                <div className="font-semibold text-[#182824]">Root Cause Hypotheses</div>
                <Badge variant="warning">AI-Generated · Unverified</Badge>
              </div>
              {inc.hypotheses.length === 0 ? (
                <p className="text-[#566760]">No root cause hypotheses returned.</p>
              ) : (
                <div className="space-y-2">
                  {inc.hypotheses.map((hyp, idx) => (
                    <div
                      key={hyp.id}
                      className="rounded-[8px] border border-[#DDE5E0] bg-white p-2.5 space-y-1.5"
                    >
                      <div className="flex items-start justify-between gap-2 flex-wrap">
                        <div className="font-semibold text-[#182824]">
                          #{hyp.rank ?? idx + 1} {hyp.title}
                        </div>
                        <Badge variant="neutral">{hyp.confidenceLabel}</Badge>
                      </div>
                      <p className="text-[#566760] leading-relaxed">{hyp.reasoning}</p>
                      {showDetails && (
                        <div className="pt-1.5 border-t border-[#EEF2EF] space-y-1 text-[11px] text-[#566760]">
                          {hyp.supportingLogs.length > 0 && (
                            <div>
                              <strong className="text-[#182824]">Supporting Logs:</strong>{' '}
                              <span className="font-mono">
                                {hyp.supportingLogs.join(' | ')}
                              </span>
                            </div>
                          )}
                          {hyp.missingInformation.length > 0 && (
                            <div>
                              <strong className="text-[#182824]">Missing Evidence:</strong>{' '}
                              {hyp.missingInformation.join('; ')}
                            </div>
                          )}
                          {hyp.contradictoryEvidence.length > 0 && (
                            <div>
                              <strong className="text-[#182824]">Contradictory / Caveats:</strong>{' '}
                              {hyp.contradictoryEvidence.join('; ')}
                            </div>
                          )}
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Diagnostic Checks & Recommendations */}
            <div className="space-y-2">
              <div className="font-semibold text-[#182824]">
                Diagnostic Checks & Recommended Actions
              </div>
              {inc.diagnosticChecks.length > 0 && (
                <ul className="space-y-1 text-[#566760] rounded-[8px] border border-[#DDE5E0] bg-[#F6F8F7]/60 p-2.5">
                  {inc.diagnosticChecks.map((chk, idx) => (
                    <li key={idx}>• {chk}</li>
                  ))}
                </ul>
              )}
              {inc.recommendedSteps.length > 0 ? (
                <div className="space-y-1.5">
                  {inc.recommendedSteps.map((step) => (
                    <div
                      key={step.id}
                      className="rounded-[8px] border border-[#DDE5E0] bg-white p-2.5 space-y-1"
                    >
                      <div className="font-medium text-[#182824] flex items-start gap-1.5">
                        <CheckCircle2 className="h-3.5 w-3.5 text-[#356859] shrink-0 mt-0.5" />
                        <span>
                          {step.order}. {step.title}
                        </span>
                      </div>
                      <div className="font-mono text-[11px] text-[#566760] pl-5 break-words">
                        {step.commandOrProcedure}
                      </div>
                      <div className="text-[11px] text-[#B45309] pl-5 flex items-start gap-1">
                        <ShieldAlert className="h-3 w-3 shrink-0 mt-0.5" />
                        <span>{step.safetyNote}</span>
                      </div>
                      {showDetails && step.risks && step.risks.length > 0 && (
                        <div className="text-[11px] text-[#566760] pl-5">
                          <strong>Risks:</strong> {step.risks.join('; ')}
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-[#566760]">No diagnostic recommendations returned.</p>
              )}
            </div>

            {/* Verified Root Cause vs AI Hypotheses */}
            <div className="border-t border-[#EEF2EF] pt-3 space-y-1.5">
              <div className="flex items-center justify-between gap-2 flex-wrap">
                <div className="font-semibold text-[#182824]">Verified Root Cause</div>
                <Badge variant={inc.confirmedRootCause ? 'success' : 'neutral'}>
                  {inc.confirmedRootCause ? 'Human Verified' : 'Awaiting Verification'}
                </Badge>
              </div>
              <p className="text-[#566760]">
                {inc.confirmedRootCause
                  ? inc.confirmedRootCause
                  : 'No verified root cause confirmed yet. AI hypotheses above must be validated by an engineer before retaining to Hindsight.'}
              </p>
              <div className="pt-1 flex items-center gap-3 flex-wrap">
                <Link
                  to={`/app/investigate/${inc.id}`}
                  className="inline-flex items-center gap-1 font-medium text-[#356859] hover:underline"
                >
                  Inspect in AI Investigator <ArrowUpRight className="h-3 w-3" />
                </Link>
                {memoryEnabled && (
                  <Link
                    to="/app/memory"
                    className="inline-flex items-center gap-1 font-medium text-[#356859] hover:underline"
                  >
                    Open Memory Explorer <ArrowUpRight className="h-3 w-3" />
                  </Link>
                )}
              </div>
            </div>
          </>
        )}
      </CardContent>
    </Card>
  )
}
