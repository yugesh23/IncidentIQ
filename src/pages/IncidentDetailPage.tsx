import { useMemo, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import {
  ArrowLeft,
  Bell,
  BrainCircuit,
  CheckCircle2,
  Database,
  FileText,
  Send,
  ShieldAlert,
} from 'lucide-react'
import {
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import { toast } from 'sonner'
import { PageHeader } from '@/components/shared/PageHeader'
import { SeverityBadge, SimulatedBadge, StatusBadge } from '@/components/shared/StatusBadges'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Input, Select, Textarea } from '@/components/ui/input'
import { ErrorState, PageLoadingSkeleton } from '@/components/ui/states'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { API_CONFIG } from '@/config/env'
import { useAuth } from '@/contexts/useAuth'
import { useIncidentIQMutations, useIncidentIQState } from '@/hooks/useIncidentIQData'
import { formatDateTime, formatDurationMinutes } from '@/lib/utils'
import type { IncidentStatus } from '@/types/incident'

export function IncidentDetailPage() {
  const { id } = useParams<{ id: string }>()
  const navigate = useNavigate()
  const { canOperate } = useAuth()
  const { data: state, isLoading } = useIncidentIQState()
  const { updateIncident, addNote, toggleStep, resolveIncident } = useIncidentIQMutations()

  const incident = useMemo(
    () => state?.incidents.find((i) => i.id === id),
    [state?.incidents, id],
  )

  const relatedMemories = useMemo(() => {
    if (!state || !incident) return []
    return state.memories.filter(
      (m) =>
        incident.relatedMemoryIds.includes(m.id) || m.serviceName === incident.serviceName,
    )
  }, [state, incident])

  const relatedAlerts = useMemo(() => {
    if (!state || !incident) return []
    return state.alerts.filter(
      (a) => a.linkedIncidentId === incident.id || a.serviceName === incident.serviceName,
    )
  }, [state, incident])

  const linkedPostmortem = useMemo(
    () => state?.reports.find((r) => r.incidentId === incident?.id),
    [state?.reports, incident?.id],
  )

  const [noteInput, setNoteInput] = useState('')
  const [confirmedRootCause, setConfirmedRootCause] = useState('')
  const [resolutionNotes, setResolutionNotes] = useState('')
  const [failedAttemptNote, setFailedAttemptNote] = useState('')
  const [retainToMemory, setRetainToMemory] = useState(true)
  const [generatePostmortem, setGeneratePostmortem] = useState(true)

  if (isLoading || !state) {
    return <PageLoadingSkeleton />
  }

  if (!incident) {
    return (
      <ErrorState
        title={`Incident ${id} not found`}
        description="This incident ID does not exist in your current local demo workspace."
        action={
          <Button variant="outline" size="sm" asChild>
            <Link to="/app/incidents">
              <ArrowLeft className="h-3.5 w-3.5" /> Back to Incidents
            </Link>
          </Button>
        }
      />
    )
  }

  const handleStatusChange = async (nextStatus: IncidentStatus) => {
    if (nextStatus === 'Resolved') {
      toast.info('Use the Resolution tab to confirm verified root cause and close the incident.')
      return
    }
    await updateIncident.mutateAsync({ id: incident.id, patch: { status: nextStatus } })
    toast.success(`Status updated to ${nextStatus}`)
  }

  const handleAddNote = async () => {
    if (!noteInput.trim()) return
    await addNote.mutateAsync({
      id: incident.id,
      note: noteInput.trim(),
      actor: incident.assignedResponder,
    })
    setNoteInput('')
    toast.success('Responder note recorded.')
  }

  const handleResolveSubmit = async () => {
    if (!confirmedRootCause.trim() || !resolutionNotes.trim()) {
      toast.error('Please enter both a verified root cause and resolution notes.')
      return
    }
    const completedSteps = incident.recommendedSteps
      .filter((s) => s.completed)
      .map((s) => s.title)

    const result = await resolveIncident.mutateAsync({
      incidentId: incident.id,
      confirmedRootCause: confirmedRootCause.trim(),
      resolutionNotes: resolutionNotes.trim(),
      successfulActions: completedSteps,
      failedAttempts: failedAttemptNote.trim() ? [failedAttemptNote.trim()] : [],
      retainToMemory,
      generatePostmortem,
    })

    toast.success(
      result.createdMemory
        ? `Incident resolved and retained to memory (${result.createdMemory.id}).`
        : 'Incident marked as verified resolved.',
    )
    if (result.createdReport) {
      navigate(`/app/reports/${result.createdReport.id}`)
    }
  }

  return (
    <div className="space-y-5">
      <div className="flex items-center gap-2 text-xs text-[#566760]">
        <Link to="/app/incidents" className="hover:text-[#182824] inline-flex items-center gap-1">
          <ArrowLeft className="h-3.5 w-3.5" /> Incidents
        </Link>
        <span>/</span>
        <span className="font-mono text-[#182824]">{incident.id}</span>
      </div>

      <PageHeader
        title={`${incident.id}: ${incident.title}`}
        description={incident.summary}
        badge={
          <div className="flex items-center gap-1.5 flex-wrap">
            <SeverityBadge severity={incident.severity} compact />
            <StatusBadge status={incident.status} />
          </div>
        }
        actions={
          <>
            <Select
              aria-label="Update incident status"
              value={incident.status}
              onChange={(e) => handleStatusChange(e.target.value as IncidentStatus)}
              className="w-36 h-8 text-xs"
            >
              <option value="Detected">Detected</option>
              <option value="Investigating">Investigating</option>
              <option value="Identified">Identified</option>
              <option value="Mitigating">Mitigating</option>
              <option value="Monitoring">Monitoring</option>
              <option value="Resolved">Resolved</option>
            </Select>
            <Button size="sm" asChild>
              <Link to={`/app/investigate/${incident.id}`}>
                <BrainCircuit className="h-3.5 w-3.5" /> AI Investigator
              </Link>
            </Button>
          </>
        }
      />

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
        <Card>
          <CardContent className="p-4 text-xs">
            <div className="text-[#566760]">Affected Service</div>
            <div className="mt-1 font-mono font-semibold text-[#182824]">
              {incident.serviceName}
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4 text-xs">
            <div className="text-[#566760]">Incident Owner</div>
            <div className="mt-1 font-semibold text-[#182824]">{incident.assignedResponder}</div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4 text-xs">
            <div className="text-[#566760]">Detected At</div>
            <div className="mt-1 font-medium text-[#182824]">
              {formatDateTime(incident.createdAt)}
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4 text-xs">
            <div className="text-[#566760]">Resolution Duration</div>
            <div className="mt-1 font-semibold text-[#182824]">
              {formatDurationMinutes(incident.durationMinutes)}
            </div>
          </CardContent>
        </Card>
      </div>

      <Tabs defaultValue="overview">
        <TabsList>
          <TabsTrigger value="overview">Overview</TabsTrigger>
          <TabsTrigger value="logs">
            Logs &amp; Alerts ({incident.logs.length + relatedAlerts.length})
          </TabsTrigger>
          <TabsTrigger value="investigation">
            Investigation ({incident.hypotheses.length})
          </TabsTrigger>
          <TabsTrigger value="memory">Memory ({relatedMemories.length})</TabsTrigger>
          <TabsTrigger value="timeline">Timeline ({incident.timeline.length})</TabsTrigger>
          <TabsTrigger value="resolution">Resolution</TabsTrigger>
        </TabsList>

        <TabsContent value="overview" className="space-y-5">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
            <Card className="lg:col-span-7">
              <CardHeader>
                <CardTitle>Monitoring Metrics (Simulated Telemetry)</CardTitle>
                <CardDescription>
                  Request latency (ms) and error rate (%) around incident onset
                </CardDescription>
              </CardHeader>
              <CardContent className="h-64">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={incident.metrics}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#DDE5E0" />
                    <XAxis dataKey="time" tick={{ fontSize: 11, fill: '#566760' }} />
                    <YAxis yAxisId="left" tick={{ fontSize: 11, fill: '#566760' }} />
                    <YAxis
                      yAxisId="right"
                      orientation="right"
                      tick={{ fontSize: 11, fill: '#B91C1C' }}
                    />
                    <Tooltip />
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
              </CardContent>
            </Card>

            <div className="lg:col-span-5 space-y-5">
              <Card>
                <CardHeader>
                  <CardTitle>Business Impact</CardTitle>
                </CardHeader>
                <CardContent className="text-sm text-[#182824]">
                  {incident.businessImpact}
                </CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <CardTitle>Responder Notes</CardTitle>
                  <CardDescription>Shift handoff context and live triage notes</CardDescription>
                </CardHeader>
                <CardContent className="space-y-3">
                  <div className="space-y-2 max-h-40 overflow-y-auto">
                    {incident.responderNotes.length === 0 ? (
                      <p className="text-xs text-[#566760]">No responder notes yet.</p>
                    ) : (
                      incident.responderNotes.map((note, idx) => (
                        <div
                          key={idx}
                          className="rounded-[8px] border border-[#EEF2EF] bg-[#F6F8F7] p-2.5 text-xs text-[#182824]"
                        >
                          {note}
                        </div>
                      ))
                    )}
                  </div>
                  <div className="flex gap-2">
                    <Input
                      value={noteInput}
                      onChange={(e) => setNoteInput(e.target.value)}
                      placeholder="Add triage note..."
                      className="text-xs"
                    />
                    <Button
                      size="sm"
                      variant="outline"
                      disabled={!canOperate || addNote.isPending}
                      onClick={handleAddNote}
                      aria-label="Send note"
                    >
                      <Send className="h-3.5 w-3.5" />
                    </Button>
                  </div>
                </CardContent>
              </Card>
            </div>
          </div>
        </TabsContent>

        <TabsContent value="logs" className="space-y-4">
          {relatedAlerts.length > 0 && (
            <Card>
              <CardHeader className="flex-row items-center justify-between">
                <div>
                  <CardTitle className="flex items-center gap-2">
                    <Bell className="h-4 w-4 text-[#B45309]" /> Correlated Alerts
                  </CardTitle>
                  <CardDescription>Triggering alerts linked to this incident or service</CardDescription>
                </div>
                <Link to="/app/alerts" className="text-xs text-[#356859] hover:underline">
                  Alerts Feed →
                </Link>
              </CardHeader>
              <CardContent className="space-y-2 text-xs">
                {relatedAlerts.map((al) => (
                  <div
                    key={al.id}
                    className="flex items-center justify-between rounded-[8px] border border-[#DDE5E0] bg-[#F6F8F7] px-3 py-2"
                  >
                    <div>
                      <span className="font-mono font-semibold mr-2">{al.id}</span>
                      <span>{al.title}</span>
                    </div>
                    <Badge variant={al.status === 'Firing' ? 'critical' : 'success'}>
                      {al.status}
                    </Badge>
                  </div>
                ))}
              </CardContent>
            </Card>
          )}

          <Card>
            <CardHeader>
              <CardTitle>Structured Error Logs</CardTitle>
              <CardDescription>
                Timestamped log entries scoped to {incident.serviceName}
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-2">
              {incident.logs.map((log) => (
                <div
                  key={log.id}
                  className="rounded-[8px] border border-[#DDE5E0] bg-[#F6F8F7] p-3 font-mono text-xs space-y-1"
                >
                  <div className="flex items-center justify-between text-[11px] text-[#566760]">
                    <span>
                      <strong
                        className={
                          log.level === 'ERROR'
                            ? 'text-[#B91C1C]'
                            : log.level === 'WARN'
                              ? 'text-[#B45309]'
                              : 'text-[#0369A1]'
                        }
                      >
                        [{log.level}]
                      </strong>{' '}
                      {log.source}
                    </span>
                    <span>{formatDateTime(log.timestamp)}</span>
                  </div>
                  <div className="text-[#182824] break-words">{log.message}</div>
                  {log.traceId && (
                    <div className="text-[11px] text-[#566760]">trace_id={log.traceId}</div>
                  )}
                </div>
              ))}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="investigation" className="space-y-4">
          <div className="flex items-center justify-between rounded-[10px] border border-[#C6DDD1] bg-[#E3EFE9]/55 p-4 gap-3 flex-wrap">
            <div className="text-xs text-[#182824]">
              <strong>AI Investigator Workspace:</strong> Review plain-language evidence, toggle
              persistent memory, record troubleshooting attempts, and approve/reject candidate
              hypotheses.
            </div>
            <Button size="sm" asChild>
              <Link to={`/app/investigate/${incident.id}`}>Open AI Investigator</Link>
            </Button>
          </div>

          {incident.hypotheses.length === 0 ? (
            <Card>
              <CardContent className="pt-5 text-sm text-[#566760]">
                No unverified hypotheses pending.{' '}
                {incident.confirmedRootCause && (
                  <span>
                    Confirmed root cause: <strong>{incident.confirmedRootCause}</strong>
                  </span>
                )}
              </CardContent>
            </Card>
          ) : (
            incident.hypotheses.map((hyp) => (
              <Card key={hyp.id}>
                <CardHeader className="flex-row items-center justify-between">
                  <div>
                    <CardTitle>{hyp.title}</CardTitle>
                    <CardDescription>{hyp.confidenceLabel} · Candidate Hypothesis</CardDescription>
                  </div>
                  <Badge
                    variant={
                      hyp.status === 'approved'
                        ? 'success'
                        : hyp.status === 'rejected'
                          ? 'critical'
                          : 'warning'
                    }
                  >
                    {hyp.status === 'unverified' ? 'Unverified' : hyp.status}
                  </Badge>
                </CardHeader>
                <CardContent className="space-y-2 text-xs text-[#566760]">
                  <p>{hyp.reasoning}</p>
                  <div>
                    <span className="font-semibold text-[#182824]">Diagnostic Checks: </span>
                    {incident.diagnosticChecks.join(' · ')}
                  </div>
                </CardContent>
              </Card>
            ))
          )}
        </TabsContent>

        <TabsContent value="memory" className="space-y-4">
          {relatedMemories.length === 0 ? (
            <Card>
              <CardContent className="pt-5 text-sm text-[#566760]">
                No historical verified memories matched this service yet.
              </CardContent>
            </Card>
          ) : (
            relatedMemories.map((mem) => (
              <Card key={mem.id}>
                <CardHeader className="flex-row items-center justify-between">
                  <div>
                    <CardTitle className="flex items-center gap-2">
                      <Database className="h-4 w-4 text-[#356859]" />
                      <span className="font-mono text-[#356859]">{mem.id}</span>
                      <span>{mem.title}</span>
                    </CardTitle>
                    <CardDescription>
                      Source Incident: {mem.incidentId} · {mem.relevanceExampleLabel}
                    </CardDescription>
                  </div>
                  <SimulatedBadge
                    label={
                      API_CONFIG.useLiveBackend
                        ? 'Synthetic Incident Evidence'
                        : 'Simulated Local Memory'
                    }
                  />
                </CardHeader>
                <CardContent className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
                  <div className="space-y-1">
                    <div className="font-semibold text-[#182824]">Confirmed Root Cause</div>
                    <p className="text-[#566760]">{mem.confirmedRootCause}</p>
                  </div>
                  <div className="space-y-1">
                    <div className="font-semibold text-[#15803D]">Successful Actions</div>
                    <ul className="space-y-1 text-[#566760]">
                      {mem.successfulActions.map((a, i) => (
                        <li key={i}>• {a}</li>
                      ))}
                    </ul>
                  </div>
                  {mem.failedAttempts.length > 0 && (
                    <div className="md:col-span-2 rounded-[8px] border border-[#FECACA] bg-[#FEF2F2] p-2.5 text-[#B91C1C]">
                      <strong>Recorded Failed Attempts (Avoid):</strong>{' '}
                      {mem.failedAttempts.join(' ')}
                    </div>
                  )}
                </CardContent>
              </Card>
            ))
          )}
        </TabsContent>

        <TabsContent value="timeline">
          <Card>
            <CardHeader>
              <CardTitle>Chronological Event Timeline</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              {incident.timeline.length === 0 ? (
                <p className="text-xs text-[#566760]">No timeline entries recorded.</p>
              ) : (
                incident.timeline.map((ev) => (
                  <div key={ev.id} className="flex items-start gap-3 text-xs">
                    <span className="font-mono text-[#566760] w-32 shrink-0">
                      {formatDateTime(ev.timestamp)}
                    </span>
                    <Badge variant="neutral" className="shrink-0">
                      {ev.type}
                    </Badge>
                    <div>
                      <span className="font-semibold text-[#182824]">{ev.actor}: </span>
                      <span className="text-[#566760]">{ev.summary}</span>
                    </div>
                  </div>
                ))
              )}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="resolution" className="space-y-5">
          {incident.status === 'Resolved' ? (
            <Card className="border-[#BBF7D0] bg-[#F0FDF4]/40">
              <CardHeader>
                <CardTitle className="flex items-center gap-2 text-[#15803D]">
                  <CheckCircle2 className="h-4 w-4" /> Verified Resolution Confirmed
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-3 text-sm">
                <div>
                  <span className="text-xs font-semibold uppercase text-[#566760]">
                    Confirmed Root Cause
                  </span>
                  <p className="mt-1 text-[#182824]">{incident.confirmedRootCause}</p>
                </div>
                <div>
                  <span className="text-xs font-semibold uppercase text-[#566760]">
                    Resolution Notes
                  </span>
                  <p className="mt-1 text-[#566760]">{incident.resolutionNotes}</p>
                </div>
                <div className="flex items-center gap-2 pt-2 flex-wrap">
                  <Badge variant={incident.memoryRetained ? 'success' : 'neutral'}>
                    {incident.memoryRetained
                      ? 'Experience Retained in Verified Memory'
                      : 'Not Retained to Memory'}
                  </Badge>
                  <Button variant="outline" size="sm" asChild>
                    <Link
                      to={
                        linkedPostmortem ? `/app/reports/${linkedPostmortem.id}` : '/app/reports'
                      }
                    >
                      <FileText className="h-3.5 w-3.5" />{' '}
                      {linkedPostmortem ? `View ${linkedPostmortem.id}` : 'View Postmortems'}
                    </Link>
                  </Button>
                </div>
              </CardContent>
            </Card>
          ) : (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
              <Card className="lg:col-span-5">
                <CardHeader>
                  <CardTitle>Recommended Resolution Steps</CardTitle>
                  <CardDescription>
                    {API_CONFIG.useLiveBackend
                      ? 'Check off actions verified by the operator'
                      : 'Check off simulated actions verified by the operator'}
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-2.5">
                  {incident.recommendedSteps.map((step) => (
                    <label
                      key={step.id}
                      className="flex items-start gap-2.5 rounded-[8px] border border-[#DDE5E0] p-3 text-xs cursor-pointer hover:bg-[#F6F8F7]"
                    >
                      <input
                        type="checkbox"
                        checked={step.completed}
                        onChange={() =>
                          toggleStep.mutate({ incidentId: incident.id, stepId: step.id })
                        }
                        className="mt-0.5 rounded border-[#C3CFC8]"
                      />
                      <div className="space-y-1">
                        <div className="font-semibold text-[#182824]">
                          {step.order}. {step.title}
                        </div>
                        <div className="font-mono text-[11px] text-[#566760]">
                          {step.commandOrProcedure}
                        </div>
                        <div className="text-[11px] text-[#B45309]">{step.safetyNote}</div>
                      </div>
                    </label>
                  ))}
                </CardContent>
              </Card>

              <Card className="lg:col-span-7">
                <CardHeader>
                  <CardTitle>Confirm Resolution &amp; Retain Verified Experience</CardTitle>
                  <CardDescription>
                    Only human-confirmed outcomes are promoted to persistent operational memory.
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="rounded-[8px] border border-[#FDE68A] bg-[#FFFBEB] p-3 text-xs text-[#B45309] flex items-start gap-2">
                    <ShieldAlert className="h-4 w-4 shrink-0 mt-0.5" />
                    <span>
                      Unverified AI hypotheses cannot be stored as confirmed facts. Confirm the root
                      cause after observing recovery.
                    </span>
                  </div>
                  <div>
                    <label className="text-xs font-medium text-[#182824]">
                      Confirmed Root Cause *
                    </label>
                    <Textarea
                      value={confirmedRootCause}
                      onChange={(e) => setConfirmedRootCause(e.target.value)}
                      placeholder="State the verified technical root cause..."
                      className="mt-1"
                    />
                  </div>
                  <div>
                    <label className="text-xs font-medium text-[#182824]">
                      Verification &amp; Resolution Notes *
                    </label>
                    <Textarea
                      value={resolutionNotes}
                      onChange={(e) => setResolutionNotes(e.target.value)}
                      placeholder="Describe how recovery was confirmed and which actions succeeded..."
                      className="mt-1"
                    />
                  </div>
                  <div>
                    <label className="text-xs font-medium text-[#182824]">
                      Failed Attempts / Lessons to Remember (Optional)
                    </label>
                    <Input
                      value={failedAttemptNote}
                      onChange={(e) => setFailedAttemptNote(e.target.value)}
                      placeholder="e.g. Pod restarts did not clear upstream TLS stall"
                      className="mt-1"
                    />
                  </div>
                  <div className="flex flex-col sm:flex-row gap-4 text-xs">
                    <label className="inline-flex items-center gap-2 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={retainToMemory}
                        onChange={(e) => setRetainToMemory(e.target.checked)}
                      />
                      <span>
                        {API_CONFIG.useLiveBackend
                          ? 'Retain verified outcome to Hindsight Cloud'
                          : 'Retain verified outcome to Memory (Simulated)'}
                      </span>
                    </label>
                    <label className="inline-flex items-center gap-2 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={generatePostmortem}
                        onChange={(e) => setGeneratePostmortem(e.target.checked)}
                      />
                      <span>Generate Postmortem Report</span>
                    </label>
                  </div>
                  <div className="flex justify-end">
                    <Button
                      onClick={handleResolveSubmit}
                      disabled={!canOperate || resolveIncident.isPending}
                    >
                      <CheckCircle2 className="h-4 w-4" /> Confirm Verified Resolution
                    </Button>
                  </div>
                </CardContent>
              </Card>
            </div>
          )}
        </TabsContent>
      </Tabs>
    </div>
  )
}
