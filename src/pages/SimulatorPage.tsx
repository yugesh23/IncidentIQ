import { useMemo, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import {
  BrainCircuit,
  CheckCircle2,
  Database,
  FileText,
  FlaskConical,
  Play,
  RotateCcw,
  ShieldAlert,
} from 'lucide-react'
import {
  CartesianGrid,
  Legend,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import { toast } from 'sonner'
import { DemoLabNav } from '@/components/shared/DemoLabNav'
import { PageHeader } from '@/components/shared/PageHeader'
import { HealthBadge, SeverityBadge, StatusBadge } from '@/components/shared/StatusBadges'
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
import { Switch } from '@/components/ui/switch'
import { SIMULATOR_SCENARIOS } from '@/data/simulatorData'
import { useAuth } from '@/contexts/useAuth'
import { useIncidentIQMutations, useIncidentIQState } from '@/hooks/useIncidentIQData'

export function SimulatorPage() {
  const { canOperate, isAdmin } = useAuth()
  const { data: state } = useIncidentIQState()
  const { triggerScenario, recordAttempt, resolveIncident, resetDemo } =
    useIncidentIQMutations()
  const navigate = useNavigate()

  const [selectedId, setSelectedId] = useState(SIMULATOR_SCENARIOS[0].id)
  const [useVariantSymptoms, setUseVariantSymptoms] = useState(false)
  const [activeSimulatedIncidentId, setActiveSimulatedIncidentId] = useState<string | null>(null)
  const [appliedActionOutcome, setAppliedActionOutcome] = useState<{
    label: string
    effect: string
    isEffective: boolean
  } | null>(null)
  const [resetConfirmOpen, setResetConfirmOpen] = useState(false)

  const scenario = useMemo(
    () => SIMULATOR_SCENARIOS.find((s) => s.id === selectedId) ?? SIMULATOR_SCENARIOS[0],
    [selectedId],
  )

  const targetService = useMemo(
    () => state?.services.find((s) => s.name === scenario.serviceName),
    [state?.services, scenario.serviceName],
  )

  const activeIncident = useMemo(
    () => state?.incidents.find((i) => i.id === activeSimulatedIncidentId) ?? null,
    [state?.incidents, activeSimulatedIncidentId],
  )

  const chartTelemetry = useMemo(() => {
    const base = scenario.metrics.map((pt) => ({
      time: pt.time,
      latencyMs: pt.latencyMs,
      errorRatePct: pt.errorRatePct,
    }))
    if (!appliedActionOutcome) return base
    if (appliedActionOutcome.isEffective) {
      return [
        ...base,
        { time: 'After +1m', latencyMs: Math.round(base[0].latencyMs * 1.4), errorRatePct: 0.4 },
        { time: 'After +3m', latencyMs: base[0].latencyMs, errorRatePct: base[0].errorRatePct },
      ]
    }
    const peak = base[base.length - 1]
    return [
      ...base,
      {
        time: 'After +1m',
        latencyMs: Math.round(peak.latencyMs * 1.15),
        errorRatePct: Number((peak.errorRatePct * 1.12).toFixed(1)),
      },
    ]
  }, [scenario.metrics, appliedActionOutcome])

  const handleTrigger = async () => {
    try {
      const created = await triggerScenario.mutateAsync({
        scenarioId: scenario.id,
        useVariantSymptoms,
      })
      setActiveSimulatedIncidentId(created.id)
      setAppliedActionOutcome(null)
      toast.success(`Triggered simulated incident ${created.id}`)
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to trigger simulated incident.')
    }
  }

  const handleApplyAction = async (action: (typeof scenario.resolutionActions)[number]) => {
    setAppliedActionOutcome({
      label: action.label,
      effect: action.outcomeEffect,
      isEffective: action.isEffective,
    })
    if (!action.isEffective) {
      if (activeIncident) {
        await recordAttempt.mutateAsync({
          id: activeIncident.id,
          attempt: `${action.label} — ${action.outcomeEffect}`,
          actor: 'Incident Simulator',
        })
      }
      toast.warning('Simulated action ineffective — captured as an attempted resolution.')
    } else {
      toast.info(
        'Telemetry stabilized in simulation. Confirm recovery manually below to resolve.',
      )
    }
  }

  const handleConfirmRecovery = async (retainToMemory: boolean, generatePostmortem: boolean) => {
    if (!activeIncident) return
    try {
      const res = await resolveIncident.mutateAsync({
        incidentId: activeIncident.id,
        confirmedRootCause: scenario.potentialRootCause,
        resolutionNotes:
          appliedActionOutcome?.isEffective
            ? `Applied "${appliedActionOutcome.label}". ${appliedActionOutcome.effect}`
            : 'Verified recovery after applying effective mitigation.',
        successfulActions: appliedActionOutcome?.isEffective ? [appliedActionOutcome.label] : [],
        failedAttempts: activeIncident.failedAttempts,
        retainToMemory,
        generatePostmortem,
      })
      toast.success(
        res.createdMemory
          ? `Recovery confirmed & retained as ${res.createdMemory.id}`
          : 'Recovery confirmed.',
      )
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to confirm simulated recovery.')
    }
  }

  const handleResetDemo = async () => {
    await resetDemo.mutateAsync()
    setActiveSimulatedIncidentId(null)
    setAppliedActionOutcome(null)
    setResetConfirmOpen(false)
    toast.success('Demo environment reset to initial synthetic state.')
  }

  const displayedLogs = useVariantSymptoms ? scenario.variantLogs : scenario.baseLogs

  return (
    <div className="space-y-6">
      <PageHeader
        title="Incident Simulator"
        description="Trigger controlled infrastructure failures, observe before-and-after telemetry, test failed vs. effective actions, and confirm recovery manually."
        actions={
          <div className="flex items-center gap-2 flex-wrap">
            <DemoLabNav />
            <Button
              variant="outline"
              size="sm"
              disabled={!isAdmin}
              onClick={() => setResetConfirmOpen(true)}
            >
              <RotateCcw className="h-3.5 w-3.5" /> Reset
            </Button>
          </div>
        }
      />

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <Card className="lg:col-span-4">
          <CardHeader>
            <CardTitle>Scenarios ({SIMULATOR_SCENARIOS.length})</CardTitle>
            <CardDescription>Select a failure mode to simulate</CardDescription>
          </CardHeader>
          <CardContent className="p-2.5 space-y-1">
            {SIMULATOR_SCENARIOS.map((sc) => {
              const active = sc.id === scenario.id
              return (
                <button
                  key={sc.id}
                  type="button"
                  onClick={() => {
                    setSelectedId(sc.id)
                    setAppliedActionOutcome(null)
                  }}
                  className={`w-full text-left rounded-[8px] px-3 py-2 text-xs transition-colors cursor-pointer border flex items-center justify-between gap-2 ${
                    active
                      ? 'border-[#356859] bg-[#E3EFE9] text-[#182824]'
                      : 'border-transparent hover:bg-[#F6F8F7] text-[#566760]'
                  }`}
                >
                  <div className="min-w-0">
                    <div className="font-semibold truncate text-[#182824]">{sc.title}</div>
                    <div className="font-mono text-[11px] text-[#566760] truncate">
                      {sc.serviceName}
                    </div>
                  </div>
                  <SeverityBadge severity={sc.severity} compact />
                </button>
              )
            })}
          </CardContent>
        </Card>

        <div className="lg:col-span-8 space-y-5">
          <Card>
            <CardHeader>
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <div className="flex items-center gap-2 flex-wrap">
                    <FlaskConical className="h-4 w-4 text-[#356859]" />
                    <CardTitle className="text-base">{scenario.title}</CardTitle>
                    <SeverityBadge severity={scenario.severity} compact />
                    {targetService && <HealthBadge health={targetService.health} />}
                  </div>
                  <CardDescription className="mt-1">
                    Service: <span className="font-mono">{scenario.serviceName}</span> ·
                    Baseline Memory: <span className="font-mono">{scenario.relatedMemoryId}</span>
                  </CardDescription>
                </div>

                <div className="flex items-center gap-3 shrink-0">
                  <label className="flex items-center gap-2 text-xs text-[#566760] cursor-pointer">
                    <Switch
                      checked={useVariantSymptoms}
                      onCheckedChange={setUseVariantSymptoms}
                    />
                    <span>Modified Symptoms</span>
                  </label>
                  <Button
                    size="sm"
                    onClick={handleTrigger}
                    disabled={!canOperate || triggerScenario.isPending}
                  >
                    <Play className="h-3.5 w-3.5" /> Trigger Incident
                  </Button>
                </div>
              </div>
            </CardHeader>
            <CardContent className="space-y-4 text-xs">
              <p className="text-sm text-[#182824]">{scenario.description}</p>

              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <span className="font-semibold text-[#182824]">
                    Simulated Telemetry {appliedActionOutcome ? '(Before & After Action)' : ''}
                  </span>
                  <span className="text-[11px] text-[#566760]">Simulated metrics</span>
                </div>
                <div className="h-48 w-full rounded-[8px] border border-[#DDE5E0] bg-[#F6F8F7] p-2">
                  <ResponsiveContainer width="100%" height="100%">
                    <LineChart data={chartTelemetry}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#DDE5E0" />
                      <XAxis dataKey="time" tick={{ fontSize: 10, fill: '#566760' }} />
                      <YAxis yAxisId="left" tick={{ fontSize: 10, fill: '#0369A1' }} />
                      <YAxis
                        yAxisId="right"
                        orientation="right"
                        tick={{ fontSize: 10, fill: '#B91C1C' }}
                      />
                      <Tooltip />
                      <Legend wrapperStyle={{ fontSize: 11 }} />
                      <Line
                        yAxisId="left"
                        type="monotone"
                        dataKey="latencyMs"
                        name="Latency (ms)"
                        stroke="#0369A1"
                        strokeWidth={2}
                      />
                      <Line
                        yAxisId="right"
                        type="monotone"
                        dataKey="errorRatePct"
                        name="Error Rate (%)"
                        stroke="#B91C1C"
                        strokeWidth={2}
                      />
                    </LineChart>
                  </ResponsiveContainer>
                </div>
              </div>

              <div className="space-y-1.5">
                <div className="font-semibold uppercase tracking-wider text-[#566760]">
                  Error Signals ({useVariantSymptoms ? 'Modified' : 'Standard'})
                </div>
                {displayedLogs.map((log) => (
                  <div
                    key={log.id}
                    className="rounded-[8px] border border-[#DDE5E0] bg-[#F6F8F7] p-2.5 font-mono text-[11px]"
                  >
                    <strong className="text-[#B91C1C]">[{log.level}]</strong> {log.source} —{' '}
                    {log.message}
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>

          {activeIncident && (
            <Card className="border-[#C6DDD1]">
              <CardHeader>
                <div className="flex items-center justify-between flex-wrap gap-2">
                  <div>
                    <CardTitle className="flex items-center gap-2">
                      Active Simulation:{' '}
                      <span className="font-mono text-[#356859]">{activeIncident.id}</span>
                    </CardTitle>
                    <CardDescription>
                      Test attempted resolutions, inspect failed outcomes, and manually confirm
                      recovery.
                    </CardDescription>
                  </div>
                  <StatusBadge status={activeIncident.status} />
                </div>
              </CardHeader>
              <CardContent className="space-y-4 text-xs">
                <div className="flex flex-wrap gap-2">
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => navigate(`/app/investigate/${activeIncident.id}`)}
                  >
                    <BrainCircuit className="h-3.5 w-3.5" /> Open AI Investigator
                  </Button>
                  <Button size="sm" variant="outline" asChild>
                    <Link to={`/app/incidents/${activeIncident.id}`}>Incident Detail</Link>
                  </Button>
                </div>

                <div className="space-y-2">
                  <div className="font-semibold uppercase tracking-wider text-[#566760]">
                    Attempted Resolution Controls
                  </div>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                    {scenario.resolutionActions.map((act) => (
                      <div
                        key={act.id}
                        className="rounded-[8px] border border-[#DDE5E0] p-3 flex flex-col justify-between gap-2 bg-white"
                      >
                        <div>
                          <div className="font-semibold text-[#182824]">{act.label}</div>
                          <p className="mt-1 text-[#566760]">{act.description}</p>
                        </div>
                        <Button
                          size="sm"
                          variant={act.isEffective ? 'default' : 'outline'}
                          onClick={() => handleApplyAction(act)}
                          disabled={activeIncident.status === 'Resolved'}
                        >
                          Apply Simulated Action
                        </Button>
                      </div>
                    ))}
                  </div>
                </div>

                {appliedActionOutcome && (
                  <div
                    className={`rounded-[8px] border p-3 ${
                      appliedActionOutcome.isEffective
                        ? 'border-[#BBF7D0] bg-[#F0FDF4] text-[#15803D]'
                        : 'border-[#FECACA] bg-[#FEF2F2] text-[#B91C1C]'
                    }`}
                  >
                    <strong>Simulated Outcome ({appliedActionOutcome.label}):</strong>{' '}
                    {appliedActionOutcome.effect}
                    {!appliedActionOutcome.isEffective && (
                      <span className="block mt-1 font-medium">
                        Recorded in incident failed-attempts log. Recovery NOT confirmed.
                      </span>
                    )}
                  </div>
                )}

                {activeIncident.failedAttempts.length > 0 && (
                  <div className="rounded-[8px] border border-[#FDE68A] bg-[#FFFBEB] p-2.5 text-[#B45309]">
                    <strong>Attempted Resolutions Logged:</strong>{' '}
                    {activeIncident.failedAttempts.join(' · ')}
                  </div>
                )}

                {activeIncident.status !== 'Resolved' && (
                  <div className="space-y-2 pt-2 border-t border-[#EEF2EF]">
                    <div className="text-[11px] text-[#566760] flex items-center gap-1.5">
                      <ShieldAlert className="h-3.5 w-3.5 text-[#B45309]" />
                      <span>
                        Manual confirmation required: applying an action never auto-resolves the
                        incident.
                      </span>
                    </div>
                    <div className="flex flex-wrap items-center gap-2">
                      <Button
                        size="sm"
                        disabled={!appliedActionOutcome?.isEffective || resolveIncident.isPending}
                        onClick={() => handleConfirmRecovery(true, true)}
                      >
                        <CheckCircle2 className="h-3.5 w-3.5" /> Confirm Recovery, Postmortem &amp;
                        Retain Memory
                      </Button>
                      <Button
                        size="sm"
                        variant="outline"
                        disabled={!appliedActionOutcome?.isEffective || resolveIncident.isPending}
                        onClick={() => handleConfirmRecovery(true, false)}
                      >
                        <Database className="h-3.5 w-3.5" /> Retain Verified Memory Only
                      </Button>
                    </div>
                  </div>
                )}

                {activeIncident.status === 'Resolved' && (
                  <div className="flex flex-wrap items-center gap-2 pt-2">
                    <Badge variant="success">Recovery Confirmed &amp; Memory Retained</Badge>
                    <Button size="sm" variant="outline" asChild>
                      <Link to="/app/memory">
                        <Database className="h-3.5 w-3.5" /> Inspect New Memory
                      </Link>
                    </Button>
                    <Button size="sm" variant="outline" asChild>
                      <Link to="/app/reports">
                        <FileText className="h-3.5 w-3.5" /> View Postmortems
                      </Link>
                    </Button>
                  </div>
                )}
              </CardContent>
            </Card>
          )}
        </div>
      </div>

      <Dialog open={resetConfirmOpen} onOpenChange={setResetConfirmOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Reset Simulator &amp; Demo State?</DialogTitle>
            <DialogDescription>
              Restores initial synthetic incidents and memory records in browser localStorage.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="outline" onClick={() => setResetConfirmOpen(false)}>
              Cancel
            </Button>
            <Button variant="destructive" onClick={handleResetDemo}>
              Reset Demo Environment
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}
