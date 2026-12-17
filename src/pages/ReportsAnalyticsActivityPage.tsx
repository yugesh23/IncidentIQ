import { useMemo, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { Activity, ArrowLeft, Database, Download, Edit3, FileText, Save } from 'lucide-react'
import { toast } from 'sonner'
import { PageHeader } from '@/components/shared/PageHeader'
import { SeverityBadge } from '@/components/shared/StatusBadges'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Input, Select, Textarea } from '@/components/ui/input'
import { EmptyState, ErrorState, PageLoadingSkeleton } from '@/components/ui/states'
import { useAuth } from '@/contexts/useAuth'
import { useIncidentIQMutations, useIncidentIQState } from '@/hooks/useIncidentIQData'
import { formatDateTime } from '@/lib/utils'

export function ReportsPage() {
  const { data: state, isLoading } = useIncidentIQState()

  if (isLoading || !state) {
    return <PageLoadingSkeleton />
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="Postmortems"
        description="Editable post-incident reports with verified root causes, failed attempts, timelines, and Markdown export."
        actions={
          <Button variant="outline" size="sm" asChild>
            <Link to="/app/analytics">
              <Activity className="h-3.5 w-3.5" /> Analytics
            </Link>
          </Button>
        }
      />

      {state.reports.length === 0 ? (
        <EmptyState
          title="No postmortems generated yet"
          description="Resolve an active incident or complete Step 9 of the Memory Impact Lab to generate a postmortem."
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {state.reports.map((rep) => (
            <Card key={rep.id}>
              <CardHeader>
                <div className="flex items-center justify-between gap-2">
                  <span className="font-mono text-xs font-semibold text-[#356859]">
                    {rep.id} · {rep.incidentId}
                  </span>
                  <SeverityBadge severity={rep.severity} compact />
                </div>
                <CardTitle className="text-base mt-1">{rep.title}</CardTitle>
                <CardDescription>
                  <span className="font-mono">{rep.serviceName}</span> · Duration:{' '}
                  {rep.durationMinutes}m · {formatDateTime(rep.createdAt)}
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-3 text-xs">
                <p className="text-[#566760] line-clamp-2">{rep.summary}</p>
                <div className="flex items-center justify-between pt-2 border-t border-[#EEF2EF]">
                  <span className="text-[#566760]">
                    Preventive Actions:{' '}
                    {rep.actionItems.filter((a) => a.status === 'Done').length}/
                    {rep.actionItems.length} done
                  </span>
                  <Button variant="outline" size="sm" asChild>
                    <Link to={`/app/reports/${rep.id}`}>Open Postmortem</Link>
                  </Button>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  )
}

export function ReportDetailPage() {
  const { id } = useParams<{ id: string }>()
  const { canOperate } = useAuth()
  const { data: state, isLoading } = useIncidentIQState()
  const { updateReportAction, updatePostmortem } = useIncidentIQMutations()

  const report = state?.reports.find((r) => r.id === id)
  const sourceIncident = state?.incidents.find((i) => i.id === report?.incidentId)

  const [editing, setEditing] = useState(false)
  const [summaryDraft, setSummaryDraft] = useState('')
  const [rootCauseDraft, setRootCauseDraft] = useState('')
  const [impactDraft, setImpactDraft] = useState('')

  if (isLoading || !state) {
    return <PageLoadingSkeleton />
  }

  if (!report) {
    return (
      <ErrorState
        title={`Postmortem ${id} not found`}
        description="The requested postmortem report does not exist in your local workspace."
        action={
          <Button variant="outline" size="sm" asChild>
            <Link to="/app/reports">Back to Postmortems</Link>
          </Button>
        }
      />
    )
  }

  const startEditing = () => {
    setSummaryDraft(report.summary)
    setRootCauseDraft(report.rootCause)
    setImpactDraft(report.customerImpact)
    setEditing(true)
  }

  const saveEdits = async () => {
    await updatePostmortem.mutateAsync({
      reportId: report.id,
      patch: {
        summary: summaryDraft,
        rootCause: rootCauseDraft,
        customerImpact: impactDraft,
      },
    })
    setEditing(false)
    toast.success(`Saved changes to ${report.id}`)
  }

  const exportMarkdown = () => {
    const md = [
      `# ${report.title}`,
      `- **Report ID:** ${report.id}`,
      `- **Incident:** ${report.incidentId}`,
      `- **Service:** ${report.serviceName}`,
      `- **Severity:** ${report.severity}`,
      `- **Duration:** ${report.durationMinutes}m`,
      '',
      '## Summary',
      report.summary,
      '',
      '## Confirmed Root Cause',
      report.rootCause,
      '',
      '## Business Impact',
      report.customerImpact,
      '',
      '## Successful Resolution',
      ...report.whatWorked.map((w) => `- ${w}`),
      '',
      '## Failed Attempts',
      ...report.whatFailed.map((f) => `- ${f}`),
      '',
      '## Preventive Actions',
      ...report.actionItems.map((a) => `- [${a.status}] ${a.task} (${a.owner})`),
    ].join('\n')

    const blob = new Blob([md], { type: 'text/markdown;charset=utf-8' })
    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = url
    link.download = `${report.id}-${report.incidentId}.md`
    link.click()
    URL.revokeObjectURL(url)
    toast.success(`Exported ${report.id}.md`)
  }

  return (
    <div className="space-y-6 max-w-4xl">
      <div className="flex items-center gap-2 text-xs text-[#566760]">
        <Link to="/app/reports" className="hover:text-[#182824] inline-flex items-center gap-1">
          <ArrowLeft className="h-3.5 w-3.5" /> Postmortems
        </Link>
        <span>/</span>
        <span className="font-mono text-[#182824]">{report.id}</span>
      </div>

      <PageHeader
        title={report.title}
        description={`Incident ${report.incidentId} on ${report.serviceName} · Duration: ${report.durationMinutes}m`}
        badge={
          <div className="flex items-center gap-2">
            <SeverityBadge severity={report.severity} compact />
            {report.memoryRecordId && (
              <Link to={`/app/memory?highlight=${report.memoryRecordId}`}>
                <Badge variant="default" className="font-mono">
                  <Database className="h-3 w-3" /> {report.memoryRecordId}
                </Badge>
              </Link>
            )}
          </div>
        }
        actions={
          <>
            {!editing ? (
              <Button variant="outline" size="sm" disabled={!canOperate} onClick={startEditing}>
                <Edit3 className="h-3.5 w-3.5" /> Edit Report
              </Button>
            ) : (
              <Button size="sm" onClick={saveEdits} disabled={!canOperate || updatePostmortem.isPending}>
                <Save className="h-3.5 w-3.5" /> Save Changes
              </Button>
            )}
            <Button variant="outline" size="sm" onClick={exportMarkdown}>
              <Download className="h-3.5 w-3.5" /> Export Markdown
            </Button>
            <Button variant="outline" size="sm" asChild>
              <Link to={`/app/incidents/${report.incidentId}`}>Source Incident</Link>
            </Button>
          </>
        }
      />

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <FileText className="h-4 w-4 text-[#356859]" /> Incident Report
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4 text-sm text-[#182824]">
          {editing ? (
            <div className="space-y-3 text-xs">
              <div>
                <label className="font-semibold text-[#182824]">Summary</label>
                <Textarea
                  value={summaryDraft}
                  onChange={(e) => setSummaryDraft(e.target.value)}
                  className="mt-1"
                />
              </div>
              <div>
                <label className="font-semibold text-[#182824]">Confirmed Root Cause</label>
                <Textarea
                  value={rootCauseDraft}
                  onChange={(e) => setRootCauseDraft(e.target.value)}
                  className="mt-1"
                />
              </div>
              <div>
                <label className="font-semibold text-[#182824]">Business Impact</label>
                <Input
                  value={impactDraft}
                  onChange={(e) => setImpactDraft(e.target.value)}
                  className="mt-1"
                />
              </div>
            </div>
          ) : (
            <>
              <p className="text-[#566760]">{report.summary}</p>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
                <div className="rounded-[8px] border border-[#DDE5E0] bg-[#F6F8F7] p-3">
                  <div className="font-semibold text-[#182824] mb-1">Confirmed Root Cause</div>
                  <p className="text-[#566760]">{report.rootCause}</p>
                </div>
                <div className="rounded-[8px] border border-[#DDE5E0] bg-[#F6F8F7] p-3">
                  <div className="font-semibold text-[#182824] mb-1">Business Impact</div>
                  <p className="text-[#566760]">{report.customerImpact}</p>
                </div>
              </div>
            </>
          )}

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
            <div className="rounded-[8px] border border-[#BBF7D0] bg-[#F0FDF4] p-3 space-y-1">
              <div className="font-semibold text-[#15803D]">Successful Fixes</div>
              {report.whatWorked.map((w, i) => (
                <p key={i} className="text-[#15803D]">
                  • {w}
                </p>
              ))}
            </div>
            <div className="rounded-[8px] border border-[#FECACA] bg-[#FEF2F2] p-3 space-y-1">
              <div className="font-semibold text-[#B91C1C]">Failed Attempts</div>
              {report.whatFailed.map((f, i) => (
                <p key={i} className="text-[#B91C1C]">
                  • {f}
                </p>
              ))}
            </div>
          </div>
        </CardContent>
      </Card>

      {sourceIncident && sourceIncident.timeline.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle>Incident Timeline</CardTitle>
          </CardHeader>
          <CardContent className="space-y-2.5 text-xs">
            {sourceIncident.timeline.map((ev) => (
              <div key={ev.id} className="flex items-start gap-3">
                <span className="font-mono text-[#566760] w-32 shrink-0">
                  {formatDateTime(ev.timestamp)}
                </span>
                <Badge variant="neutral">{ev.type}</Badge>
                <div>
                  <strong className="text-[#182824]">{ev.actor}:</strong>{' '}
                  <span className="text-[#566760]">{ev.summary}</span>
                </div>
              </div>
            ))}
          </CardContent>
        </Card>
      )}

      <Card>
        <CardHeader>
          <CardTitle>Preventive Actions</CardTitle>
          <CardDescription>Track follow-up hardening tasks</CardDescription>
        </CardHeader>
        <CardContent className="space-y-2.5">
          {report.actionItems.map((item) => (
            <div
              key={item.id}
              className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 rounded-[8px] border border-[#DDE5E0] p-3 text-xs"
            >
              <div>
                <div className="font-medium text-[#182824]">{item.task}</div>
                <div className="text-[#566760]">Owner: {item.owner}</div>
              </div>
              <Select
                aria-label={`Status for ${item.task}`}
                value={item.status}
                disabled={!canOperate}
                onChange={(e) => {
                  updateReportAction.mutate({
                    reportId: report.id,
                    actionId: item.id,
                    status: e.target.value as 'Open' | 'In Progress' | 'Done',
                  })
                  toast.success('Updated preventive action status.')
                }}
                className="w-36 h-8 text-xs"
              >
                <option value="Open">Open</option>
                <option value="In Progress">In Progress</option>
                <option value="Done">Done</option>
              </Select>
            </div>
          ))}
        </CardContent>
      </Card>
    </div>
  )
}

export function ActivityPage() {
  const { data: state, isLoading } = useIncidentIQState()
  const [incidentFilter, setIncidentFilter] = useState('ALL')
  const [operationFilter, setOperationFilter] = useState('ALL')
  const [userFilter, setUserFilter] = useState('ALL')

  const actors = useMemo(
    () => Array.from(new Set((state?.activity ?? []).map((a) => a.actor))),
    [state?.activity],
  )
  const incidentRefs = useMemo(
    () =>
      Array.from(
        new Set(
          (state?.activity ?? [])
            .map((a) => a.targetId)
            .filter((t): t is string => Boolean(t && t.startsWith('INC-'))),
        ),
      ),
    [state?.activity],
  )

  const filtered = useMemo(() => {
    return (state?.activity ?? []).filter((ev) => {
      const mInc = incidentFilter === 'ALL' || ev.targetId === incidentFilter
      const mOp = operationFilter === 'ALL' || ev.category === operationFilter
      const mUser = userFilter === 'ALL' || ev.actor === userFilter
      return mInc && mOp && mUser
    })
  }, [state?.activity, incidentFilter, operationFilter, userFilter])

  if (isLoading || !state) {
    return <PageLoadingSkeleton />
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="Activity Log"
        description="Chronological audit trail across incidents, investigations, memory retention, and workspace settings."
      />

      <Card>
        <CardContent className="p-4 flex flex-wrap gap-3">
          <Select
            aria-label="Filter activity by incident"
            value={incidentFilter}
            onChange={(e) => setIncidentFilter(e.target.value)}
            className="w-40"
          >
            <option value="ALL">All Incidents</option>
            {incidentRefs.map((id) => (
              <option key={id} value={id}>
                {id}
              </option>
            ))}
          </Select>
          <Select
            aria-label="Filter activity by operation"
            value={operationFilter}
            onChange={(e) => setOperationFilter(e.target.value)}
            className="w-44"
          >
            <option value="ALL">All Operations</option>
            <option value="incident">Incident</option>
            <option value="investigation">Investigation</option>
            <option value="memory">Memory</option>
            <option value="simulator">Simulator</option>
            <option value="playbook">Playbook</option>
            <option value="settings">Settings</option>
          </Select>
          <Select
            aria-label="Filter activity by user"
            value={userFilter}
            onChange={(e) => setUserFilter(e.target.value)}
            className="w-56"
          >
            <option value="ALL">All Users / Actors</option>
            {actors.map((act) => (
              <option key={act} value={act}>
                {act}
              </option>
            ))}
          </Select>
        </CardContent>
      </Card>

      {filtered.length === 0 ? (
        <EmptyState
          title="No activity events match your filters"
          description="Adjust incident, operation, or user filters to inspect earlier audit entries."
        />
      ) : (
        <Card>
          <CardContent className="p-0 divide-y divide-[#EEF2EF]">
            {filtered.map((ev) => (
              <div
                key={ev.id}
                className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 px-5 py-3.5 text-xs"
              >
                <div className="flex items-start sm:items-center gap-3">
                  <Activity className="h-4 w-4 text-[#356859] shrink-0" />
                  <div>
                    <span className="font-semibold text-[#182824]">{ev.actor}</span>{' '}
                    <span className="text-[#566760]">{ev.action}</span>
                  </div>
                </div>
                <div className="flex items-center gap-2.5 shrink-0">
                  <Badge variant="neutral">{ev.category}</Badge>
                  {ev.targetId && ev.targetId.startsWith('INC-') && (
                    <Link
                      to={`/app/incidents/${ev.targetId}`}
                      className="font-mono text-[#356859] hover:underline"
                    >
                      {ev.targetId}
                    </Link>
                  )}
                  {ev.targetId && ev.targetId.startsWith('PM-') && (
                    <Link
                      to={`/app/reports/${ev.targetId}`}
                      className="font-mono text-[#356859] hover:underline"
                    >
                      {ev.targetId}
                    </Link>
                  )}
                  <span className="font-mono text-[#566760]">{formatDateTime(ev.timestamp)}</span>
                </div>
              </div>
            ))}
          </CardContent>
        </Card>
      )}
    </div>
  )
}
