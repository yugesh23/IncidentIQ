import { useMemo, useState } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import {
  ArrowUpDown,
  Bell,
  BrainCircuit,
  Edit3,
  Eye,
  MoreHorizontal,
  Plus,
  Search,
  Trash2,
} from 'lucide-react'
import { toast } from 'sonner'
import { PageHeader } from '@/components/shared/PageHeader'
import { SeverityBadge, StatusBadge } from '@/components/shared/StatusBadges'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Drawer, DrawerContent } from '@/components/ui/drawer'
import { Input, Select, Textarea } from '@/components/ui/input'
import { EmptyState, ErrorState, PageLoadingSkeleton } from '@/components/ui/states'
import { useAuth } from '@/contexts/useAuth'
import { useIncidentIQMutations, useIncidentIQState } from '@/hooks/useIncidentIQData'
import { formatRelativeTime } from '@/lib/utils'
import type { Incident, IncidentSeverity, IncidentStatus } from '@/types/incident'

const PAGE_SIZE = 8

export function IncidentsPage() {
  const { canOperate, isAdmin } = useAuth()
  const { data: state, isLoading, isError, refetch } = useIncidentIQState()
  const { updateIncident, deleteIncident } = useIncidentIQMutations()
  const navigate = useNavigate()
  const [searchParams] = useSearchParams()

  const initialSeverity = (searchParams.get('severity') as IncidentSeverity) || 'ALL'
  const initialFilter = searchParams.get('filter') === 'active' ? 'ACTIVE' : 'ALL'

  const [search, setSearch] = useState('')
  const [severityFilter, setSeverityFilter] = useState<'ALL' | IncidentSeverity>(
    ['P1', 'P2', 'P3', 'P4'].includes(initialSeverity) ? initialSeverity : 'ALL',
  )
  const [statusFilter, setStatusFilter] = useState<'ALL' | 'ACTIVE' | IncidentStatus>(initialFilter)
  const [serviceFilter, setServiceFilter] = useState('ALL')
  const [sortField, setSortField] = useState<'updatedAt' | 'severity'>('updatedAt')
  const [sortAsc, setSortAsc] = useState(false)
  const [page, setPage] = useState(1)

  const [openMenuId, setOpenMenuId] = useState<string | null>(null)
  const [previewIncident, setPreviewIncident] = useState<Incident | null>(null)

  const [editingIncident, setEditingIncident] = useState<Incident | null>(null)
  const [editTitle, setEditTitle] = useState('')
  const [editSeverity, setEditSeverity] = useState<IncidentSeverity>('P2')
  const [editStatus, setEditStatus] = useState<IncidentStatus>('Investigating')
  const [editResponder, setEditResponder] = useState('')
  const [editResolutionNotes, setEditResolutionNotes] = useState('')

  const [deletingIncident, setDeletingIncident] = useState<Incident | null>(null)

  const serviceOptions = useMemo(
    () => Array.from(new Set((state?.incidents ?? []).map((i) => i.serviceName))),
    [state?.incidents],
  )

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase()
    const list = (state?.incidents ?? []).filter((inc) => {
      const matchesQ =
        !q ||
        inc.id.toLowerCase().includes(q) ||
        inc.title.toLowerCase().includes(q) ||
        inc.serviceName.toLowerCase().includes(q) ||
        inc.assignedResponder.toLowerCase().includes(q)
      const matchesSev = severityFilter === 'ALL' || inc.severity === severityFilter
      const matchesStatus =
        statusFilter === 'ALL'
          ? true
          : statusFilter === 'ACTIVE'
            ? inc.status !== 'Resolved'
            : inc.status === statusFilter
      const matchesService = serviceFilter === 'ALL' || inc.serviceName === serviceFilter
      return matchesQ && matchesSev && matchesStatus && matchesService
    })

    return [...list].sort((a, b) => {
      if (sortField === 'severity') {
        const weight = { P1: 1, P2: 2, P3: 3, P4: 4 }
        return sortAsc
          ? weight[b.severity] - weight[a.severity]
          : weight[a.severity] - weight[b.severity]
      }
      const timeA = new Date(a.updatedAt ?? a.createdAt).getTime()
      const timeB = new Date(b.updatedAt ?? b.createdAt).getTime()
      return sortAsc ? timeA - timeB : timeB - timeA
    })
  }, [state?.incidents, search, severityFilter, statusFilter, serviceFilter, sortField, sortAsc])

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE))
  const safePage = Math.min(page, totalPages)
  const paginated = filtered.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE)

  const openEdit = (inc: Incident) => {
    setOpenMenuId(null)
    setEditingIncident(inc)
    setEditTitle(inc.title)
    setEditSeverity(inc.severity)
    setEditStatus(inc.status)
    setEditResponder(inc.assignedResponder)
    setEditResolutionNotes(inc.resolutionNotes)
  }

  const saveEdit = async () => {
    if (!editingIncident) return
    await updateIncident.mutateAsync({
      id: editingIncident.id,
      patch: {
        title: editTitle,
        severity: editSeverity,
        status: editStatus,
        assignedResponder: editResponder,
        resolutionNotes: editResolutionNotes,
      },
    })
    toast.success(`Updated incident ${editingIncident.id}`)
    setEditingIncident(null)
  }

  const confirmDelete = async () => {
    if (!deletingIncident) return
    await deleteIncident.mutateAsync(deletingIncident.id)
    toast.success(`Deleted demo incident ${deletingIncident.id}`)
    setDeletingIncident(null)
  }

  if (isLoading) {
    return <PageLoadingSkeleton />
  }

  if (isError || !state) {
    return (
      <ErrorState
        description="Unable to load incidents."
        action={
          <Button variant="outline" size="sm" onClick={() => refetch()}>
            Retry
          </Button>
        }
      />
    )
  }

  return (
    <div className="space-y-5">
      <PageHeader
        title="Incidents"
        description="Track active failures, inspect alerts and logs, and launch memory-assisted investigations."
        actions={
          <>
            <Button variant="outline" size="sm" asChild>
              <Link to="/app/alerts">
                <Bell className="h-3.5 w-3.5" /> Alerts (
                {state.alerts.filter((a) => a.status === 'Firing').length})
              </Link>
            </Button>
            <Button size="sm" asChild>
              <Link to="/app/incidents/new">
                <Plus className="h-3.5 w-3.5" /> Create Incident
              </Link>
            </Button>
          </>
        }
      />

      <Card>
        <CardContent className="p-4 flex flex-col lg:flex-row gap-3 items-stretch lg:items-center justify-between">
          <div className="relative flex-1 max-w-sm">
            <Search className="pointer-events-none absolute left-2.5 top-1/2 -translate-y-1/2 h-4 w-4 text-[#8A9A93]" />
            <Input
              value={search}
              onChange={(e) => {
                setSearch(e.target.value)
                setPage(1)
              }}
              placeholder="Search title, ID, service, responder..."
              className="pl-8"
            />
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <Select
              aria-label="Filter status"
              value={statusFilter}
              onChange={(e) => {
                setStatusFilter(e.target.value as 'ALL' | 'ACTIVE' | IncidentStatus)
                setPage(1)
              }}
              className="w-36"
            >
              <option value="ALL">All Statuses</option>
              <option value="ACTIVE">Open / Active</option>
              <option value="Detected">Detected</option>
              <option value="Investigating">Investigating</option>
              <option value="Identified">Identified</option>
              <option value="Mitigating">Mitigating</option>
              <option value="Monitoring">Monitoring</option>
              <option value="Resolved">Resolved</option>
            </Select>

            <Select
              aria-label="Filter severity"
              value={severityFilter}
              onChange={(e) => {
                setSeverityFilter(e.target.value as 'ALL' | IncidentSeverity)
                setPage(1)
              }}
              className="w-36"
            >
              <option value="ALL">All Severities</option>
              <option value="P1">P1 — Critical</option>
              <option value="P2">P2 — High</option>
              <option value="P3">P3 — Medium</option>
              <option value="P4">P4 — Low</option>
            </Select>

            <Select
              aria-label="Filter service"
              value={serviceFilter}
              onChange={(e) => {
                setServiceFilter(e.target.value)
                setPage(1)
              }}
              className="w-44"
            >
              <option value="ALL">All Services</option>
              {serviceOptions.map((svc) => (
                <option key={svc} value={svc}>
                  {svc}
                </option>
              ))}
            </Select>

            <Button
              variant="outline"
              size="sm"
              onClick={() => {
                if (sortField === 'updatedAt') setSortAsc((p) => !p)
                else {
                  setSortField('updatedAt')
                  setSortAsc(false)
                }
              }}
            >
              <ArrowUpDown className="h-3.5 w-3.5" /> Updated
            </Button>
            <Button
              variant="outline"
              size="sm"
              onClick={() => {
                if (sortField === 'severity') setSortAsc((p) => !p)
                else {
                  setSortField('severity')
                  setSortAsc(false)
                }
              }}
            >
              <ArrowUpDown className="h-3.5 w-3.5" /> Severity
            </Button>
          </div>
        </CardContent>
      </Card>

      {paginated.length === 0 ? (
        <EmptyState
          title="No incidents match these filters"
          description="Clear or adjust your status, severity, or service filters, or create a new incident."
          action={
            <Button
              variant="outline"
              size="sm"
              onClick={() => {
                setSearch('')
                setSeverityFilter('ALL')
                setStatusFilter('ALL')
                setServiceFilter('ALL')
              }}
            >
              Clear Filters
            </Button>
          }
        />
      ) : (
        <>
          <Card className="hidden md:block">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-[#DDE5E0] bg-[#F6F8F7] text-[#566760]">
                <tr>
                  <th className="px-4 py-3 font-semibold">Incident</th>
                  <th className="px-4 py-3 font-semibold w-44">Severity &amp; Status</th>
                  <th className="px-4 py-3 font-semibold w-44">Service</th>
                  <th className="px-4 py-3 font-semibold w-36">Responder</th>
                  <th className="px-4 py-3 font-semibold w-28">Updated</th>
                  <th className="px-4 py-3 font-semibold text-right w-24">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#EEF2EF]">
                {paginated.map((inc) => (
                  <tr key={inc.id} className="hover:bg-[#F6F8F7]/70 transition-colors">
                    <td className="px-4 py-3.5 align-top">
                      <div className="flex items-start gap-2">
                        <Link
                          to={`/app/incidents/${inc.id}`}
                          className="font-mono text-xs font-semibold text-[#356859] hover:underline shrink-0 mt-0.5"
                        >
                          {inc.id}
                        </Link>
                        <Link
                          to={`/app/incidents/${inc.id}`}
                          className="text-sm font-medium text-[#182824] hover:text-[#356859] leading-snug"
                        >
                          {inc.title}
                        </Link>
                      </div>
                    </td>
                    <td className="px-4 py-3.5 align-top">
                      <div className="flex items-center gap-1.5 flex-wrap">
                        <SeverityBadge severity={inc.severity} compact />
                        <StatusBadge status={inc.status} />
                      </div>
                    </td>
                    <td className="px-4 py-3.5 align-top font-mono text-[#182824]">
                      {inc.serviceName}
                    </td>
                    <td className="px-4 py-3.5 align-top text-[#566760]">
                      {inc.assignedResponder}
                    </td>
                    <td className="px-4 py-3.5 align-top text-[#566760] whitespace-nowrap">
                      {formatRelativeTime(inc.updatedAt ?? inc.createdAt)}
                    </td>
                    <td className="px-4 py-3.5 align-top text-right">
                      <div className="relative inline-flex items-center gap-1">
                        <Button
                          variant="ghost"
                          size="icon"
                          className="h-8 w-8"
                          onClick={() => setPreviewIncident(inc)}
                          aria-label={`Quick preview ${inc.id}`}
                          title="Quick preview"
                        >
                          <Eye className="h-3.5 w-3.5" />
                        </Button>
                        <Button
                          variant="ghost"
                          size="icon"
                          className="h-8 w-8"
                          onClick={() =>
                            setOpenMenuId((prev) => (prev === inc.id ? null : inc.id))
                          }
                          aria-label={`Actions for ${inc.id}`}
                        >
                          <MoreHorizontal className="h-4 w-4" />
                        </Button>

                        {openMenuId === inc.id && (
                          <div className="absolute right-0 top-9 z-30 w-44 rounded-[8px] border border-[#DDE5E0] bg-white shadow-lg p-1.5 text-left">
                            <button
                              type="button"
                              onClick={() => {
                                setOpenMenuId(null)
                                navigate(`/app/incidents/${inc.id}`)
                              }}
                              className="w-full flex items-center gap-2 rounded-[6px] px-2.5 py-1.5 text-xs text-[#182824] hover:bg-[#F6F8F7] cursor-pointer"
                            >
                              <Eye className="h-3.5 w-3.5" /> View Details
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                setOpenMenuId(null)
                                navigate(`/app/investigate/${inc.id}`)
                              }}
                              className="w-full flex items-center gap-2 rounded-[6px] px-2.5 py-1.5 text-xs text-[#356859] font-medium hover:bg-[#E3EFE9] cursor-pointer"
                            >
                              <BrainCircuit className="h-3.5 w-3.5" /> Investigate
                            </button>
                            {canOperate && (
                              <button
                                type="button"
                                onClick={() => openEdit(inc)}
                                className="w-full flex items-center gap-2 rounded-[6px] px-2.5 py-1.5 text-xs text-[#182824] hover:bg-[#F6F8F7] cursor-pointer"
                              >
                                <Edit3 className="h-3.5 w-3.5" /> Edit Incident
                              </button>
                            )}
                            {isAdmin && (
                              <button
                                type="button"
                                onClick={() => {
                                  setOpenMenuId(null)
                                  setDeletingIncident(inc)
                                }}
                                className="w-full flex items-center gap-2 rounded-[6px] px-2.5 py-1.5 text-xs text-[#B91C1C] hover:bg-[#FEF2F2] cursor-pointer"
                              >
                                <Trash2 className="h-3.5 w-3.5" /> Delete
                              </button>
                            )}
                          </div>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </Card>

          <div className="md:hidden space-y-3">
            {paginated.map((inc) => (
              <Card key={inc.id}>
                <CardContent className="p-4 space-y-2.5 text-xs">
                  <div className="flex items-center justify-between gap-2">
                    <Link
                      to={`/app/incidents/${inc.id}`}
                      className="font-mono font-semibold text-[#356859]"
                    >
                      {inc.id}
                    </Link>
                    <div className="flex items-center gap-1.5">
                      <SeverityBadge severity={inc.severity} compact />
                      <StatusBadge status={inc.status} />
                    </div>
                  </div>
                  <Link
                    to={`/app/incidents/${inc.id}`}
                    className="block text-sm font-medium text-[#182824]"
                  >
                    {inc.title}
                  </Link>
                  <div className="text-[#566760]">
                    <span className="font-mono">{inc.serviceName}</span> · {inc.assignedResponder} ·{' '}
                    {formatRelativeTime(inc.updatedAt ?? inc.createdAt)}
                  </div>
                  <div className="flex items-center gap-2 pt-1">
                    <Button size="sm" asChild>
                      <Link to={`/app/investigate/${inc.id}`}>Investigate</Link>
                    </Button>
                    <Button size="sm" variant="outline" disabled={!canOperate} onClick={() => openEdit(inc)}>
                      Edit
                    </Button>
                    <Button
                      size="sm"
                      variant="ghost"
                      disabled={!isAdmin}
                      onClick={() => setDeletingIncident(inc)}
                      aria-label={`Delete ${inc.id}`}
                    >
                      <Trash2 className="h-3.5 w-3.5 text-[#B91C1C]" />
                    </Button>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>

          <div className="flex items-center justify-between text-xs text-[#566760] px-1">
            <span>
              Showing {paginated.length} of {filtered.length} incident
              {filtered.length === 1 ? '' : 's'}
            </span>
            <div className="flex items-center gap-2">
              <Button
                variant="outline"
                size="sm"
                disabled={safePage <= 1}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
              >
                Previous
              </Button>
              <span>
                Page {safePage} of {totalPages}
              </span>
              <Button
                variant="outline"
                size="sm"
                disabled={safePage >= totalPages}
                onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
              >
                Next
              </Button>
            </div>
          </div>
        </>
      )}

      <Drawer open={Boolean(previewIncident)} onOpenChange={(o) => !o && setPreviewIncident(null)}>
        <DrawerContent>
          {previewIncident && (
            <div className="flex flex-col h-full">
              <div className="border-b border-[#DDE5E0] px-6 py-5 pr-12 space-y-2">
                <div className="flex items-center gap-2">
                  <span className="font-mono text-xs font-semibold text-[#356859]">
                    {previewIncident.id}
                  </span>
                  <SeverityBadge severity={previewIncident.severity} compact />
                  <StatusBadge status={previewIncident.status} />
                </div>
                <h2 className="font-display text-base font-bold text-[#182824]">
                  {previewIncident.title}
                </h2>
              </div>
              <div className="flex-1 overflow-y-auto p-6 space-y-4 text-xs">
                <div>
                  <div className="font-semibold text-[#566760] uppercase mb-1">Summary</div>
                  <p className="text-sm text-[#182824]">{previewIncident.summary}</p>
                </div>
                <div>
                  <div className="font-semibold text-[#566760] uppercase mb-1">Business Impact</div>
                  <p className="text-[#566760]">{previewIncident.businessImpact}</p>
                </div>
                {previewIncident.logs[0] && (
                  <div>
                    <div className="font-semibold text-[#566760] uppercase mb-1">Latest Log</div>
                    <div className="rounded-[8px] border border-[#DDE5E0] bg-[#F6F8F7] p-3 font-mono text-[11px]">
                      {previewIncident.logs[0].message}
                    </div>
                  </div>
                )}
              </div>
              <div className="border-t border-[#DDE5E0] p-4 flex items-center justify-end gap-2">
                <Button variant="outline" size="sm" asChild>
                  <Link to={`/app/incidents/${previewIncident.id}`}>Full Detail Page</Link>
                </Button>
                <Button size="sm" asChild>
                  <Link to={`/app/investigate/${previewIncident.id}`}>
                    <BrainCircuit className="h-3.5 w-3.5" /> Investigate
                  </Link>
                </Button>
              </div>
            </div>
          )}
        </DrawerContent>
      </Drawer>

      <Dialog open={Boolean(editingIncident)} onOpenChange={(o) => !o && setEditingIncident(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Edit Incident {editingIncident?.id}</DialogTitle>
            <DialogDescription>
              Update triage metadata, severity, workflow status, or responder assignment.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-3">
            <div>
              <label className="text-xs font-medium text-[#182824]">Incident Title</label>
              <Input
                value={editTitle}
                onChange={(e) => setEditTitle(e.target.value)}
                className="mt-1"
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="text-xs font-medium text-[#182824]">Severity</label>
                <Select
                  value={editSeverity}
                  onChange={(e) => setEditSeverity(e.target.value as IncidentSeverity)}
                  className="mt-1"
                >
                  <option value="P1">P1 — Critical</option>
                  <option value="P2">P2 — High</option>
                  <option value="P3">P3 — Medium</option>
                  <option value="P4">P4 — Low</option>
                </Select>
              </div>
              <div>
                <label className="text-xs font-medium text-[#182824]">Status</label>
                <Select
                  value={editStatus}
                  onChange={(e) => setEditStatus(e.target.value as IncidentStatus)}
                  className="mt-1"
                >
                  <option value="Detected">Detected</option>
                  <option value="Investigating">Investigating</option>
                  <option value="Identified">Identified</option>
                  <option value="Mitigating">Mitigating</option>
                  <option value="Monitoring">Monitoring</option>
                  <option value="Resolved">Resolved</option>
                </Select>
              </div>
            </div>
            <div>
              <label className="text-xs font-medium text-[#182824]">Assigned Responder</label>
              <Input
                value={editResponder}
                onChange={(e) => setEditResponder(e.target.value)}
                className="mt-1"
              />
            </div>
            <div>
              <label className="text-xs font-medium text-[#182824]">Resolution Notes</label>
              <Textarea
                value={editResolutionNotes}
                onChange={(e) => setEditResolutionNotes(e.target.value)}
                className="mt-1"
                placeholder="Optional operational resolution notes..."
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setEditingIncident(null)}>
              Cancel
            </Button>
            <Button onClick={saveEdit} disabled={updateIncident.isPending}>
              Save Changes
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog
        open={Boolean(deletingIncident)}
        onOpenChange={(o) => !o && setDeletingIncident(null)}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Delete Demo Incident {deletingIncident?.id}?</DialogTitle>
            <DialogDescription>
              This removes the synthetic incident record from local browser storage. Verified
              memories already stored remain preserved.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="outline" onClick={() => setDeletingIncident(null)}>
              Cancel
            </Button>
            <Button
              variant="destructive"
              onClick={confirmDelete}
              disabled={deleteIncident.isPending}
            >
              Confirm Delete
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}
