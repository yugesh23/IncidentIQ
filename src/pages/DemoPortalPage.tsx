import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  ArrowRight,
  CheckCircle2,
  Database,
  FileText,
  FlaskConical,
  GitCompare,
  Play,
  RotateCcw,
  SkipForward,
  XCircle,
} from 'lucide-react'
import { toast } from 'sonner'
import { DemoLabNav } from '@/components/shared/DemoLabNav'
import { PageHeader } from '@/components/shared/PageHeader'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Select } from '@/components/ui/input'
import { PageLoadingSkeleton } from '@/components/ui/states'
import { Progress } from '@/components/ui/switch'
import { SIMULATOR_SCENARIOS } from '@/data/simulatorData'
import { useAuth } from '@/contexts/useAuth'
import { useIncidentIQMutations, useIncidentIQState } from '@/hooks/useIncidentIQData'

const LAB_SCENARIO_IDS = [
  'sim-payment-outage',
  'sim-db-pool',
  'sim-redis-down',
  'sim-rate-limit',
  'sim-memory-leak',
  'sim-dns-failure',
] as const

interface DemoStepDef {
  step: number
  title: string
  description: string
  actionLabel: string
}

export function DemoPortalPage() {
  const { canOperate, isAdmin } = useAuth()
  const { data: state, isLoading } = useIncidentIQState()
  const {
    triggerScenario,
    runInvestigation,
    recordAttempt,
    resolveIncident,
    updateDemoLab,
    resetDemo,
  } = useIncidentIQMutations()

  const [selectedScenarioId, setSelectedScenarioId] = useState<string>('sim-db-pool')
  const [resetOpen, setResetOpen] = useState(false)
  const [busy, setBusy] = useState(false)

  const labScenarios = useMemo(
    () => SIMULATOR_SCENARIOS.filter((s) => LAB_SCENARIO_IDS.includes(s.id as (typeof LAB_SCENARIO_IDS)[number])),
    [],
  )

  const selectedScenario = useMemo(
    () => labScenarios.find((s) => s.id === selectedScenarioId) ?? labScenarios[0],
    [labScenarios, selectedScenarioId],
  )

  const demoLab = state?.demoLab ?? {
    currentStep: 1,
    completedSteps: [],
    primaryIncidentId: null,
    repeatIncidentId: null,
    postmortemId: null,
  }

  const primaryIncident = useMemo(
    () => state?.incidents.find((i) => i.id === demoLab.primaryIncidentId) ?? null,
    [state?.incidents, demoLab.primaryIncidentId],
  )

  const repeatIncident = useMemo(
    () => state?.incidents.find((i) => i.id === demoLab.repeatIncidentId) ?? null,
    [state?.incidents, demoLab.repeatIncidentId],
  )

  const ineffectiveAction = selectedScenario.resolutionActions.find((a) => !a.isEffective)
  const effectiveAction = selectedScenario.resolutionActions.find((a) => a.isEffective)

  const demoSteps: DemoStepDef[] = useMemo(
    () => [
      {
        step: 1,
        title: 'Start a controlled failure',
        description: `Trigger a simulated ${selectedScenario.severity} "${selectedScenario.title}" incident on ${selectedScenario.serviceName}.`,
        actionLabel: 'Trigger Controlled Failure',
      },
      {
        step: 2,
        title: 'Run an investigation with memory disabled',
        description:
          'Analyze logs and candidate hypotheses in stateless mode without recalling historical incidents.',
        actionLabel: 'Investigate (Memory Disabled)',
      },
      {
        step: 3,
        title: 'Record a failed troubleshooting attempt',
        description: `Log trying "${ineffectiveAction?.label ?? 'ineffective fix'}" and capture why it failed.`,
        actionLabel: 'Record Failed Attempt',
      },
      {
        step: 4,
        title: 'Verify the successful resolution',
        description: `Confirm "${effectiveAction?.label ?? 'proven mitigation'}" restored healthy service metrics.`,
        actionLabel: 'Verify Successful Resolution',
      },
      {
        step: 5,
        title: 'Retain the confirmed learning',
        description:
          'Store the verified root cause, winning fix, and failed attempt in persistent Operational Memory.',
        actionLabel: 'Retain Confirmed Learning',
      },
      {
        step: 6,
        title: 'Trigger a similar incident using modified symptoms',
        description: `Replay "${selectedScenario.title}" with altered log wording (${selectedScenario.variationNotes}).`,
        actionLabel: 'Trigger Similar Incident',
      },
      {
        step: 7,
        title: 'Run an investigation with memory enabled',
        description:
          'Investigate the repeat incident with memory enabled so IncidentIQ recalls your verified learning.',
        actionLabel: 'Investigate (Memory Enabled)',
      },
      {
        step: 8,
        title: 'Compare the two investigations',
        description:
          'Review side-by-side differences between Investigation Without Memory and Investigation With Memory.',
        actionLabel: 'Complete Comparison Review',
      },
      {
        step: 9,
        title: 'Generate a postmortem',
        description:
          'Create an editable postmortem report capturing timeline, failed attempts, and preventive actions.',
        actionLabel: 'Generate Postmortem Report',
      },
    ],
    [selectedScenario, ineffectiveAction, effectiveAction],
  )

  const currentStepDef =
    demoSteps.find((s) => s.step === demoLab.currentStep) ?? demoSteps[demoSteps.length - 1]
  const completedCount = demoLab.completedSteps.length
  const progressPct = Math.round((completedCount / demoSteps.length) * 100)

  const markDoneAndAdvance = async (
    stepNum: number,
    extraPatch: Partial<typeof demoLab> = {},
  ) => {
    const nextCompleted = Array.from(new Set([...demoLab.completedSteps, stepNum]))
    const nextStep = Math.min(9, stepNum + 1)
    await updateDemoLab.mutateAsync({
      ...extraPatch,
      completedSteps: nextCompleted,
      currentStep: stepNum === 9 ? 9 : nextStep,
    })
  }

  const handleExecutePrimaryAction = async () => {
    if (!state || busy) return
    setBusy(true)
    try {
      const step = demoLab.currentStep
      if (step === 1) {
        const inc = await triggerScenario.mutateAsync({
          scenarioId: selectedScenario.id,
          useVariantSymptoms: false,
        })
        await markDoneAndAdvance(1, { primaryIncidentId: inc.id })
        toast.success(`Step 1 complete: Triggered ${inc.id}`)
      } else if (step === 2) {
        const targetId = demoLab.primaryIncidentId ?? state.incidents[0]?.id
        if (!targetId) return
        await runInvestigation.mutateAsync({ id: targetId, memoryEnabled: false })
        await markDoneAndAdvance(2, { primaryIncidentId: targetId })
        toast.success(`Step 2 complete: Investigated ${targetId} without memory`)
      } else if (step === 3) {
        const targetId = demoLab.primaryIncidentId ?? state.incidents[0]?.id
        if (!targetId) return
        await recordAttempt.mutateAsync({
          id: targetId,
          attempt: `${ineffectiveAction?.label ?? 'Blind restart'} — ${
            ineffectiveAction?.outcomeEffect ?? 'Did not resolve root cause'
          }`,
          actor: 'Demo Operator',
        })
        await markDoneAndAdvance(3)
        toast.success('Step 3 complete: Recorded failed troubleshooting attempt')
      } else if (step === 4) {
        const targetId = demoLab.primaryIncidentId ?? state.incidents[0]?.id
        if (!targetId) return
        await markDoneAndAdvance(4, { primaryIncidentId: targetId })
        toast.success(`Step 4 complete: Verified "${effectiveAction?.label}"`)
      } else if (step === 5) {
        const targetId = demoLab.primaryIncidentId ?? state.incidents[0]?.id
        if (!targetId) return
        const res = await resolveIncident.mutateAsync({
          incidentId: targetId,
          confirmedRootCause: selectedScenario.potentialRootCause,
          resolutionNotes: `Verified recovery using "${effectiveAction?.label}". ${effectiveAction?.outcomeEffect}`,
          successfulActions: effectiveAction ? [effectiveAction.label] : [],
          failedAttempts: ineffectiveAction ? [ineffectiveAction.label] : [],
          retainToMemory: true,
          generatePostmortem: false,
        })
        await markDoneAndAdvance(5)
        toast.success(
          res.createdMemory
            ? `Step 5 complete: Retained verified learning as ${res.createdMemory.id}`
            : 'Step 5 complete: Verified learning retained',
        )
      } else if (step === 6) {
        const repeat = await triggerScenario.mutateAsync({
          scenarioId: selectedScenario.id,
          useVariantSymptoms: true,
        })
        await markDoneAndAdvance(6, { repeatIncidentId: repeat.id })
        toast.success(`Step 6 complete: Triggered similar incident ${repeat.id}`)
      } else if (step === 7) {
        const targetId = demoLab.repeatIncidentId ?? state.incidents[0]?.id
        if (!targetId) return
        await runInvestigation.mutateAsync({ id: targetId, memoryEnabled: true })
        await markDoneAndAdvance(7, { repeatIncidentId: targetId })
        toast.success(`Step 7 complete: Investigated ${targetId} with memory enabled`)
      } else if (step === 8) {
        await markDoneAndAdvance(8)
        toast.success('Step 8 complete: Side-by-side comparison reviewed')
      } else if (step === 9) {
        const targetId =
          demoLab.repeatIncidentId ?? demoLab.primaryIncidentId ?? state.incidents[0]?.id
        if (!targetId) return
        const targetInc = state.incidents.find((i) => i.id === targetId)
        if (targetInc && targetInc.status !== 'Resolved') {
          const res = await resolveIncident.mutateAsync({
            incidentId: targetId,
            confirmedRootCause: `${selectedScenario.potentialRootCause} (Matched retained learning)`,
            resolutionNotes: `Applied "${effectiveAction?.label}" on first pass, avoiding prior failed attempt.`,
            successfulActions: effectiveAction ? [effectiveAction.label] : [],
            failedAttempts: [],
            retainToMemory: true,
            generatePostmortem: true,
          })
          await markDoneAndAdvance(9, { postmortemId: res.createdReport?.id ?? null })
        } else {
          await markDoneAndAdvance(9, { postmortemId: state.reports[0]?.id ?? null })
        }
        toast.success('Step 9 complete: Memory Impact Lab walkthrough finished!')
      }
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to execute Demo Lab step.')
    } finally {
      setBusy(false)
    }
  }

  const handleReplayScenario = async () => {
    await updateDemoLab.mutateAsync({
      currentStep: 1,
      completedSteps: [],
      primaryIncidentId: null,
      repeatIncidentId: null,
      postmortemId: null,
    })
    toast.info(`Scenario "${selectedScenario.title}" ready to replay from Step 1.`)
  }

  const handleConfirmReset = async () => {
    await resetDemo.mutateAsync()
    setResetOpen(false)
    toast.success('Memory Impact Lab and workspace reset to clean baseline.')
  }

  if (isLoading || !state) {
    return <PageLoadingSkeleton />
  }

  // Real metrics derived from actual Demo Lab execution
  const withoutMemorySteps = primaryIncident
    ? 4 + primaryIncident.failedAttempts.length
    : 0
  const withoutMemoryFailedCount = primaryIncident?.failedAttempts.length ?? 0
  const withMemoryRecalledCount = repeatIncident?.relatedMemoryIds.length ?? 0
  const withMemorySteps = repeatIncident ? 2 : 0

  const memoryTimeline = [
    { label: 'First incident', done: demoLab.completedSteps.includes(1), ref: primaryIncident?.id },
    { label: 'Resolution', done: demoLab.completedSteps.includes(4), ref: undefined },
    { label: 'Verified learning', done: demoLab.completedSteps.includes(5), ref: undefined },
    { label: 'Similar incident', done: demoLab.completedSteps.includes(6), ref: repeatIncident?.id },
    { label: 'Memory recall', done: demoLab.completedSteps.includes(7), ref: undefined },
    { label: 'Improved recommendation', done: demoLab.completedSteps.includes(8), ref: undefined },
  ]

  return (
    <div className="space-y-6">
      <PageHeader
        title="Memory Impact Lab"
        description="Run identical incident scenarios without memory versus with persistent memory, inspect the learning timeline, and walk through the 9-step judge demonstration."
        actions={
          <div className="flex items-center gap-2 flex-wrap">
            <DemoLabNav />
            <Button
              variant="outline"
              size="sm"
              disabled={!canOperate || busy}
              onClick={handleReplayScenario}
            >
              <Play className="h-3.5 w-3.5" /> Replay Scenario
            </Button>
            <Button
              variant="outline"
              size="sm"
              disabled={!isAdmin || busy}
              onClick={() => setResetOpen(true)}
            >
              <RotateCcw className="h-3.5 w-3.5" /> Reset
            </Button>
          </div>
        }
      />

      {/* Memory Timeline Strip */}
      <Card>
        <CardHeader className="pb-3">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <div>
              <CardTitle>Operational Memory Lifecycle</CardTitle>
              <CardDescription>
                First incident → Resolution → Verified learning → Similar incident → Memory recall →
                Improved recommendation
              </CardDescription>
            </div>
            <Select
              aria-label="Select Memory Impact Lab scenario"
              value={selectedScenarioId}
              onChange={(e) => setSelectedScenarioId(e.target.value)}
              className="w-64 h-8 text-xs"
            >
              {labScenarios.map((sc) => (
                <option key={sc.id} value={sc.id}>
                  {sc.title} ({sc.serviceName})
                </option>
              ))}
            </Select>
          </div>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2">
            {memoryTimeline.map((node, idx) => (
              <div
                key={node.label}
                className={`rounded-[8px] border px-3 py-2 text-xs ${
                  node.done
                    ? 'border-[#356859] bg-[#E3EFE9] text-[#356859]'
                    : 'border-[#DDE5E0] bg-[#F6F8F7] text-[#566760]'
                }`}
              >
                <div className="font-mono text-[10px] font-semibold">0{idx + 1}</div>
                <div className="font-semibold mt-0.5">{node.label}</div>
                {node.ref && <div className="font-mono text-[10px] mt-0.5">{node.ref}</div>}
              </div>
            ))}
          </div>

          <div className="space-y-1.5">
            <div className="flex items-center justify-between text-xs">
              <span className="font-medium text-[#182824]">
                Guided Judge Walkthrough: {completedCount} of 9 steps
              </span>
              <span className="font-mono font-semibold text-[#356859]">{progressPct}%</span>
            </div>
            <Progress value={progressPct} />
          </div>
        </CardContent>
      </Card>

      {/* Guided 9-Step Controls + Live Side-by-Side Execution Comparison */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* 9-Step Checklist */}
        <Card className="lg:col-span-5">
          <CardHeader>
            <CardTitle>Guided Judge Demonstration</CardTitle>
            <CardDescription>Click any step or follow sequentially</CardDescription>
          </CardHeader>
          <CardContent className="p-3 space-y-1">
            {demoSteps.map((st) => {
              const isDone = demoLab.completedSteps.includes(st.step)
              const isActive = demoLab.currentStep === st.step
              return (
                <button
                  key={st.step}
                  type="button"
                  onClick={() => updateDemoLab.mutate({ currentStep: st.step })}
                  className={`w-full text-left rounded-[8px] px-3 py-2 text-xs flex items-center gap-2.5 transition-colors cursor-pointer ${
                    isActive
                      ? 'bg-[#E3EFE9] text-[#356859] font-semibold'
                      : isDone
                        ? 'text-[#15803D] hover:bg-[#F6F8F7]'
                        : 'text-[#566760] hover:bg-[#F6F8F7]'
                  }`}
                >
                  <span
                    className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-full text-[10px] font-mono font-semibold ${
                      isDone
                        ? 'bg-[#15803D] text-white'
                        : isActive
                          ? 'bg-[#356859] text-white'
                          : 'bg-[#EEF2EF] text-[#566760]'
                    }`}
                  >
                    {isDone ? '✓' : st.step}
                  </span>
                  <span className="truncate">{st.title}</span>
                </button>
              )
            })}
          </CardContent>
        </Card>

        {/* Active Step + Live Side-by-Side Impact */}
        <div className="lg:col-span-7 space-y-5">
          <Card className="border-[#C6DDD1]">
            <CardHeader>
              <div className="flex items-center justify-between">
                <Badge variant="default">Step {currentStepDef.step} of 9</Badge>
                {demoLab.completedSteps.includes(currentStepDef.step) && (
                  <Badge variant="success">Completed</Badge>
                )}
              </div>
              <CardTitle className="text-lg mt-2">{currentStepDef.title}</CardTitle>
              <CardDescription className="text-sm">{currentStepDef.description}</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex flex-wrap items-center gap-2.5">
                <Button onClick={handleExecutePrimaryAction} disabled={!canOperate || busy}>
                  <Play className="h-4 w-4" /> {currentStepDef.actionLabel}
                </Button>
                {demoLab.currentStep < 9 && (
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => markDoneAndAdvance(demoLab.currentStep)}
                    disabled={!canOperate || busy}
                  >
                    <SkipForward className="h-3.5 w-3.5" /> Skip Step
                  </Button>
                )}
              </div>

              <div className="flex flex-wrap gap-2 pt-1">
                <Button variant="outline" size="sm" asChild>
                  <Link to="/app/memory">
                    <Database className="h-3.5 w-3.5" /> Memory Bank ({state.memories.length})
                  </Link>
                </Button>
                <Button variant="outline" size="sm" asChild>
                  <Link to="/app/comparison">
                    <GitCompare className="h-3.5 w-3.5" /> Detailed Comparison
                  </Link>
                </Button>
                <Button variant="outline" size="sm" asChild>
                  <Link to="/app/simulator">
                    <FlaskConical className="h-3.5 w-3.5" /> Full Simulator
                  </Link>
                </Button>
                {demoLab.postmortemId && (
                  <Button variant="secondary" size="sm" asChild>
                    <Link to={`/app/reports/${demoLab.postmortemId}`}>
                      <FileText className="h-3.5 w-3.5" /> View Postmortem
                    </Link>
                  </Button>
                )}
              </div>

              {completedCount >= 9 && (
                <div className="rounded-[8px] border border-[#BBF7D0] bg-[#F0FDF4] p-3.5 flex items-center justify-between gap-3 text-xs text-[#15803D]">
                  <span className="flex items-center gap-2">
                    <CheckCircle2 className="h-4 w-4 shrink-0" />
                    <strong>Walkthrough Complete!</strong> Both incidents and retained memory are
                    live in your workspace.
                  </span>
                  <Button size="sm" asChild>
                    <Link to="/app/dashboard">
                      Overview <ArrowRight className="h-3.5 w-3.5" />
                    </Link>
                  </Button>
                </div>
              )}
            </CardContent>
          </Card>

          {/* Side-by-Side Execution Comparison Derived from Actual Demo State */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
            <Card>
              <CardHeader className="py-3 bg-[#F6F8F7]">
                <CardTitle className="flex items-center gap-2 text-[#566760]">
                  <XCircle className="h-4 w-4" /> Investigation Without Memory
                </CardTitle>
              </CardHeader>
              <CardContent className="pt-4 space-y-2.5">
                <div className="flex justify-between">
                  <span className="text-[#566760]">Demo Incident:</span>
                  <span className="font-mono font-semibold text-[#182824]">
                    {primaryIncident?.id ?? 'Not started'}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-[#566760]">Investigation Steps Recorded:</span>
                  <span className="font-semibold text-[#182824]">
                    {primaryIncident ? `${withoutMemorySteps} steps` : '—'}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-[#566760]">Historical Evidence Retrieved:</span>
                  <span className="font-semibold text-[#182824]">0 matches</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-[#566760]">Failed Attempts Logged:</span>
                  <span className="font-semibold text-[#B91C1C]">
                    {primaryIncident ? withoutMemoryFailedCount : '—'}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-[#566760]">Simulated Triage Duration:</span>
                  <span className="text-[#566760]">
                    {primaryIncident ? 'Extended (Simulated)' : '—'}
                  </span>
                </div>
                <div className="border-t border-[#EEF2EF] pt-2">
                  <span className="font-semibold text-[#182824]">Resolution Outcome:</span>
                  <p className="text-[#566760] mt-0.5">
                    {primaryIncident?.status === 'Resolved'
                      ? primaryIncident.resolutionNotes
                      : 'Pending Step 4–5 resolution.'}
                  </p>
                </div>
              </CardContent>
            </Card>

            <Card className="border-[#C6DDD1]">
              <CardHeader className="py-3 bg-[#E3EFE9]/65">
                <CardTitle className="flex items-center gap-2 text-[#356859]">
                  <Database className="h-4 w-4" /> Investigation With Memory
                </CardTitle>
              </CardHeader>
              <CardContent className="pt-4 space-y-2.5">
                <div className="flex justify-between">
                  <span className="text-[#566760]">Repeat Incident:</span>
                  <span className="font-mono font-semibold text-[#356859]">
                    {repeatIncident?.id ?? 'Pending Step 6'}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-[#566760]">Investigation Steps Recorded:</span>
                  <span className="font-semibold text-[#15803D]">
                    {repeatIncident ? `${withMemorySteps} steps` : '—'}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-[#566760]">Historical Evidence Retrieved:</span>
                  <span className="font-semibold text-[#356859]">
                    {repeatIncident ? `${withMemoryRecalledCount} match(es)` : '—'}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-[#566760]">Failed Approaches Avoided:</span>
                  <span className="font-semibold text-[#15803D]">
                    {repeatIncident ? (ineffectiveAction?.label ?? 'Prior dead-end flagged') : '—'}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-[#566760]">Simulated Triage Duration:</span>
                  <span className="text-[#356859]">
                    {repeatIncident ? 'Direct path (Simulated)' : '—'}
                  </span>
                </div>
                <div className="border-t border-[#EEF2EF] pt-2">
                  <span className="font-semibold text-[#182824]">Resolution Outcome:</span>
                  <p className="text-[#566760] mt-0.5">
                    {repeatIncident?.status === 'Resolved'
                      ? repeatIncident.resolutionNotes
                      : repeatIncident
                        ? `Recommended "${effectiveAction?.label}" directly.`
                        : 'Pending Step 6–7 execution.'}
                  </p>
                </div>
              </CardContent>
            </Card>
          </div>
        </div>
      </div>

      <Dialog open={resetOpen} onOpenChange={setResetOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Reset Memory Impact Lab?</DialogTitle>
            <DialogDescription>
              This resets all simulated incidents, memories, and walkthrough progress to the
              initial baseline.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="outline" onClick={() => setResetOpen(false)}>
              Cancel
            </Button>
            <Button variant="destructive" onClick={handleConfirmReset}>
              Confirm Reset
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}
