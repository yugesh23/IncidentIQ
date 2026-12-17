import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { Activity, Download, FileText } from 'lucide-react'
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Line,
  LineChart,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import { toast } from 'sonner'
import { PageHeader } from '@/components/shared/PageHeader'
import { SimulatedBadge } from '@/components/shared/StatusBadges'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Select } from '@/components/ui/input'
import { EmptyState, ErrorState, PageLoadingSkeleton } from '@/components/ui/states'
import { API_CONFIG } from '@/config/env'
import { useIncidentIQState } from '@/hooks/useIncidentIQData'

export function AnalyticsPage() {
  const { data: state, isLoading, isError, refetch } = useIncidentIQState()
  const [serviceFilter, setServiceFilter] = useState('ALL')
  const [dateFilter, setDateFilter] = useState<'24h' | '7d' | '30d'>('30d')
  const [referenceNow] = useState(() => Date.now())
  const [hiddenSeries, setHiddenSeries] = useState<Record<string, boolean>>({})

  const toggleSeries = (key: string) => {
    setHiddenSeries((prev) => ({ ...prev, [key]: !prev[key] }))
  }

  const filteredIncidents = useMemo(() => {
    if (!state) return []
    const windowMs =
      dateFilter === '24h'
        ? 24 * 3600 * 1000
        : dateFilter === '7d'
          ? 7 * 24 * 3600 * 1000
          : 30 * 24 * 3600 * 1000

    return state.incidents.filter((inc) => {
      const matchesSvc = serviceFilter === 'ALL' || inc.serviceName === serviceFilter
      const age = referenceNow - new Date(inc.createdAt).getTime()
      return matchesSvc && age <= windowMs
    })
  }, [state, serviceFilter, dateFilter, referenceNow])

  // 1. Chronological Incident Trend (sorted ascending by UTC date key)
  const incidentTrend = useMemo(() => {
    const dayMap = new Map<
      string,
      { isoDay: string; day: string; detected: number; resolved: number; memoryAssisted: number }
    >()
    filteredIncidents.forEach((inc) => {
      const dt = new Date(inc.createdAt)
      const isoDay = dt.toISOString().slice(0, 10)
      const label = dt.toLocaleDateString('en-US', { month: 'short', day: 'numeric' })
      const existing = dayMap.get(isoDay) ?? {
        isoDay,
        day: label,
        detected: 0,
        resolved: 0,
        memoryAssisted: 0,
      }
      existing.detected += 1
      if (inc.status === 'Resolved') existing.resolved += 1
      if (inc.memoryAssisted) existing.memoryAssisted += 1
      dayMap.set(isoDay, existing)
    })
    return Array.from(dayMap.values()).sort((a, b) => a.isoDay.localeCompare(b.isoDay))
  }, [filteredIncidents])

  // 2. Severity distribution
  const severityData = useMemo(() => {
    const counts = { P1: 0, P2: 0, P3: 0, P4: 0 }
    filteredIncidents.forEach((i) => {
      counts[i.severity] += 1
    })
    return [
      { name: 'P1 Critical', value: counts.P1, color: '#B91C1C' },
      { name: 'P2 High', value: counts.P2, color: '#B45309' },
      { name: 'P3 Medium', value: counts.P3, color: '#0369A1' },
      { name: 'P4 Low', value: counts.P4, color: '#566760' },
    ].filter((d) => d.value > 0)
  }, [filteredIncidents])

  // 3. Affected services horizontal bar chart
  const affectedServices = useMemo(() => {
    const counts = new Map<string, number>()
    filteredIncidents.forEach((i) => {
      counts.set(i.serviceName, (counts.get(i.serviceName) ?? 0) + 1)
    })
    return Array.from(counts.entries())
      .map(([service, incidents]) => ({ service, incidents }))
      .sort((a, b) => b.incidents - a.incidents)
  }, [filteredIncidents])

  // 4. Chronological Resolution Duration Trend
  const resolutionTrend = useMemo(() => {
    return filteredIncidents
      .filter((i) => i.status === 'Resolved' && typeof i.durationMinutes === 'number')
      .sort((a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime())
      .map((i) => ({
        incident: i.id,
        dateLabel: new Date(i.createdAt).toLocaleDateString('en-US', {
          month: 'short',
          day: 'numeric',
        }),
        minutes: i.durationMinutes ?? 0,
      }))
  }, [filteredIncidents])

  // 5. Memory-Assisted vs Non-Memory Outcome Comparison (only when data exists in both cohorts)
  const memoryOutcomeComparison = useMemo(() => {
    const resolved = filteredIncidents.filter(
      (i) => i.status === 'Resolved' && typeof i.durationMinutes === 'number',
    )
    const withMem = resolved.filter((i) => i.memoryAssisted)
    const withoutMem = resolved.filter((i) => !i.memoryAssisted)
    if (withMem.length === 0 || withoutMem.length === 0) {
      return null
    }
    const avg = (arr: typeof resolved) =>
      Math.round(arr.reduce((sum, i) => sum + (i.durationMinutes ?? 0), 0) / arr.length)

    return {
      withCount: withMem.length,
      withoutCount: withoutMem.length,
      chart: [
        { mode: `With Memory (n=${withMem.length})`, avgMinutes: avg(withMem), fill: '#356859' },
        {
          mode: `Without Memory (n=${withoutMem.length})`,
          avgMinutes: avg(withoutMem),
          fill: '#566760',
        },
      ],
    }
  }, [filteredIncidents])

  // 6. Recurring Incidents & Memory-Assisted Count
  const recurringSummary = useMemo(() => {
    if (!state) return []
    return state.reflectPatterns
      .filter((p) => serviceFilter === 'ALL' || p.serviceName === serviceFilter)
      .map((p) => ({
        pattern: p.patternTitle.slice(0, 26),
        occurrences: p.occurrences,
      }))
  }, [state, serviceFilter])

  const handleExportCsv = () => {
    const headers = [
      'IncidentID',
      'Title',
      'Service',
      'Severity',
      'Status',
      'Responder',
      'CreatedAt',
      'DurationMinutes',
      'MemoryAssisted',
      'MemoryRetained',
    ]
    const escapeCsv = (val: string | number | boolean | null) => {
      const s = String(val ?? '')
      return `"${s.replace(/"/g, '""')}"`
    }
    const rows = filteredIncidents.map((i) =>
      [
        i.id,
        i.title,
        i.serviceName,
        i.severity,
        i.status,
        i.assignedResponder,
        i.createdAt,
        i.durationMinutes ?? '',
        i.memoryAssisted,
        i.memoryRetained,
      ]
        .map(escapeCsv)
        .join(','),
    )
    const csv = [headers.join(','), ...rows].join('\n')
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `incidentiq-analytics-${dateFilter}.csv`
    a.click()
    URL.revokeObjectURL(url)
    toast.success(`Exported ${filteredIncidents.length} record(s) to CSV.`)
  }

  if (isLoading) {
    return <PageLoadingSkeleton />
  }

  if (isError || !state) {
    return (
      <ErrorState
        description="Unable to load analytics data."
        action={
          <Button variant="outline" size="sm" onClick={() => refetch()}>
            Retry
          </Button>
        }
      />
    )
  }

  const assistedCount = filteredIncidents.filter((i) => i.memoryAssisted).length

  return (
    <div className="space-y-6">
      <PageHeader
        title="Analytics"
        description="Chronological incident metrics computed directly from current workspace records. Sample sizes and simulated baselines are labeled transparently."
        badge={
          <SimulatedBadge
            label={`Sample n=${filteredIncidents.length} (${API_CONFIG.useLiveBackend ? 'PostgreSQL · Synthetic Telemetry' : 'Local Demo'})`}
          />
        }
        actions={
          <>
            <Select
              aria-label="Filter analytics by service"
              value={serviceFilter}
              onChange={(e) => setServiceFilter(e.target.value)}
              className="w-44 h-8 text-xs"
            >
              <option value="ALL">All Services</option>
              {state.services.map((svc) => (
                <option key={svc.id} value={svc.name}>
                  {svc.name}
                </option>
              ))}
            </Select>
            <Select
              aria-label="Filter analytics by date range"
              value={dateFilter}
              onChange={(e) => setDateFilter(e.target.value as '24h' | '7d' | '30d')}
              className="w-32 h-8 text-xs"
            >
              <option value="24h">Last 24h</option>
              <option value="7d">Last 7 days</option>
              <option value="30d">Last 30 days</option>
            </Select>
            <Button variant="outline" size="sm" onClick={handleExportCsv}>
              <Download className="h-3.5 w-3.5" /> Export CSV
            </Button>
            <Button variant="outline" size="sm" asChild>
              <Link to="/app/reports">
                <FileText className="h-3.5 w-3.5" /> Postmortems
              </Link>
            </Button>
            <Button variant="outline" size="sm" asChild>
              <Link to="/app/activity">
                <Activity className="h-3.5 w-3.5" /> Audit Log
              </Link>
            </Button>
          </>
        }
      />

      {filteredIncidents.length === 0 ? (
        <EmptyState
          title="No incidents in this filter slice"
          description="Select a wider date range or reset the service filter to compute analytics."
          action={
            <Button
              variant="outline"
              size="sm"
              onClick={() => {
                setServiceFilter('ALL')
                setDateFilter('30d')
              }}
            >
              Reset Filters
            </Button>
          }
        />
      ) : (
        <>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-xs">
            <Card>
              <CardContent className="p-4">
                <div className="text-[#566760]">Filtered Sample Size</div>
                <div className="font-display text-2xl font-bold text-[#182824] mt-1">
                  n = {filteredIncidents.length}
                </div>
              </CardContent>
            </Card>
            <Card>
              <CardContent className="p-4">
                <div className="text-[#566760]">Memory-Assisted Investigations</div>
                <div className="font-display text-2xl font-bold text-[#356859] mt-1">
                  {assistedCount} / {filteredIncidents.length}
                </div>
              </CardContent>
            </Card>
            <Card>
              <CardContent className="p-4">
                <div className="text-[#566760]">Recurring Patterns Identified</div>
                <div className="font-display text-2xl font-bold text-[#0369A1] mt-1">
                  {recurringSummary.length}
                </div>
              </CardContent>
            </Card>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
            {/* 1. Chronological Incident Volume & Memory-Assisted Trend */}
            <Card className="lg:col-span-7">
              <CardHeader>
                <div className="flex items-center justify-between gap-2">
                  <CardTitle>Chronological Incident Volume (n={filteredIncidents.length})</CardTitle>
                  <Badge variant="neutral">Click legend to toggle</Badge>
                </div>
                <CardDescription>
                  Ordered oldest → newest across detected, resolved, and memory-assisted cases
                </CardDescription>
              </CardHeader>
              <CardContent className="h-64">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={incidentTrend}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#DDE5E0" />
                    <XAxis dataKey="day" tick={{ fontSize: 11, fill: '#566760' }} />
                    <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: '#566760' }} />
                    <Tooltip />
                    <Legend
                      onClick={(e) => {
                        if (typeof e.dataKey === 'string') toggleSeries(e.dataKey)
                      }}
                      wrapperStyle={{ fontSize: 11, cursor: 'pointer' }}
                    />
                    <Line
                      type="monotone"
                      dataKey="detected"
                      name="Detected"
                      stroke="#0369A1"
                      strokeWidth={2}
                      hide={Boolean(hiddenSeries.detected)}
                    />
                    <Line
                      type="monotone"
                      dataKey="resolved"
                      name="Resolved"
                      stroke="#15803D"
                      strokeWidth={2}
                      hide={Boolean(hiddenSeries.resolved)}
                    />
                    <Line
                      type="monotone"
                      dataKey="memoryAssisted"
                      name="Memory-Assisted"
                      stroke="#356859"
                      strokeWidth={2}
                      strokeDasharray="4 2"
                      hide={Boolean(hiddenSeries.memoryAssisted)}
                    />
                  </LineChart>
                </ResponsiveContainer>
              </CardContent>
            </Card>

            {/* 2. Severity Distribution */}
            <Card className="lg:col-span-5">
              <CardHeader>
                <CardTitle>Severity Distribution</CardTitle>
                <CardDescription>Priority breakdown across filtered incidents</CardDescription>
              </CardHeader>
              <CardContent className="h-64">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={severityData}
                      dataKey="value"
                      nameKey="name"
                      cx="50%"
                      cy="50%"
                      innerRadius={48}
                      outerRadius={78}
                      paddingAngle={3}
                    >
                      {severityData.map((entry) => (
                        <Cell key={entry.name} fill={entry.color} />
                      ))}
                    </Pie>
                    <Tooltip />
                    <Legend wrapperStyle={{ fontSize: 11 }} />
                  </PieChart>
                </ResponsiveContainer>
              </CardContent>
            </Card>

            {/* 3. Affected Services */}
            <Card className="lg:col-span-6">
              <CardHeader>
                <CardTitle>Affected Services</CardTitle>
                <CardDescription>Incident count by service</CardDescription>
              </CardHeader>
              <CardContent className="h-64">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={affectedServices} layout="vertical" margin={{ left: 30 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#DDE5E0" />
                    <XAxis
                      type="number"
                      allowDecimals={false}
                      tick={{ fontSize: 11, fill: '#566760' }}
                    />
                    <YAxis
                      type="category"
                      dataKey="service"
                      width={130}
                      tick={{ fontSize: 11, fill: '#182824' }}
                    />
                    <Tooltip />
                    <Bar dataKey="incidents" name="Incidents" fill="#356859" radius={[0, 4, 4, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </CardContent>
            </Card>

            {/* 4. Chronological Resolution Duration Trend */}
            <Card className="lg:col-span-6">
              <CardHeader>
                <CardTitle>
                  Resolution Duration Trend (n={resolutionTrend.length} resolved)
                </CardTitle>
                <CardDescription>
                  Observed synthetic resolution minutes ordered chronologically
                </CardDescription>
              </CardHeader>
              <CardContent className="h-64">
                {resolutionTrend.length === 0 ? (
                  <div className="h-full flex items-center justify-center text-xs text-[#566760]">
                    No resolved incidents in this filter slice yet.
                  </div>
                ) : (
                  <ResponsiveContainer width="100%" height="100%">
                    <LineChart data={resolutionTrend}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#DDE5E0" />
                      <XAxis dataKey="incident" tick={{ fontSize: 11, fill: '#566760' }} />
                      <YAxis
                        tick={{ fontSize: 11, fill: '#566760' }}
                        label={{
                          value: 'min',
                          angle: -90,
                          position: 'insideLeft',
                          style: { fontSize: 10, fill: '#566760' },
                        }}
                      />
                      <Tooltip />
                      <Line
                        type="monotone"
                        dataKey="minutes"
                        name="Duration (min)"
                        stroke="#0369A1"
                        strokeWidth={2}
                      />
                    </LineChart>
                  </ResponsiveContainer>
                )}
              </CardContent>
            </Card>

            {/* 5. Outcomes With vs Without Memory (honest sample check) */}
            <Card className="lg:col-span-6">
              <CardHeader>
                <div className="flex items-center justify-between">
                  <CardTitle>Resolution Duration: With vs. Without Memory</CardTitle>
                  <SimulatedBadge
                    label={API_CONFIG.useLiveBackend ? 'Synthetic Telemetry' : 'Simulated Dataset'}
                  />
                </div>
                <CardDescription>
                  Compares resolved incidents in the current dataset when both cohorts have samples
                </CardDescription>
              </CardHeader>
              <CardContent className="h-56">
                {!memoryOutcomeComparison ? (
                  <div className="h-full flex items-center justify-center text-center text-xs text-[#566760] px-4">
                    Insufficient data in both cohorts for this filter. Resolve incidents both with
                    and without memory to populate a cohort comparison.
                  </div>
                ) : (
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={memoryOutcomeComparison.chart}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#DDE5E0" />
                      <XAxis dataKey="mode" tick={{ fontSize: 11, fill: '#566760' }} />
                      <YAxis tick={{ fontSize: 11, fill: '#566760' }} />
                      <Tooltip />
                      <Bar dataKey="avgMinutes" name="Avg Minutes (Simulated)" radius={[4, 4, 0, 0]}>
                        {memoryOutcomeComparison.chart.map((entry) => (
                          <Cell key={entry.mode} fill={entry.fill} />
                        ))}
                      </Bar>
                    </BarChart>
                  </ResponsiveContainer>
                )}
              </CardContent>
            </Card>

            {/* 6. Recurring Incidents */}
            <Card className="lg:col-span-6">
              <CardHeader>
                <CardTitle>Recurring Incident Patterns</CardTitle>
                <CardDescription>
                  Systemic patterns aggregated via Operational Memory Reflect
                </CardDescription>
              </CardHeader>
              <CardContent className="h-56">
                {recurringSummary.length === 0 ? (
                  <div className="h-full flex items-center justify-center text-xs text-[#566760]">
                    No recurring patterns recorded for this service.
                  </div>
                ) : (
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={recurringSummary}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#DDE5E0" />
                      <XAxis dataKey="pattern" tick={{ fontSize: 10, fill: '#566760' }} />
                      <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: '#566760' }} />
                      <Tooltip />
                      <Bar dataKey="occurrences" name="Occurrences" fill="#B45309" radius={[4, 4, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                )}
              </CardContent>
            </Card>
          </div>
        </>
      )}
    </div>
  )
}
