import { useMemo, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import {
  AlertTriangle,
  ArrowRight,
  BookOpen,
  BrainCircuit,
  Check,
  CheckCircle2,
  Cloud,
  CloudOff,
  Copy,
  Database,
  GitBranch,
  Loader2,
  Plus,
  RefreshCw,
  Search,
  ShieldCheck,
  Sparkles,
} from 'lucide-react'
import { toast } from 'sonner'
import { MarkdownRenderer } from '@/components/shared/MarkdownRenderer'
import { PageHeader } from '@/components/shared/PageHeader'
import { SimulatedBadge } from '@/components/shared/StatusBadges'
import { API_CONFIG } from '@/config/env'
import { useAuth } from '@/contexts/useAuth'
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
import { Input, Select, Textarea } from '@/components/ui/input'
import { EmptyState, ErrorState, PageLoadingSkeleton } from '@/components/ui/states'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { useIncidentIQMutations, useIncidentIQState } from '@/hooks/useIncidentIQData'
import { formatDateTime } from '@/lib/utils'

const DEFAULT_REFLECTION_QUERY =
  'Identify recurring incident patterns, successful resolutions, failed attempts and preventive recommendations.'

export function MemoryExplorerPage() {
  const { canOperate } = useAuth()
  const { data: state, isLoading, isError, refetch } = useIncidentIQState()
  const { resolveIncident, generateReflection } = useIncidentIQMutations()
  const [searchParams] = useSearchParams()
  const highlightId = searchParams.get('highlight')

  const [search, setSearch] = useState('')
  const [serviceFilter, setServiceFilter] = useState('ALL')
  const [memoryTypeFilter, setMemoryTypeFilter] = useState<'ALL' | 'Retain' | 'Recall' | 'Reflect'>(
    'ALL',
  )
  const [selectedMemoryId, setSelectedMemoryId] = useState<string | null>(highlightId)
  const [reflectionQuery, setReflectionQuery] = useState(DEFAULT_REFLECTION_QUERY)
  const [copiedReflection, setCopiedReflection] = useState(false)

  const [retainOpen, setRetainOpen] = useState(false)
  const [retainIncidentId, setRetainIncidentId] = useState('')
  const [retainRootCause, setRetainRootCause] = useState('')
  const [retainOutcome, setRetainOutcome] = useState('')
  const [retainFailed, setRetainFailed] = useState('')

  const filteredMemories = useMemo(() => {
    const q = search.trim().toLowerCase()
    return (state?.memories ?? []).filter((m) => {
      const matchesService = serviceFilter === 'ALL' || m.serviceName === serviceFilter
      const matchesType =
        memoryTypeFilter === 'ALL' ||
        (memoryTypeFilter === 'Retain' && m.createdAt.length > 0) ||
        (memoryTypeFilter === 'Recall' && m.relatedIncidentIds.length > 0) ||
        (memoryTypeFilter === 'Reflect' && m.lessonsLearned.length > 0)
      const matchesQuery =
        !q ||
        m.id.toLowerCase().includes(q) ||
        m.title.toLowerCase().includes(q) ||
        m.confirmedRootCause.toLowerCase().includes(q) ||
        m.tags.some((t) => t.toLowerCase().includes(q))
      return matchesService && matchesType && matchesQuery
    })
  }, [state?.memories, search, serviceFilter, memoryTypeFilter])

  const selectedMemory = useMemo(() => {
    if (!state || state.memories.length === 0) return undefined
    return (
      state.memories.find((m) => m.id === (selectedMemoryId ?? highlightId)) ??
      filteredMemories[0] ??
      state.memories[0]
    )
  }, [state, selectedMemoryId, highlightId, filteredMemories])

  const activeIncidentsForRetain = useMemo(
    () => (state?.incidents ?? []).filter((i) => !i.memoryRetained),
    [state?.incidents],
  )

  const memoryActivityEvents = useMemo(
    () =>
      (state?.activity ?? []).filter(
        (a) => a.category === 'memory' || a.category === 'investigation',
      ),
    [state?.activity],
  )

  const handleRetainSubmit = async () => {
    const target = state?.incidents.find((i) => i.id === retainIncidentId)
    if (!target) {
      toast.error('Select an incident to verify and retain.')
      return
    }
    if (!retainRootCause.trim() || !retainOutcome.trim()) {
      toast.error('Confirmed root cause and verified outcome are required.')
      return
    }
    const res = await resolveIncident.mutateAsync({
      incidentId: target.id,
      confirmedRootCause: retainRootCause.trim(),
      resolutionNotes: retainOutcome.trim(),
      successfulActions: [retainOutcome.trim()],
      failedAttempts: retainFailed.trim() ? [retainFailed.trim()] : [],
      retainToMemory: true,
      generatePostmortem: false,
    })
    setRetainOpen(false)
    setRetainRootCause('')
    setRetainOutcome('')
    setRetainFailed('')
    if (res.createdMemory) {
      setSelectedMemoryId(res.createdMemory.id)
      toast.success(`Verified incident experience retained as ${res.createdMemory.id}.`)
    }
  }

  if (isLoading) {
    return <PageLoadingSkeleton />
  }

  if (isError || !state) {
    return (
      <ErrorState
        description="Unable to load Operational Memory."
        action={
          <Button variant="outline" size="sm" onClick={() => refetch()}>
            Retry
          </Button>
        }
      />
    )
  }

  const servicesInMemory = Array.from(new Set(state.memories.map((m) => m.serviceName)))

  return (
    <div className="space-y-6">
      <PageHeader
        title="Operational Memory"
        description="Hindsight-inspired Retain, Recall, and Reflect workflow turning verified incident resolutions into durable organizational knowledge."
        actions={
          <>
            <Button variant="outline" size="sm" asChild>
              <Link to="/app/playbooks">
                <BookOpen className="h-3.5 w-3.5" /> Playbooks
              </Link>
            </Button>
            <Button
              size="sm"
              onClick={() => {
                setRetainIncidentId(activeIncidentsForRetain[0]?.id ?? '')
                setRetainOpen(true)
              }}
              disabled={!canOperate || activeIncidentsForRetain.length === 0}
              title={canOperate ? undefined : 'Responder or Admin role required'}
            >
              <Plus className="h-3.5 w-3.5" /> Verify &amp; Retain Memory
            </Button>
          </>
        }
      />

      {/* Integration & Verification Status Strip */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        <Card className="lg:col-span-4">
          <CardContent className="p-4 flex items-center justify-between">
            <div>
              <div className="text-xs text-[#566760]">Verified Stored Memories</div>
              <div
                className="font-display text-2xl font-bold text-[#356859] mt-0.5"
                data-testid="memory-count"
              >
                {state.memories.length}
              </div>
              <div className="text-[11px] text-[#566760]">
                Unverified AI hypotheses never retained
              </div>
            </div>
            <Database className="h-8 w-8 text-[#356859]/25" />
          </CardContent>
        </Card>

        <Card className="lg:col-span-8">
          <CardContent className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
            {API_CONFIG.useLiveBackend ? (
              <div className="space-y-1.5">
                <div className="flex items-center gap-2 flex-wrap">
                  <Badge variant="default" className="gap-1">
                    <Cloud className="h-3 w-3" /> Live Backend Mode ({API_CONFIG.baseUrl})
                  </Badge>
                  <Badge variant="info">Hindsight Cloud Reflect Ready</Badge>
                </div>
                <p className="text-[#566760]">
                  Connected to the FastAPI backend for live Hindsight Reflect synthesis. Any
                  incident records marked as synthetic remain labeled separately from Hindsight
                  Cloud outputs.
                </p>
              </div>
            ) : (
              <div className="space-y-1.5">
                <div className="flex items-center gap-2 flex-wrap">
                  <Badge variant="default">Simulated Local Memory (Active)</Badge>
                  <Badge variant="critical" className="gap-1">
                    <CloudOff className="h-3 w-3" /> Hindsight Cloud: Disconnected
                  </Badge>
                  <Badge variant="warning">Groq / FastAPI: Disconnected</Badge>
                </div>
                <p className="text-[#566760]">
                  Memory Retain, Recall, and Reflect are currently simulated via browser
                  localStorage. Live Hindsight Cloud sync activates when{' '}
                  <code className="font-mono">VITE_USE_LIVE_API=true</code> is enabled with FastAPI.
                </p>
              </div>
            )}
            <Link
              to="/app/integrations"
              className="text-xs font-medium text-[#356859] hover:underline shrink-0"
            >
              Integration Health →
            </Link>
          </CardContent>
        </Card>
      </div>

      {/* Search & Filters */}
      <Card>
        <CardContent className="p-4 flex flex-col lg:flex-row gap-3 items-stretch lg:items-center justify-between">
          <div className="relative flex-1 max-w-md">
            <Search className="pointer-events-none absolute left-2.5 top-1/2 -translate-y-1/2 h-4 w-4 text-[#8A9A93]" />
            <Input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search memories by ID, service, root cause, or tag..."
              className="pl-8"
            />
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <Select
              aria-label="Filter memories by service"
              value={serviceFilter}
              onChange={(e) => setServiceFilter(e.target.value)}
              className="w-48"
            >
              <option value="ALL">All Services</option>
              {servicesInMemory.map((svc) => (
                <option key={svc} value={svc}>
                  {svc}
                </option>
              ))}
            </Select>
            <Select
              aria-label="Filter by memory operation"
              value={memoryTypeFilter}
              onChange={(e) =>
                setMemoryTypeFilter(e.target.value as 'ALL' | 'Retain' | 'Recall' | 'Reflect')
              }
              className="w-44"
            >
              <option value="ALL">All Hindsight Stages</option>
              <option value="Retain">Retain (Verified)</option>
              <option value="Recall">Recall (Linked)</option>
              <option value="Reflect">Reflect (Lessons)</option>
            </Select>
          </div>
        </CardContent>
      </Card>

      <Tabs defaultValue="history">
        <TabsList>
          <TabsTrigger value="history">
            Incident History ({filteredMemories.length})
          </TabsTrigger>
          <TabsTrigger value="lessons">
            Lessons Learned ({state.reflectPatterns.length})
          </TabsTrigger>
          <TabsTrigger value="activity">
            Memory Activity ({memoryActivityEvents.length})
          </TabsTrigger>
        </TabsList>

        <TabsContent value="history" className="space-y-5">
          {filteredMemories.length === 0 ? (
            <EmptyState
              title="No verified memories match your search"
              description="Try clearing your search or service filter, or verify an active incident resolution to retain a new memory."
            />
          ) : (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
              <div className="lg:col-span-5 space-y-2.5">
                {filteredMemories.map((mem) => {
                  const isSelected = selectedMemory?.id === mem.id
                  return (
                    <button
                      key={mem.id}
                      type="button"
                      onClick={() => setSelectedMemoryId(mem.id)}
                      className={`w-full text-left rounded-[10px] border p-4 transition-colors duration-150 cursor-pointer ${
                        isSelected
                          ? 'border-[#356859] bg-[#E3EFE9]/65'
                          : 'border-[#DDE5E0] bg-white hover:bg-[#F6F8F7]'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-mono text-xs font-semibold text-[#356859]">
                          {mem.id} · {mem.incidentId}
                        </span>
                        <Badge variant="success">Verified</Badge>
                      </div>
                      <div className="mt-1.5 text-sm font-semibold text-[#182824]">
                        {mem.title}
                      </div>
                      <div className="mt-2 flex items-center justify-between text-[11px] text-[#566760]">
                        <span className="font-mono">{mem.serviceName}</span>
                        <span>{formatDateTime(mem.createdAt)}</span>
                      </div>
                    </button>
                  )
                })}
              </div>

              <div className="lg:col-span-7 space-y-5">
                {selectedMemory && (
                  <Card>
                    <CardHeader>
                      <div className="flex items-center justify-between flex-wrap gap-2">
                        <div className="flex items-center gap-2">
                          <span className="font-mono text-sm font-semibold text-[#356859]">
                            {selectedMemory.id}
                          </span>
                          <Badge variant="success">Verified Retention</Badge>
                        </div>
                        <SimulatedBadge
                          label={
                            API_CONFIG.useLiveBackend
                              ? selectedMemory.isSimulated
                                ? 'Synthetic Incident Evidence'
                                : 'Verified Memory'
                              : 'Simulated Local Memory'
                          }
                        />
                      </div>
                      <CardTitle className="text-base mt-1">{selectedMemory.title}</CardTitle>
                      <CardDescription>
                        Source Incident:{' '}
                        {state.incidents.some((i) => i.id === selectedMemory.incidentId) ? (
                          <Link
                            to={`/app/incidents/${selectedMemory.incidentId}`}
                            className="font-mono text-[#356859] hover:underline"
                          >
                            {selectedMemory.incidentId}
                          </Link>
                        ) : (
                          <span className="font-mono">{selectedMemory.incidentId}</span>
                        )}{' '}
                        · Service: <span className="font-mono">{selectedMemory.serviceName}</span> ·{' '}
                        {formatDateTime(selectedMemory.createdAt)}
                      </CardDescription>
                    </CardHeader>
                    <CardContent className="space-y-4 text-xs">
                      <div>
                        <div className="font-semibold uppercase tracking-wider text-[#566760] mb-1">
                          Confirmed Root Cause
                        </div>
                        <p className="text-sm text-[#182824] leading-relaxed">
                          {selectedMemory.confirmedRootCause}
                        </p>
                      </div>

                      <div>
                        <div className="font-semibold uppercase tracking-wider text-[#566760] mb-1">
                          Successful Resolution
                        </div>
                        <p className="text-[#566760] mb-2">{selectedMemory.verifiedOutcome}</p>
                        <ul className="space-y-1 text-[#15803D]">
                          {selectedMemory.successfulActions.map((act, i) => (
                            <li key={i} className="flex items-start gap-1.5">
                              <CheckCircle2 className="h-3.5 w-3.5 shrink-0 mt-0.5" />
                              <span>{act}</span>
                            </li>
                          ))}
                        </ul>
                      </div>

                      <div className="rounded-[8px] border border-[#FECACA] bg-[#FEF2F2] p-3 space-y-1">
                        <div className="font-semibold text-[#B91C1C]">
                          Failed Approaches (Recorded to Avoid)
                        </div>
                        {selectedMemory.failedAttempts.length === 0 ? (
                          <p className="text-[#991B1B]">No failed attempts recorded.</p>
                        ) : (
                          selectedMemory.failedAttempts.map((fail, i) => (
                            <p key={i} className="text-[#991B1B]">
                              • {fail}
                            </p>
                          ))
                        )}
                      </div>

                      <div className="rounded-[8px] border border-[#C6DDD1] bg-[#E3EFE9]/60 p-3">
                        <div className="font-semibold text-[#356859] mb-1">Lesson Learned</div>
                        <p className="text-[#182824]">{selectedMemory.lessonsLearned}</p>
                      </div>

                      <div>
                        <div className="font-semibold uppercase tracking-wider text-[#566760] mb-1.5">
                          Supporting Evidence
                        </div>
                        <div className="space-y-1.5">
                          {selectedMemory.supportingEvidence.map((ev, i) => (
                            <div
                              key={i}
                              className="rounded-[6px] border border-[#DDE5E0] bg-[#F6F8F7] px-2.5 py-2 font-mono text-[11px] text-[#182824]"
                            >
                              {ev}
                            </div>
                          ))}
                        </div>
                      </div>

                      <div className="flex items-center justify-between pt-2 border-t border-[#EEF2EF] flex-wrap gap-2">
                        <div className="flex items-center gap-1.5 flex-wrap">
                          {selectedMemory.tags.map((tag) => (
                            <Badge key={tag} variant="neutral" className="font-mono">
                              #{tag}
                            </Badge>
                          ))}
                        </div>
                        <div className="flex items-center gap-2 flex-wrap">
                          {selectedMemory.relatedIncidentIds.map((relId) => {
                            const exists = state.incidents.some((inc) => inc.id === relId)
                            return exists ? (
                              <Button key={relId} variant="outline" size="sm" asChild>
                                <Link to={`/app/incidents/${relId}`}>
                                  {relId} <ArrowRight className="h-3 w-3" />
                                </Link>
                              </Button>
                            ) : (
                              <Badge key={relId} variant="neutral" className="font-mono">
                                Source: {relId}
                              </Badge>
                            )
                          })}
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                )}

                <Card>
                  <CardHeader className="pb-3">
                    <CardTitle className="flex items-center gap-2">
                      <GitBranch className="h-4 w-4 text-[#356859]" />
                      Incident &amp; Memory Relationship Map
                    </CardTitle>
                    <CardDescription>
                      Click any memory node to inspect its service and recurring Reflect pattern
                    </CardDescription>
                  </CardHeader>
                  <CardContent>
                    <svg
                      viewBox="0 0 680 250"
                      className="w-full h-auto rounded-[8px] border border-[#DDE5E0] bg-[#F6F8F7]"
                      role="img"
                      aria-label="Incident and Memory Relationship Visualization"
                    >
                      <text
                        x="85"
                        y="22"
                        textAnchor="middle"
                        className="fill-[#566760] text-[10px] font-semibold"
                      >
                        SERVICES
                      </text>
                      <text
                        x="340"
                        y="22"
                        textAnchor="middle"
                        className="fill-[#356859] text-[10px] font-semibold"
                      >
                        VERIFIED MEMORIES
                      </text>
                      <text
                        x="585"
                        y="22"
                        textAnchor="middle"
                        className="fill-[#0369A1] text-[10px] font-semibold"
                      >
                        RECURRING PATTERNS
                      </text>

                      {state.memories.slice(0, 4).map((mem, idx) => {
                        const y = 55 + idx * 50
                        const isSelected = selectedMemory?.id === mem.id
                        const patIndex = state.reflectPatterns.findIndex((p) =>
                          p.linkedMemoryIds.includes(mem.id),
                        )
                        const patY = patIndex >= 0 ? 70 + patIndex * 65 : 70
                        return (
                          <g key={mem.id}>
                            <line
                              x1="150"
                              y1={y}
                              x2="250"
                              y2={y}
                              stroke={isSelected ? '#356859' : '#C3CFC8'}
                              strokeWidth={isSelected ? 2.5 : 1.5}
                            />
                            {patIndex >= 0 && (
                              <line
                                x1="430"
                                y1={y}
                                x2="505"
                                y2={patY}
                                stroke={isSelected ? '#0369A1' : '#C3CFC8'}
                                strokeWidth={isSelected ? 2.5 : 1.5}
                                strokeDasharray="4 2"
                              />
                            )}
                            <rect
                              x="16"
                              y={y - 14}
                              width="134"
                              height="28"
                              rx="6"
                              fill="#FFFFFF"
                              stroke={isSelected ? '#356859' : '#DDE5E0'}
                            />
                            <text
                              x="83"
                              y={y + 4}
                              textAnchor="middle"
                              className="fill-[#182824] text-[9.5px] font-mono"
                            >
                              {mem.serviceName.slice(0, 18)}
                            </text>

                            <g
                              onClick={() => setSelectedMemoryId(mem.id)}
                              className="cursor-pointer"
                            >
                              <rect
                                x="250"
                                y={y - 16}
                                width="180"
                                height="32"
                                rx="6"
                                fill={isSelected ? '#E3EFE9' : '#FFFFFF'}
                                stroke={isSelected ? '#356859' : '#8A9A93'}
                                strokeWidth={isSelected ? 2 : 1}
                              />
                              <text
                                x="340"
                                y={y + 4}
                                textAnchor="middle"
                                className="fill-[#356859] text-[10.5px] font-mono font-semibold"
                              >
                                {mem.id} ({mem.incidentId})
                              </text>
                            </g>
                          </g>
                        )
                      })}

                      {state.reflectPatterns.map((pat, idx) => {
                        const y = 70 + idx * 65
                        return (
                          <g key={pat.id}>
                            <rect
                              x="505"
                              y={y - 16}
                              width="158"
                              height="32"
                              rx="6"
                              fill="#E0F2FE"
                              stroke="#BAE6FD"
                            />
                            <text
                              x="584"
                              y={y + 4}
                              textAnchor="middle"
                              className="fill-[#0369A1] text-[9.5px] font-semibold"
                            >
                              {pat.id}: {pat.occurrences}x pattern
                            </text>
                          </g>
                        )
                      })}
                    </svg>
                  </CardContent>
                </Card>
              </div>
            </div>
          )}
        </TabsContent>

        <TabsContent value="lessons" className="space-y-6">
          {/* Historical Intelligence (Hindsight Reflect) */}
          <Card className="border-[#C6DDD1]">
            <CardHeader>
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <div>
                  <CardTitle className="flex items-center gap-2 text-base">
                    <Sparkles className="h-4 w-4 text-[#356859]" />
                    Historical Intelligence (Hindsight Reflect)
                  </CardTitle>
                  <CardDescription>
                    Query {API_CONFIG.useLiveBackend ? 'Hindsight Cloud' : 'local simulated memory'}{' '}
                    on demand to synthesize recurring patterns, fixes, and failed attempts. Results
                    are ephemeral and not persisted as stored memory records.
                  </CardDescription>
                </div>
                <Badge variant={API_CONFIG.useLiveBackend ? 'info' : 'simulated'}>
                  {API_CONFIG.useLiveBackend
                    ? 'Live Hindsight Cloud Endpoint'
                    : 'Simulated Local Reflect'}
                </Badge>
              </div>
            </CardHeader>
            <CardContent className="space-y-4 text-xs">
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <label htmlFor="reflect-query-input" className="font-medium text-[#182824]">
                    Reflection Query
                  </label>
                  <button
                    type="button"
                    onClick={() => setReflectionQuery(DEFAULT_REFLECTION_QUERY)}
                    className="text-[11px] text-[#356859] hover:underline cursor-pointer"
                  >
                    Reset default query
                  </button>
                </div>
                <Textarea
                  id="reflect-query-input"
                  value={reflectionQuery}
                  onChange={(e) => setReflectionQuery(e.target.value)}
                  placeholder="Ask Hindsight Reflect to synthesize patterns across verified incident history..."
                  className="min-h-[72px] text-xs"
                  disabled={generateReflection.isPending}
                />
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-[11px] text-[#566760]">
                    {API_CONFIG.useLiveBackend
                      ? 'Timeout extended to 100s for live Hindsight Cloud reflection synthesis.'
                      : 'Running locally on synthetic workspace memories (no external network call).'}
                  </span>
                  <Button
                    size="sm"
                    disabled={!canOperate || generateReflection.isPending || !reflectionQuery.trim()}
                    title={canOperate ? undefined : 'Responder or Admin role required'}
                    onClick={() => {
                      setCopiedReflection(false)
                      generateReflection.mutate(reflectionQuery)
                    }}
                  >
                    {generateReflection.isPending ? (
                      <>
                        <Loader2 className="h-3.5 w-3.5 animate-spin" /> Generating Reflection...
                      </>
                    ) : (
                      <>
                        <Sparkles className="h-3.5 w-3.5" /> Generate Reflection
                      </>
                    )}
                  </Button>
                </div>
              </div>

              {generateReflection.isError && (
                <div
                  role="alert"
                  className="rounded-[8px] border border-[#FECACA] bg-[#FEF2F2] p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-[#B91C1C]"
                >
                  <div className="flex items-start gap-2">
                    <AlertTriangle className="h-4 w-4 shrink-0 mt-0.5" />
                    <div>
                      <div className="font-semibold">Reflection Request Failed</div>
                      <p className="text-[#991B1B] mt-0.5">
                        {generateReflection.error instanceof Error
                          ? generateReflection.error.message
                          : 'Unable to complete Hindsight reflection request.'}
                      </p>
                    </div>
                  </div>
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => generateReflection.mutate(reflectionQuery)}
                    className="shrink-0 border-[#FECACA] bg-white text-[#B91C1C] hover:bg-[#FEF2F2]"
                  >
                    <RefreshCw className="h-3.5 w-3.5" /> Retry
                  </Button>
                </div>
              )}

              {generateReflection.data && (
                <div className="rounded-[10px] border border-[#DDE5E0] bg-[#F6F8F7] p-4 space-y-3">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-[#DDE5E0] pb-3">
                    <div className="flex flex-wrap items-center gap-2">
                      <Badge variant={generateReflection.data.isSimulated ? 'simulated' : 'default'}>
                        {generateReflection.data.isSimulated
                          ? 'Simulated Local Reflection'
                          : 'Hindsight Cloud Processing'}
                      </Badge>
                      <span className="text-[11px] text-[#566760]">
                        Provider:{' '}
                        <strong className="text-[#182824]">
                          {generateReflection.data.provider}
                        </strong>
                      </span>
                      <span className="text-[11px] text-[#566760]">
                        · Generated: {formatDateTime(generateReflection.data.generatedAt)}
                      </span>
                      <span className="font-mono text-[11px] text-[#566760]">
                        · {generateReflection.data.durationMs} ms
                      </span>
                    </div>

                    <Button
                      size="sm"
                      variant="outline"
                      onClick={async () => {
                        try {
                          await navigator.clipboard.writeText(generateReflection.data.reflection)
                          setCopiedReflection(true)
                          toast.success('Reflection copied to clipboard.')
                          setTimeout(() => setCopiedReflection(false), 2000)
                        } catch {
                          toast.error('Clipboard permission unavailable.')
                        }
                      }}
                    >
                      {copiedReflection ? (
                        <>
                          <Check className="h-3.5 w-3.5 text-[#15803D]" /> Copied
                        </>
                      ) : (
                        <>
                          <Copy className="h-3.5 w-3.5" /> Copy Reflection
                        </>
                      )}
                    </Button>
                  </div>

                  <div className="rounded-[8px] border border-[#DDE5E0] bg-white p-4">
                    <MarkdownRenderer content={generateReflection.data.reflection} />
                  </div>
                </div>
              )}
            </CardContent>
          </Card>

          {/* Local Seeded / Synthetic Pattern Evidence */}
          <div className="space-y-3">
            <div className="flex items-center justify-between flex-wrap gap-2">
              <h3 className="font-display text-sm font-semibold text-[#182824]">
                Recurring Operational Patterns (Synthetic Incident Evidence)
              </h3>
              <SimulatedBadge label="Synthetic Incident Evidence" />
            </div>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {state.reflectPatterns.map((pat) => (
                <Card key={pat.id}>
                  <CardHeader>
                    <div className="flex items-center justify-between">
                      <span className="font-mono text-xs font-semibold text-[#0369A1]">
                        {pat.id} · {pat.occurrences} occurrences
                      </span>
                      <SimulatedBadge label="Synthetic Evidence" />
                    </div>
                    <CardTitle className="text-sm mt-1">{pat.patternTitle}</CardTitle>
                    <CardDescription className="font-mono">{pat.serviceName}</CardDescription>
                  </CardHeader>
                  <CardContent className="space-y-3 text-xs">
                    <p className="text-[#566760] leading-relaxed">{pat.summary}</p>
                    <div>
                      <div className="font-semibold text-[#182824] mb-1">Recurring Signals</div>
                      <ul className="space-y-1 text-[#566760]">
                        {pat.recurringSignals.map((sig, i) => (
                          <li key={i}>• {sig}</li>
                        ))}
                      </ul>
                    </div>
                    <div className="rounded-[8px] bg-[#E3EFE9] border border-[#C6DDD1] p-2.5 text-[#356859]">
                      <strong>Prevention Guardrail:</strong> {pat.recommendedPrevention}
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          </div>
        </TabsContent>

        <TabsContent value="activity" className="space-y-5">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <Card>
              <CardContent className="p-4 space-y-1.5 text-xs">
                <div className="flex items-center gap-2 font-semibold text-[#15803D]">
                  <ShieldCheck className="h-4 w-4" /> 1. Retain
                </div>
                <p className="text-[#566760]">
                  Occurs only after an engineer confirms root cause and recovery. Records both
                  winning steps and failed approaches.
                </p>
              </CardContent>
            </Card>
            <Card>
              <CardContent className="p-4 space-y-1.5 text-xs">
                <div className="flex items-center gap-2 font-semibold text-[#356859]">
                  <Database className="h-4 w-4" /> 2. Recall
                </div>
                <p className="text-[#566760]">
                  Triggered during active investigation to retrieve prior incidents with matching
                  services, logs, and constraints.
                </p>
              </CardContent>
            </Card>
            <Card>
              <CardContent className="p-4 space-y-1.5 text-xs">
                <div className="flex items-center gap-2 font-semibold text-[#0369A1]">
                  <Sparkles className="h-4 w-4" /> 3. Reflect
                </div>
                <p className="text-[#566760]">
                  Synthesizes recurring patterns across verified resolutions to prevent repeat
                  outages.
                </p>
              </CardContent>
            </Card>
          </div>

          <Card>
            <CardHeader>
              <CardTitle>Memory Audit Trail</CardTitle>
              <CardDescription>Chronological Retain and Recall events</CardDescription>
            </CardHeader>
            <CardContent className="p-0 divide-y divide-[#EEF2EF]">
              {memoryActivityEvents.map((ev) => (
                <div
                  key={ev.id}
                  className="px-5 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs"
                >
                  <div>
                    <span className="font-semibold text-[#182824]">{ev.actor}: </span>
                    <span className="text-[#566760]">{ev.action}</span>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    {ev.targetId?.startsWith('INC-') && (
                      <Link
                        to={`/app/incidents/${ev.targetId}`}
                        className="font-mono text-[#356859] hover:underline"
                      >
                        {ev.targetId}
                      </Link>
                    )}
                    <span className="font-mono text-[#566760]">
                      {formatDateTime(ev.timestamp)}
                    </span>
                  </div>
                </div>
              ))}
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>

      {/* Verify & Retain Modal */}
      <Dialog open={retainOpen} onOpenChange={setRetainOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Confirm &amp; Retain Verified Experience</DialogTitle>
            <DialogDescription>
              Confirming root cause and recovery resolves the selected incident and retains a new
              simulated memory record. Unverified hypotheses cannot be retained.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-3">
            <div>
              <label className="text-xs font-medium text-[#182824]">Target Incident</label>
              <Select
                value={retainIncidentId}
                onChange={(e) => setRetainIncidentId(e.target.value)}
                className="mt-1"
              >
                {activeIncidentsForRetain.map((inc) => (
                  <option key={inc.id} value={inc.id}>
                    {inc.id} — {inc.title} ({inc.status})
                  </option>
                ))}
              </Select>
            </div>
            <div>
              <label className="text-xs font-medium text-[#182824]">Confirmed Root Cause *</label>
              <Textarea
                value={retainRootCause}
                onChange={(e) => setRetainRootCause(e.target.value)}
                placeholder="State verified technical root cause..."
                className="mt-1"
              />
            </div>
            <div>
              <label className="text-xs font-medium text-[#182824]">
                Verified Outcome &amp; Successful Mitigation *
              </label>
              <Textarea
                value={retainOutcome}
                onChange={(e) => setRetainOutcome(e.target.value)}
                placeholder="Describe successful action and recovery confirmation..."
                className="mt-1"
              />
            </div>
            <div>
              <label className="text-xs font-medium text-[#182824]">
                Failed Attempts to Avoid (Optional)
              </label>
              <Input
                value={retainFailed}
                onChange={(e) => setRetainFailed(e.target.value)}
                placeholder="e.g. Pod restart had no lasting effect"
                className="mt-1"
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setRetainOpen(false)}>
              Cancel
            </Button>
            <Button onClick={handleRetainSubmit} disabled={resolveIncident.isPending}>
              <BrainCircuit className="h-3.5 w-3.5" /> Confirm &amp; Retain Memory
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}
