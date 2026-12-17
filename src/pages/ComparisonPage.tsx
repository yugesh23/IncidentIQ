import { useMemo, useState } from 'react'
import {
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Database,
  Sparkles,
  XCircle,
} from 'lucide-react'
import { DemoLabNav } from '@/components/shared/DemoLabNav'
import { PageHeader } from '@/components/shared/PageHeader'
import { SeverityBadge, SimulatedBadge } from '@/components/shared/StatusBadges'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Select } from '@/components/ui/input'
import { SIMULATOR_SCENARIOS } from '@/data/simulatorData'
import { useIncidentIQState } from '@/hooks/useIncidentIQData'

export function ComparisonPage() {
  const { data: state } = useIncidentIQState()
  const [selectedSource, setSelectedSource] = useState<string>(SIMULATOR_SCENARIOS[0].id)
  const [showDetails, setShowDetails] = useState(false)

  const activeIncident = useMemo(
    () => state?.incidents.find((i) => i.id === selectedSource) ?? null,
    [state?.incidents, selectedSource],
  )

  const scenario = useMemo(() => {
    if (activeIncident?.scenarioId) {
      return (
        SIMULATOR_SCENARIOS.find((s) => s.id === activeIncident.scenarioId) ??
        SIMULATOR_SCENARIOS[0]
      )
    }
    return (
      SIMULATOR_SCENARIOS.find((s) => s.id === selectedSource) ??
      SIMULATOR_SCENARIOS.find((s) => s.serviceName === activeIncident?.serviceName) ??
      SIMULATOR_SCENARIOS[0]
    )
  }, [activeIncident, selectedSource])

  const matchedMemory = useMemo(() => {
    if (!state) return undefined
    if (activeIncident && activeIncident.relatedMemoryIds.length > 0) {
      return state.memories.find((m) => m.id === activeIncident.relatedMemoryIds[0])
    }
    return (
      state.memories.find((m) => m.id === scenario.relatedMemoryId) ??
      state.memories.find(
        (m) => m.serviceName === (activeIncident?.serviceName ?? scenario.serviceName),
      )
    )
  }, [state, activeIncident, scenario])

  const displayTitle = activeIncident
    ? `${activeIncident.id}: ${activeIncident.title}`
    : scenario.title
  const displayService = activeIncident ? activeIncident.serviceName : scenario.serviceName
  const displaySeverity = activeIncident ? activeIncident.severity : scenario.severity
  const displayLog = activeIncident?.logs[0]?.message ?? scenario.baseLogs[0]?.message ?? ''

  const ineffectiveAction = scenario.resolutionActions.find((a) => !a.isEffective)
  const effectiveAction = scenario.resolutionActions.find((a) => a.isEffective)

  return (
    <div className="space-y-6">
      <PageHeader
        title="Memory Comparison"
        description="Evaluate identical incident inputs side by side: stateless triage (Without Memory) versus persistent operational memory (With Memory)."
        actions={
          <div className="flex items-center gap-2 flex-wrap">
            <DemoLabNav />
            <Select
              aria-label="Select incident or scenario to compare"
              value={selectedSource}
              onChange={(e) => setSelectedSource(e.target.value)}
              className="w-64 h-9 text-xs"
            >
              <optgroup label="Current Workspace Incidents">
                {(state?.incidents ?? []).map((inc) => (
                  <option key={inc.id} value={inc.id}>
                    {inc.id} — {inc.serviceName}
                  </option>
                ))}
              </optgroup>
              <optgroup label="Simulator Scenarios">
                {SIMULATOR_SCENARIOS.map((sc) => (
                  <option key={sc.id} value={sc.id}>
                    {sc.title} ({sc.serviceName})
                  </option>
                ))}
              </optgroup>
            </Select>
          </div>
        }
      />

      <Card>
        <CardHeader className="pb-3">
          <div className="flex items-center justify-between flex-wrap gap-2">
            <div className="flex items-center gap-2 flex-wrap">
              <CardTitle className="text-base">{displayTitle}</CardTitle>
              <SeverityBadge severity={displaySeverity} compact />
              <SimulatedBadge label="Simulated Comparison" />
            </div>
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
          <CardDescription>
            Both panels evaluate the exact same telemetry from{' '}
            <span className="font-mono">{displayService}</span>. Step counts and durations shown are
            explicitly labeled as simulated, not real-world measured benchmarks.
          </CardDescription>
        </CardHeader>
        <CardContent className="pt-3">
          <div className="rounded-[8px] border border-[#DDE5E0] bg-[#F6F8F7] p-2.5 font-mono text-[11px] text-[#182824]">
            {displayLog}
          </div>
        </CardContent>
      </Card>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <Card>
          <CardHeader className="bg-[#F6F8F7]">
            <div className="flex items-center justify-between">
              <CardTitle className="flex items-center gap-2 text-[#566760]">
                <XCircle className="h-4 w-4 text-[#566760]" />
                Without Memory
              </CardTitle>
              <Badge variant="neutral">Stateless Triage (Simulated)</Badge>
            </div>
          </CardHeader>
          <CardContent className="pt-5 space-y-4 text-xs">
            <div className="grid grid-cols-2 gap-3">
              <div className="rounded-[8px] border border-[#DDE5E0] p-3">
                <div className="text-[#566760]">Historical Incidents Retrieved</div>
                <div className="mt-1 text-base font-semibold text-[#182824]">0 matches</div>
              </div>
              <div className="rounded-[8px] border border-[#DDE5E0] p-3">
                <div className="text-[#566760]">Diagnostic Steps (Simulated)</div>
                <div className="mt-1 text-base font-semibold text-[#B45309]">6–8 checks</div>
              </div>
            </div>

            <div>
              <div className="font-semibold text-[#182824] mb-1">Relevant Evidence</div>
              <p className="text-[#566760]">
                Only raw current logs and latency/error spike metrics. No historical context.
              </p>
            </div>

            <div>
              <div className="font-semibold text-[#182824] mb-1">Failed Actions Identified</div>
              <div className="rounded-[8px] border border-[#FECACA] bg-[#FEF2F2] p-2.5 text-[#B91C1C]">
                None surfaced upfront — responder risks trying{' '}
                <em>&ldquo;{ineffectiveAction?.label ?? 'pod restarts'}&rdquo;</em> first.
              </div>
            </div>

            <div>
              <div className="font-semibold text-[#182824] mb-1">Recommended Diagnostic Steps</div>
              <ul className="space-y-1 text-[#566760]">
                <li>• Check compute saturation vs. external dependencies from scratch</li>
                <li>• Audit recent commits and container limits manually</li>
              </ul>
            </div>

            <div>
              <div className="font-semibold text-[#182824] mb-1">Root Cause Hypothesis</div>
              <p className="text-[#566760]">
                Generic saturation hypothesis requiring manual elimination (unverified).
              </p>
            </div>

            {showDetails && (
              <div className="rounded-[8px] border border-[#DDE5E0] bg-[#F6F8F7] p-3 text-[#566760]">
                <strong>Supporting Detail:</strong> Without prior context, responders cannot tell
                from raw 5xx/timeout logs alone which remediations previously worsened lock
                contention or re-saturated threads.
              </div>
            )}

            <div className="border-t border-[#EEF2EF] pt-3">
              <div className="font-semibold text-[#182824]">Verified Outcome</div>
              <p className="text-[#566760] mt-0.5">
                {activeIncident?.status === 'Resolved'
                  ? activeIncident.resolutionNotes
                  : 'Pending manual investigation and recovery confirmation.'}
              </p>
            </div>
          </CardContent>
        </Card>

        <Card className="border-[#C6DDD1]">
          <CardHeader className="bg-[#E3EFE9]/65">
            <div className="flex items-center justify-between">
              <CardTitle className="flex items-center gap-2 text-[#356859]">
                <Database className="h-4 w-4" />
                With Memory
              </CardTitle>
              <Badge variant="default">Memory-Guided (Simulated)</Badge>
            </div>
          </CardHeader>
          <CardContent className="pt-5 space-y-4 text-xs">
            <div className="grid grid-cols-2 gap-3">
              <div className="rounded-[8px] border border-[#C6DDD1] bg-[#E3EFE9]/40 p-3">
                <div className="text-[#566760]">Historical Incidents Retrieved</div>
                <div className="mt-1 text-base font-semibold text-[#356859]">
                  {matchedMemory ? `${matchedMemory.id} (${matchedMemory.incidentId})` : '1 match'}
                </div>
              </div>
              <div className="rounded-[8px] border border-[#C6DDD1] bg-[#E3EFE9]/40 p-3">
                <div className="text-[#566760]">Diagnostic Steps (Simulated)</div>
                <div className="mt-1 text-base font-semibold text-[#15803D]">2 targeted checks</div>
              </div>
            </div>

            <div>
              <div className="font-semibold text-[#182824] mb-1">Relevant Evidence</div>
              <p className="text-[#182824]">
                Matches <span className="font-mono text-[#356859]">{matchedMemory?.id}</span>:{' '}
                {matchedMemory?.supportingEvidence[0] ?? displayLog}
              </p>
            </div>

            <div>
              <div className="font-semibold text-[#182824] mb-1">Failed Actions Identified</div>
              <div className="rounded-[8px] border border-[#FECACA] bg-[#FEF2F2] p-2.5 text-[#B91C1C]">
                <strong>Explicitly warns to avoid:</strong>{' '}
                {matchedMemory?.failedAttempts[0] ?? ineffectiveAction?.label}
              </div>
            </div>

            <div>
              <div className="font-semibold text-[#182824] mb-1">Recommended Diagnostic Steps</div>
              <div className="rounded-[8px] border border-[#BBF7D0] bg-[#F0FDF4] p-2.5 text-[#15803D] flex items-start gap-1.5">
                <CheckCircle2 className="h-3.5 w-3.5 shrink-0 mt-0.5" />
                <span>
                  <strong>Direct path:</strong>{' '}
                  {matchedMemory?.successfulActions[0] ?? effectiveAction?.label}
                </span>
              </div>
            </div>

            <div>
              <div className="font-semibold text-[#182824] mb-1">
                Root Cause Hypothesis (Candidate)
              </div>
              <p className="text-[#182824]">
                {scenario.potentialRootCause}{' '}
                <span className="text-[#B45309]">(Awaiting engineer verification)</span>
              </p>
            </div>

            {showDetails && matchedMemory && (
              <div className="rounded-[8px] border border-[#C6DDD1] bg-[#E3EFE9]/45 p-3 text-[#182824]">
                <strong>Lesson Applied:</strong> {matchedMemory.lessonsLearned}
              </div>
            )}

            <div className="border-t border-[#EEF2EF] pt-3">
              <div className="font-semibold text-[#182824]">Verified Outcome</div>
              <p className="text-[#566760] mt-0.5">
                {activeIncident?.status === 'Resolved'
                  ? activeIncident.resolutionNotes
                  : matchedMemory?.verifiedOutcome ??
                    'Engineer verifies root cause and retains any new symptom variant.'}
              </p>
            </div>
          </CardContent>
        </Card>
      </div>

      <Card className="border-[#C6DDD1] bg-[#E3EFE9]/40">
        <CardContent className="p-4 sm:p-5 flex items-start gap-3 text-xs">
          <Sparkles className="h-4 w-4 text-[#356859] shrink-0 mt-0.5" />
          <div className="space-y-1">
            <div className="font-semibold text-[#182824] text-sm">
              What the Retrieved Memory Contributed
            </div>
            <p className="text-[#566760] leading-relaxed">
              Retrieving <span className="font-mono font-semibold text-[#356859]">{matchedMemory?.id}</span>{' '}
              surfaced the exact root cause pattern from{' '}
              <span className="font-mono">{matchedMemory?.incidentId}</span>, flagged the
              previously failed attempt ({matchedMemory?.failedAttempts[0] ?? 'none recorded'}) so
              responders avoid repeating it, and prioritized the verified mitigation step while
              keeping final approval in human hands.
            </p>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}
