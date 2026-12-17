import { useMemo, useRef, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import {
  AlertTriangle,
  BrainCircuit,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Database,
  FileSearch,
  Play,
  PlusCircle,
  Radio,
  RefreshCw,
  ShieldAlert,
  X,
  XCircle,
} from 'lucide-react'
import { toast } from 'sonner'
import { PageHeader } from '@/components/shared/PageHeader'
import { SeverityBadge, SimulatedBadge, StatusBadge } from '@/components/shared/StatusBadges'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Input, Select, Textarea } from '@/components/ui/input'
import { ErrorState, PageLoadingSkeleton } from '@/components/ui/states'
import { Progress, Switch } from '@/components/ui/switch'
import { API_CONFIG } from '@/config/env'
import { useAuth } from '@/contexts/useAuth'
import { useIncidentIQMutations, useIncidentIQState } from '@/hooks/useIncidentIQData'
import { formatDateTime } from '@/lib/utils'
import type { Incident } from '@/types/incident'

function buildPlainLanguageSummary(incident: Incident): string {
  const joinedLogs = incident.logs.map((l) => l.message.toLowerCase()).join(' ')
  if (joinedLogs.includes('hikaripool') || joinedLogs.includes('pgbouncer')) {
    return `The ${incident.serviceName} cannot obtain a database connection because active connections are held open longer than expected.`
  }
  if (joinedLogs.includes('psp-primary') || joinedLogs.includes('tls handshake')) {
    return `The ${incident.serviceName} is waiting too long on TLS handshakes with the primary external payment processor, backing up worker threads.`
  }
  if (joinedLogs.includes('evicted_keys') || joinedLogs.includes('clusterdown') || joinedLogs.includes('redis')) {
    return `The ${incident.serviceName} cache is dropping or failing session lookups, forcing extra read traffic onto downstream databases.`
  }
  if (joinedLogs.includes('oomkilled') || joinedLogs.includes('heap')) {
    return `The ${incident.serviceName} ran out of container memory while buffering large incoming payloads.`
  }
  if (joinedLogs.includes('eai_again') || joinedLogs.includes('coredns')) {
    return `Services cannot resolve internal or external hostnames quickly because cluster DNS resolvers are overloaded.`
  }
  if (joinedLogs.includes('429')) {
    return `A surge of repeated client retries triggered edge rate limits on ${incident.serviceName}.`
  }
  return `The ${incident.serviceName} is experiencing elevated latency and error rates that indicate an active service degradation.`
}

export function InvestigatePage() {
  const { id } = useParams<{ id: string }>()
  const navigate = useNavigate()
  const { canOperate } = useAuth()
  const { data: state, isLoading, isError, refetch } = useIncidentIQState()
  const {
    runInvestigation,
    recordAttempt,
    updateHypothesis,
    toggleStep,
    resolveIncident,
  } = useIncidentIQMutations()

  const evidenceRef = useRef<HTMLDivElement>(null)
  const [showRawLogs, setShowRawLogs] = useState(false)
  const [memoryEnabledOverride, setMemoryEnabledOverride] = useState<boolean | null>(null)
  const [streamingStage, setStreamingStage] = useState<number | null>(null)
  const [attemptInput, setAttemptInput] = useState('')
  const [verifiedCauseInput, setVerifiedCauseInput] = useState('')
  const [verificationSummary, setVerificationSummary] = useState('')

  const incident = useMemo(() => {
    if (!state) return undefined
    return state.incidents.find((i) => i.id === id) ?? state.incidents[0]
  }, [state, id])

  const memoryEnabled =
    memoryEnabledOverride ??
    incident?.investigationMemoryEnabled ??
    state?.settings.autoRecallEnabled ??
    true

  const recalledMemories = useMemo(() => {
    if (!state || !incident || !memoryEnabled) return []
    return state.memories.filter(
      (m) =>
        incident.relatedMemoryIds.includes(m.id) || m.serviceName === incident.serviceName,
    )
  }, [state, incident, memoryEnabled])

  const stageState = useMemo(() => {
    if (!incident) return { currentStage: 1, pct: 25 }
    if (incident.status === 'Resolved') return { currentStage: 4, pct: 100 }
    if (streamingStage !== null) return { currentStage: streamingStage, pct: streamingStage * 20 }

    const hasEvidence = incident.logs.length > 0
    const hasRun = (incident.investigationRunCount ?? 0) > 0 || incident.status !== 'Detected'
    const hasApprovedHyp = incident.hypotheses.some((h) => h.status === 'approved')
    const hasStartedMitigation =
      incident.recommendedSteps.some((s) => s.completed) ||
      incident.status === 'Mitigating' ||
      incident.status === 'Monitoring' ||
      hasApprovedHyp

    if (hasStartedMitigation) return { currentStage: 4, pct: 75 } // Never 100% until verified
    if (hasRun && incident.hypotheses.length > 0) return { currentStage: 3, pct: 60 }
    if (hasEvidence) return { currentStage: 2, pct: 40 }
    return { currentStage: 1, pct: 20 }
  }, [incident, streamingStage])

  const rankedHypotheses = useMemo(() => {
    if (!incident) return []
    const weight = { 'High plausibility': 1, 'Moderate plausibility': 2, 'Low plausibility': 3 }
    return [...incident.hypotheses].sort(
      (a, b) => (a.rank ?? weight[a.confidenceLabel]) - (b.rank ?? weight[b.confidenceLabel]),
    )
  }, [incident])

  if (isLoading) {
    return <PageLoadingSkeleton />
  }

  if (isError || !state) {
    return (
      <ErrorState
        description="Unable to load AI Investigator session."
        action={
          <Button variant="outline" size="sm" onClick={() => refetch()}>
            Retry
          </Button>
        }
      />
    )
  }

  if (!incident) {
    return <div className="p-8 text-sm text-[#566760]">No incidents available to investigate.</div>
  }

  const fourStages = [
    { num: 1, label: 'Collect Evidence' },
    { num: 2, label: 'Recall Experience' },
    { num: 3, label: 'Generate Recommendations' },
    { num: 4, label: 'Verify Resolution' },
  ]

  const topRecommendation =
    incident.recommendedSteps.find((s) => !s.completed) ?? incident.recommendedSteps[0]
  const plainSummary = buildPlainLanguageSummary(incident)
  const anyHypothesisApproved = incident.hypotheses.some((h) => h.status === 'approved')

  const handleRunInvestigation = async (nextMemoryEnabled = memoryEnabled) => {
    setStreamingStage(1)
    setTimeout(() => setStreamingStage(2), 110)
    setTimeout(() => setStreamingStage(3), 220)
    await runInvestigation.mutateAsync({
      id: incident.id,
      memoryEnabled: nextMemoryEnabled,
    })
    setStreamingStage(null)
    toast.success(
      `Investigation pass completed (${nextMemoryEnabled ? 'Memory Enabled' : 'Memory Disabled'}).`,
    )
  }

  const handleToggleMemory = async (checked: boolean) => {
    setMemoryEnabledOverride(checked)
    await runInvestigation.mutateAsync({
      id: incident.id,
      memoryEnabled: checked,
    })
    toast.info(
      checked
        ? 'Persistent memory enabled for this investigation.'
        : 'Persistent memory disabled — running stateless analysis.',
    )
  }

  const handleRecordAttempt = async () => {
    if (!attemptInput.trim()) return
    await recordAttempt.mutateAsync({
      id: incident.id,
      attempt: attemptInput.trim(),
      actor: incident.assignedResponder,
    })
    setAttemptInput('')
    toast.success('Troubleshooting attempt recorded.')
  }

  const handleVerifyAndSave = async (retainToMemory: boolean) => {
    const approvedHyp = incident.hypotheses.find((h) => h.status === 'approved')
    const rootCause = verifiedCauseInput.trim() || approvedHyp?.title || ''
    const notes =
      verificationSummary.trim() ||
      'Engineer verified recovery telemetry and approved resolution.'

    if (!rootCause) {
      toast.error('Approve a hypothesis or enter a confirmed root cause before verifying.')
      return
    }

    const res = await resolveIncident.mutateAsync({
      incidentId: incident.id,
      confirmedRootCause: rootCause,
      resolutionNotes: notes,
      successfulActions: incident.recommendedSteps
        .filter((s) => s.completed)
        .map((s) => s.title),
      failedAttempts: incident.failedAttempts,
      retainToMemory,
      generatePostmortem: true,
    })

    toast.success(
      res.createdMemory
        ? `Recovery verified & retained as ${res.createdMemory.id}`
        : 'Resolution verified and saved.',
    )
    navigate(`/app/incidents/${incident.id}`)
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title={`AI Investigator: ${incident.id}`}
        description={incident.title}
        badge={
          <div className="flex items-center gap-1.5 flex-wrap">
            <SeverityBadge severity={incident.severity} compact />
            <StatusBadge status={incident.status} />
            <SimulatedBadge
              label={
                API_CONFIG.useLiveBackend
                  ? 'Groq AI + Synthetic Telemetry · No Live Commands'
                  : 'Simulated Analysis · No Live Commands'
              }
            />
          </div>
        }
        actions={
          <>
            <Select
              aria-label="Switch incident to investigate"
              value={incident.id}
              onChange={(e) => {
                setMemoryEnabledOverride(null)
                navigate(`/app/investigate/${e.target.value}`)
              }}
              className="w-40 h-8 text-xs font-mono"
            >
              {state.incidents.map((inc) => (
                <option key={inc.id} value={inc.id}>
                  {inc.id} ({inc.severity})
                </option>
              ))}
            </Select>
            <Button variant="outline" size="sm" asChild>
              <Link to={`/app/incidents/${incident.id}`}>Incident Detail</Link>
            </Button>
          </>
        }
      />

      {/* Epistemic Distinction Legend */}
      <div className="flex flex-wrap items-center gap-3 rounded-[10px] border border-[#DDE5E0] bg-white px-4 py-2.5 text-xs">
        <span className="font-semibold text-[#182824]">Evidence Distinction:</span>
        <Badge variant="info">Observed Fact (Telemetry / Logs)</Badge>
        <Badge variant="default">Historical Memory (Verified Past)</Badge>
        <Badge variant="warning">AI Hypothesis (Unverified — Requires Human Approval)</Badge>
      </div>

      {/* 4-Stage Workflow & Controls */}
      <Card>
        <CardContent className="p-4 sm:p-5 space-y-4">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2">
              <Button
                size="sm"
                onClick={() => handleRunInvestigation(memoryEnabled)}
                disabled={!canOperate || runInvestigation.isPending || streamingStage !== null}
                title={canOperate ? undefined : 'Responder or Admin role required'}
              >
                {(incident.investigationRunCount ?? 0) > 0 ? (
                  <>
                    <RefreshCw className="h-3.5 w-3.5" /> Run Again
                  </>
                ) : (
                  <>
                    <Play className="h-3.5 w-3.5" /> Start Investigation
                  </>
                )}
              </Button>
              <Button
                size="sm"
                variant="outline"
                onClick={() => {
                  setShowRawLogs(true)
                  evidenceRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' })
                }}
              >
                <FileSearch className="h-3.5 w-3.5" /> Review Evidence
              </Button>
              <label className="inline-flex items-center gap-2 rounded-[8px] border border-[#DDE5E0] bg-[#F6F8F7] px-3 py-1.5 text-xs font-medium text-[#182824] cursor-pointer">
                <Switch
                  checked={memoryEnabled}
                  onCheckedChange={handleToggleMemory}
                  aria-label="Enable or disable memory"
                />
                <span>{memoryEnabled ? 'Memory Enabled' : 'Memory Disabled'}</span>
              </label>
            </div>

            <div className="text-xs text-[#566760]">
              {incident.status === 'Resolved' ? (
                <span className="font-semibold text-[#15803D]">
                  100% — Recovery Verified by Engineer
                </span>
              ) : (
                <span>
                  Stage {stageState.currentStage} of 4 ·{' '}
                  <strong className="text-[#B45309]">Awaiting Human Verification</strong> (
                  {stageState.pct}%)
                </span>
              )}
            </div>
          </div>

          <Progress value={stageState.pct} />

          <div className="grid grid-cols-2 lg:grid-cols-4 gap-2.5">
            {fourStages.map((st) => {
              const isDone =
                incident.status === 'Resolved' || st.num < stageState.currentStage
              const isActive =
                incident.status !== 'Resolved' && st.num === stageState.currentStage
              return (
                <div
                  key={st.num}
                  className={`rounded-[8px] border px-3 py-2 text-xs transition-colors duration-150 ${
                    isActive
                      ? 'border-[#356859] bg-[#E3EFE9] text-[#356859]'
                      : isDone
                        ? 'border-[#BBF7D0] bg-[#F0FDF4] text-[#15803D]'
                        : 'border-[#DDE5E0] bg-white text-[#566760]'
                  }`}
                >
                  <div className="font-mono text-[10px] font-semibold">STAGE 0{st.num}</div>
                  <div className="font-semibold mt-0.5">{st.label}</div>
                </div>
              )
            })}
          </div>
        </CardContent>
      </Card>

      {/* Two-Column Investigation Workspace */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* MAIN COLUMN */}
        <div className="lg:col-span-7 space-y-5">
          {/* Prominent Recommended Action Panel + Risks */}
          {topRecommendation && incident.status !== 'Resolved' && (
            <Card className="border-[#C6DDD1] bg-[#E3EFE9]/45">
              <CardHeader className="pb-3 border-[#C6DDD1]">
                <div className="flex items-center justify-between gap-2">
                  <CardTitle className="flex items-center gap-2 text-[#356859]">
                    <BrainCircuit className="h-4 w-4" /> Recommended Next Action
                  </CardTitle>
                  <Badge variant="warning">Requires Engineer Approval</Badge>
                </div>
              </CardHeader>
              <CardContent className="pt-4 space-y-3 text-xs">
                <div className="text-sm font-semibold text-[#182824]">
                  {topRecommendation.title}
                </div>
                <p className="text-[#566760]">{topRecommendation.safetyNote}</p>

                {topRecommendation.risks && topRecommendation.risks.length > 0 && (
                  <div className="rounded-[8px] border border-[#FDE68A] bg-[#FFFBEB] p-2.5 text-[#B45309] space-y-1">
                    <div className="font-semibold flex items-center gap-1">
                      <AlertTriangle className="h-3.5 w-3.5" /> Associated Risks
                    </div>
                    {topRecommendation.risks.map((r, i) => (
                      <p key={i}>• {r}</p>
                    ))}
                  </div>
                )}

                <div className="flex flex-wrap items-center gap-2 pt-1">
                  <Button
                    size="sm"
                    variant={topRecommendation.completed ? 'secondary' : 'default'}
                    onClick={() => {
                      toggleStep.mutate({
                        incidentId: incident.id,
                        stepId: topRecommendation.id,
                      })
                      toast.success('Updated step status.')
                    }}
                  >
                    <CheckCircle2 className="h-3.5 w-3.5" />
                    {topRecommendation.completed ? 'Marked Executed' : 'Mark Step Verified'}
                  </Button>
                  <button
                    type="button"
                    onClick={() => setShowRawLogs((p) => !p)}
                    className="text-xs font-medium text-[#356859] hover:underline cursor-pointer"
                  >
                    {showRawLogs ? 'Hide procedure & raw logs' : 'Inspect procedure & raw logs →'}
                  </button>
                </div>

                {showRawLogs && (
                  <div className="rounded-[8px] border border-[#DDE5E0] bg-white p-2.5 font-mono text-[11px] text-[#182824]">
                    {topRecommendation.commandOrProcedure}
                  </div>
                )}
              </CardContent>
            </Card>
          )}

          {/* Plain-Language Summary + Observed Technical Evidence + Expandable Raw Logs */}
          <Card ref={evidenceRef}>
            <CardHeader>
              <div className="flex items-center justify-between gap-2 flex-wrap">
                <div className="flex items-center gap-2">
                  <CardTitle>Plain-Language Summary &amp; Observed Evidence</CardTitle>
                  <Badge variant="info">Observed Fact</Badge>
                </div>
                <Button variant="ghost" size="sm" onClick={() => setShowRawLogs((p) => !p)}>
                  {showRawLogs ? (
                    <>
                      <ChevronUp className="h-3.5 w-3.5" /> Hide Raw Logs
                    </>
                  ) : (
                    <>
                      <ChevronDown className="h-3.5 w-3.5" /> Expand Raw Logs ({incident.logs.length})
                    </>
                  )}
                </Button>
              </div>
              <CardDescription>
                Human-readable diagnosis paired with verifiable telemetry from{' '}
                <span className="font-mono">{incident.serviceName}</span>
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4 text-xs">
              <div className="rounded-[8px] border border-[#DDE5E0] bg-[#F6F8F7] p-3.5 space-y-1.5">
                <div className="font-semibold text-[#182824] text-sm">{plainSummary}</div>
                <p className="text-[#566760]">
                  <strong>Business Impact:</strong> {incident.businessImpact}
                </p>
              </div>

              {incident.diagnosticChecks.length > 0 && (
                <div>
                  <div className="font-semibold uppercase tracking-wider text-[#566760] mb-1.5">
                    Observed Technical Findings
                  </div>
                  <ul className="space-y-1 text-[#182824]">
                    {incident.diagnosticChecks.map((chk, i) => (
                      <li key={i}>• {chk}</li>
                    ))}
                  </ul>
                </div>
              )}

              {showRawLogs && (
                <div className="space-y-2 pt-2 border-t border-[#EEF2EF]">
                  <div className="font-semibold uppercase tracking-wider text-[#566760]">
                    Raw Technical Logs ({incident.logs.length})
                  </div>
                  {incident.logs.map((log) => (
                    <div
                      key={log.id}
                      className="rounded-[8px] border border-[#DDE5E0] bg-[#F6F8F7] p-3 font-mono text-[11px]"
                    >
                      <div className="text-[#566760] mb-1">
                        <strong className="text-[#B91C1C]">[{log.level}]</strong> {log.source}
                        {log.traceId ? ` · trace_id=${log.traceId}` : ''}
                      </div>
                      <div className="text-[#182824] break-words">{log.message}</div>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>

          {/* Ranked Root-Cause Hypotheses */}
          <Card>
            <CardHeader>
              <div className="flex items-center justify-between gap-2">
                <div>
                  <CardTitle>Ranked Root-Cause Hypotheses</CardTitle>
                  <CardDescription>
                    Ranked candidate explanations — never treated as confirmed facts without
                    approval
                  </CardDescription>
                </div>
                <Badge variant="warning">AI Hypothesis · Unverified</Badge>
              </div>
            </CardHeader>
            <CardContent className="space-y-3">
              {rankedHypotheses.length === 0 ? (
                <p className="text-xs text-[#566760]">
                  {incident.confirmedRootCause
                    ? `Confirmed Root Cause: ${incident.confirmedRootCause}`
                    : 'No unverified hypotheses pending.'}
                </p>
              ) : (
                rankedHypotheses.map((hyp, idx) => (
                  <div
                    key={hyp.id}
                    className="rounded-[8px] border border-[#DDE5E0] p-4 space-y-2.5 text-xs"
                  >
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="font-mono text-[11px] font-semibold text-[#356859] bg-[#E3EFE9] px-1.5 py-0.5 rounded">
                            Rank #{hyp.rank ?? idx + 1}
                          </span>
                          <span className="text-sm font-semibold text-[#182824]">{hyp.title}</span>
                        </div>
                        <div className="text-[#566760] mt-1">
                          {hyp.confidenceLabel} ·{' '}
                          <span className="font-semibold">
                            {hyp.status === 'unverified'
                              ? 'Unverified Hypothesis'
                              : hyp.status === 'approved'
                                ? 'Engineer Approved'
                                : 'Rejected'}
                          </span>
                        </div>
                      </div>
                      <div className="flex items-center gap-1.5 shrink-0">
                        <Button
                          size="sm"
                          variant={hyp.status === 'approved' ? 'default' : 'outline'}
                          onClick={() => {
                            updateHypothesis.mutate({
                              incidentId: incident.id,
                              hypothesisId: hyp.id,
                              status: 'approved',
                            })
                            toast.success('Hypothesis approved by engineer.')
                          }}
                        >
                          <Check className="h-3.5 w-3.5" /> Approve
                        </Button>
                        <Button
                          size="sm"
                          variant={hyp.status === 'rejected' ? 'destructive' : 'outline'}
                          onClick={() => {
                            updateHypothesis.mutate({
                              incidentId: incident.id,
                              hypothesisId: hyp.id,
                              status: 'rejected',
                            })
                            toast.info('Hypothesis rejected.')
                          }}
                        >
                          <X className="h-3.5 w-3.5" /> Reject
                        </Button>
                      </div>
                    </div>

                    <p className="text-[#566760] leading-relaxed">{hyp.reasoning}</p>

                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                      <div className="rounded-[8px] bg-[#E0F2FE]/55 border border-[#BAE6FD] p-2.5 text-[#0369A1]">
                        <div className="font-semibold mb-1">Supporting Evidence</div>
                        {hyp.supportingLogs.slice(0, 2).map((s, i) => (
                          <p key={i} className="truncate font-mono text-[10.5px]">
                            • {s}
                          </p>
                        ))}
                      </div>
                      <div className="rounded-[8px] bg-[#FFFBEB] border border-[#FDE68A] p-2.5 text-[#B45309]">
                        <div className="font-semibold mb-1">Missing Information</div>
                        {hyp.missingInformation.map((m, i) => (
                          <p key={i}>• {m}</p>
                        ))}
                      </div>
                      <div className="rounded-[8px] bg-[#F6F8F7] border border-[#DDE5E0] p-2.5 text-[#566760]">
                        <div className="font-semibold text-[#182824] mb-1">
                          Contradictory Evidence
                        </div>
                        {hyp.contradictoryEvidence.map((c, i) => (
                          <p key={i}>• {c}</p>
                        ))}
                      </div>
                    </div>
                  </div>
                ))
              )}
            </CardContent>
          </Card>

          {/* Recommendations List + Attempt Recording */}
          <Card>
            <CardHeader>
              <CardTitle>Recommended Steps &amp; Troubleshooting Attempt Log</CardTitle>
              <CardDescription>
                Check off verified actions or record attempts that did not resolve the outage
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4 text-xs">
              <div className="space-y-2.5">
                {incident.recommendedSteps.map((step) => (
                  <label
                    key={step.id}
                    className="flex items-start gap-2.5 rounded-[8px] border border-[#DDE5E0] p-3 cursor-pointer hover:bg-[#F6F8F7]"
                  >
                    <input
                      type="checkbox"
                      checked={step.completed}
                      onChange={() =>
                        toggleStep.mutate({ incidentId: incident.id, stepId: step.id })
                      }
                      className="mt-0.5"
                    />
                    <div className="space-y-1">
                      <div className="font-semibold text-[#182824]">{step.title}</div>
                      <div className="text-[#566760]">{step.safetyNote}</div>
                      {step.risks && step.risks.length > 0 && (
                        <div className="text-[11px] text-[#B45309]">
                          <strong>Risk:</strong> {step.risks[0]}
                        </div>
                      )}
                    </div>
                  </label>
                ))}
              </div>

              <div className="border-t border-[#EEF2EF] pt-3 space-y-2">
                <label className="font-semibold text-[#182824] block">
                  Record Troubleshooting Attempt
                </label>
                <div className="flex gap-2">
                  <Input
                    value={attemptInput}
                    onChange={(e) => setAttemptInput(e.target.value)}
                    placeholder="e.g. Restarted payment pods — threads saturated again after 90s"
                    className="text-xs"
                  />
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={handleRecordAttempt}
                    disabled={!canOperate || recordAttempt.isPending}
                  >
                    <PlusCircle className="h-3.5 w-3.5" /> Record Attempt
                  </Button>
                </div>
                {incident.failedAttempts.length > 0 && (
                  <div className="space-y-1 pt-1">
                    {incident.failedAttempts.map((fa, idx) => (
                      <div
                        key={idx}
                        className="rounded-[6px] border border-[#FECACA] bg-[#FEF2F2] px-2.5 py-1.5 text-[#B91C1C]"
                      >
                        <strong>Recorded Attempt:</strong> {fa}
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </CardContent>
          </Card>
        </div>

        {/* RIGHT COLUMN */}
        <div className="lg:col-span-5 space-y-5">
          {/* Streaming-Ready Investigation Activity Timeline */}
          <Card>
            <CardHeader className="pb-3">
              <div className="flex items-center justify-between">
                <CardTitle className="flex items-center gap-2">
                  <Radio className="h-3.5 w-3.5 text-[#356859]" /> Investigation Activity Stream
                </CardTitle>
                <Badge variant="neutral">WebSocket Ready</Badge>
              </div>
              <CardDescription>
                {API_CONFIG.useLiveBackend
                  ? 'Investigation checkpoints recorded by the FastAPI backend'
                  : 'Live investigation checkpoints (simulated locally; WebSocket-ready for FastAPI)'}
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-2.5 max-h-52 overflow-y-auto text-xs">
              {incident.timeline.slice(-5).reverse().map((ev) => (
                <div key={ev.id} className="flex items-start gap-2.5">
                  <span className="mt-1.5 h-1.5 w-1.5 rounded-full bg-[#356859] shrink-0" />
                  <div>
                    <p className="text-[#182824]">{ev.summary}</p>
                    <p className="text-[11px] text-[#566760]">
                      {ev.actor} · {formatDateTime(ev.timestamp)}
                    </p>
                  </div>
                </div>
              ))}
            </CardContent>
          </Card>

          {/* Historical Incident Matches */}
          <Card>
            <CardHeader>
              <div className="flex items-center justify-between">
                <CardTitle className="flex items-center gap-2">
                  <Database className="h-4 w-4 text-[#356859]" />
                  {memoryEnabled ? 'Historical Incident Matches' : 'Memory Recall Disabled'}
                </CardTitle>
                <Badge variant="default">Historical Memory</Badge>
              </div>
              <CardDescription>
                {memoryEnabled
                  ? 'Previously verified solutions & failed attempts from similar incidents'
                  : 'Enable persistent memory to surface matching historical cases'}
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-3 text-xs">
              {!memoryEnabled ? (
                <div className="rounded-[8px] border border-[#DDE5E0] bg-[#F6F8F7] p-4 text-[#566760]">
                  Stateless mode active. Toggle Memory Enabled above to compare recalled matches.
                </div>
              ) : recalledMemories.length === 0 ? (
                <p className="text-[#566760]">No historical memories matched this service yet.</p>
              ) : (
                recalledMemories.map((mem) => (
                  <div
                    key={mem.id}
                    className="rounded-[8px] border border-[#DDE5E0] bg-[#F6F8F7] p-3.5 space-y-2.5"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <Link
                        to={`/app/memory?highlight=${mem.id}`}
                        className="font-mono font-semibold text-[#356859] hover:underline"
                      >
                        {mem.id} · Source {mem.incidentId}
                      </Link>
                      <Badge variant="default">{mem.relevanceExampleLabel}</Badge>
                    </div>
                    <div className="font-semibold text-[#182824]">{mem.title}</div>

                    <div className="rounded-[6px] border border-[#BBF7D0] bg-[#F0FDF4] p-2 text-[#15803D]">
                      <strong>Previously Successful Solution:</strong>{' '}
                      {mem.successfulActions[0] ?? mem.verifiedOutcome}
                    </div>

                    {mem.failedAttempts.length > 0 && (
                      <div className="rounded-[6px] border border-[#FECACA] bg-[#FEF2F2] p-2 text-[#B91C1C] flex items-start gap-1.5">
                        <XCircle className="h-3.5 w-3.5 shrink-0 mt-0.5" />
                        <span>
                          <strong>Previously Failed Attempt:</strong> {mem.failedAttempts[0]}
                        </span>
                      </div>
                    )}
                  </div>
                ))
              )}
            </CardContent>
          </Card>

          {/* Recovery Verification & Verified Learning Retention */}
          <Card className="border-[#C6DDD1]">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <ShieldAlert className="h-4 w-4 text-[#356859]" />
                Verify Recovery &amp; Retain Learning
              </CardTitle>
              <CardDescription>
                Human confirmation is required before storing any verified fact into memory.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-3 text-xs">
              {incident.status === 'Resolved' ? (
                <div className="rounded-[8px] border border-[#BBF7D0] bg-[#F0FDF4] p-3 text-[#15803D] space-y-1">
                  <p>
                    <strong>Confirmed Root Cause:</strong> {incident.confirmedRootCause}
                  </p>
                  <p>
                    <strong>Outcome:</strong> {incident.resolutionNotes}
                  </p>
                </div>
              ) : (
                <>
                  <div>
                    <label className="font-medium text-[#182824]">
                      Confirmed Root Cause *
                    </label>
                    <Textarea
                      value={verifiedCauseInput}
                      onChange={(e) => setVerifiedCauseInput(e.target.value)}
                      placeholder={
                        anyHypothesisApproved
                          ? 'Optional override (approved hypothesis will be used if blank)'
                          : 'Confirm technical root cause after verifying recovery...'
                      }
                      className="mt-1 text-xs"
                    />
                  </div>
                  <div>
                    <label className="font-medium text-[#182824]">
                      Recovery Verification Notes *
                    </label>
                    <Textarea
                      value={verificationSummary}
                      onChange={(e) => setVerificationSummary(e.target.value)}
                      placeholder="Confirm observed recovery metrics and applied mitigation..."
                      className="mt-1 text-xs"
                    />
                  </div>
                  <div className="flex flex-col gap-2 pt-1">
                    <Button
                      onClick={() => handleVerifyAndSave(true)}
                      disabled={!canOperate || resolveIncident.isPending}
                    >
                      <CheckCircle2 className="h-4 w-4" /> Verify Recovery &amp; Retain Verified
                      Learning
                    </Button>
                    <Button
                      variant="outline"
                      onClick={() => handleVerifyAndSave(false)}
                      disabled={!canOperate || resolveIncident.isPending}
                    >
                      Verify Recovery Only (Do Not Retain)
                    </Button>
                  </div>
                </>
              )}
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  )
}
