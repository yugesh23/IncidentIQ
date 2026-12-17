import { useMemo, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import {
  Activity,
  AlertTriangle,
  ArrowRight,
  BrainCircuit,
  Clock,
  Database,
  FlaskConical,
  Server,
} from 'lucide-react'
import {
  Area,
  AreaChart,
  CartesianGrid,
  Legend,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import { PageHeader } from '@/components/shared/PageHeader'
import {
  HealthBadge,
  SeverityBadge,
  SimulatedBadge,
  StatusBadge,
} from '@/components/shared/StatusBadges'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Select } from '@/components/ui/input'
import { EmptyState, ErrorState, PageLoadingSkeleton } from '@/components/ui/states'
import { API_CONFIG } from '@/config/env'
import { useIncidentIQState } from '@/hooks/useIncidentIQData'
import { formatDurationMinutes, formatRelativeTime } from '@/lib/utils'
import { computeDashboardMetrics } from '@/services/api'

function MiniSparkline({ data, color }: { data: number[]; color: string }) {
  const points = data.map((v, idx) => ({ idx, v }))
  return (
    <div className="h-8 w-20 shrink-0" aria-hidden="true">
      <ResponsiveContainer width="100%" height="100%">
        <LineChart data={points}>
          <Line type="monotone" dataKey="v" stroke={color} strokeWidth={1.75} dot={false} />
        </LineChart>
      </ResponsiveContainer>
    </div>
  )
}

export function DashboardPage() {
  const { data: state, isLoading, isError, refetch } = useIncidentIQState()
  const navigate = useNavigate()
  const [timeRange, setTimeRange] = useState<'24h' | '7d' | '30d'>('7d')
  const [referenceNow] = useState(() => Date.now())

  const filteredIncidents = useMemo(() => {
    if (!state) return []
    const windowMs =
      timeRange === '24h'
        ? 24 * 3600 * 1000
        : timeRange === '7d'
          ? 7 * 24 * 3600 * 1000
          : 30 * 24 * 3600 * 1000

    return state.incidents.filter(
      (inc) => referenceNow - new Date(inc.createdAt).getTime() <= windowMs,
    )
  }, [state, timeRange, referenceNow])

  const metrics = useMemo(() => {
    if (!state) {
      return {
        activeCount: 0,
        criticalCount: 0,
        mttrMinutes: 0,
        resolvedCount: 0,
        memoryAssistedCount: 0,
        storedMemoriesCount: 0,
      }
    }
    return computeDashboardMetrics({
      ...state,
      incidents: filteredIncidents,
    })
  }, [state, filteredIncidents])

  const activeQueue = useMemo(
    () =>
      (state?.incidents ?? [])
        .filter((i) => i.status !== 'Resolved')
        .sort((a, b) => a.severity.localeCompare(b.severity)),
    [state?.incidents],
  )

  const recommendedIncident = activeQueue[0] ?? state?.incidents[0]

  const telemetryTrend = useMemo(() => {
    if (recommendedIncident && recommendedIncident.metrics.length > 0) {
      return recommendedIncident.metrics
    }
    return []
  }, [recommendedIncident])

  const recentIncidentActivity = useMemo(
    () => (state?.activity ?? []).slice(0, 5),
    [state?.activity],
  )

  if (isLoading) {
    return <PageLoadingSkeleton />
  }

  if (isError || !state) {
    return (
      <ErrorState
        description={
          API_CONFIG.useLiveBackend
            ? 'Could not load Command Center metrics from the FastAPI backend.'
            : 'Could not load Command Center metrics from workspace storage.'
        }
        action={
          <Button variant="outline" size="sm" onClick={() => refetch()}>
            Retry
          </Button>
        }
      />
    )
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="Command Center"
        description="Prioritized incident queue, service health posture, and verified memory coverage derived from workspace records."
        actions={
          <>
            <Select
              aria-label="Filter dashboard time range"
              value={timeRange}
              onChange={(e) => setTimeRange(e.target.value as '24h' | '7d' | '30d')}
              className="w-32 h-8 text-xs"
            >
              <option value="24h">Last 24h</option>
              <option value="7d">Last 7 days</option>
              <option value="30d">Last 30 days</option>
            </Select>
            <Button variant="outline" size="sm" asChild>
              <Link to="/app/simulator">
                <FlaskConical className="h-3.5 w-3.5" /> Simulate Incident
              </Link>
            </Button>
            {recommendedIncident && (
              <Button size="sm" asChild>
                <Link to={`/app/investigate/${recommendedIncident.id}`}>
                  <BrainCircuit className="h-3.5 w-3.5" /> Start Investigation
                </Link>
              </Button>
            )}
          </>
        }
      />

      {/* Actionable KPI Metrics */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <button
          type="button"
          onClick={() => navigate('/app/incidents?filter=active')}
          className="text-left rounded-[10px] border border-[#DDE5E0] bg-white p-4 hover:border-[#356859] transition-colors duration-150 cursor-pointer"
        >
          <div className="flex items-center justify-between text-xs text-[#566760]">
            <span className="font-medium">Active Incidents</span>
            <AlertTriangle className="h-4 w-4 text-[#B45309]" />
          </div>
          <div className="mt-2 flex items-end justify-between">
            <div>
              <div className="font-display text-2xl font-bold text-[#182824]" data-testid="kpi-active">
                {metrics.activeCount}
              </div>
              <div className="text-[11px] text-[#356859] mt-0.5">Inspect open queue →</div>
            </div>
            <MiniSparkline data={[2, 3, 2, 4, metrics.activeCount]} color="#B45309" />
          </div>
        </button>

        <button
          type="button"
          onClick={() => navigate('/app/incidents?severity=P1')}
          className="text-left rounded-[10px] border border-[#DDE5E0] bg-white p-4 hover:border-[#B91C1C] transition-colors duration-150 cursor-pointer"
        >
          <div className="flex items-center justify-between text-xs text-[#566760]">
            <span className="font-medium">Critical Incidents (P1)</span>
            <Activity className="h-4 w-4 text-[#B91C1C]" />
          </div>
          <div className="mt-2 flex items-end justify-between">
            <div>
              <div className="font-display text-2xl font-bold text-[#B91C1C]" data-testid="kpi-critical">
                {metrics.criticalCount}
              </div>
              <div className="text-[11px] text-[#566760] mt-0.5">Filter P1 incidents →</div>
            </div>
            <MiniSparkline data={[0, 1, 1, 2, metrics.criticalCount]} color="#B91C1C" />
          </div>
        </button>

        <button
          type="button"
          onClick={() => navigate('/app/analytics')}
          className="text-left rounded-[10px] border border-[#DDE5E0] bg-white p-4 hover:border-[#0369A1] transition-colors duration-150 cursor-pointer"
        >
          <div className="flex items-center justify-between text-xs text-[#566760]">
            <span className="font-medium">Average Resolution Time</span>
            <Clock className="h-4 w-4 text-[#0369A1]" />
          </div>
          <div className="mt-2 flex items-end justify-between">
            <div>
              <div className="font-display text-2xl font-bold text-[#182824]">
                {metrics.mttrMinutes > 0 ? `${metrics.mttrMinutes}m` : '—'}
              </div>
              <div className="text-[11px] text-[#566760] mt-0.5">
                {metrics.resolvedCount} resolved ({timeRange}) →
              </div>
            </div>
            <MiniSparkline data={[34, 28, 25, 22, metrics.mttrMinutes || 20]} color="#0369A1" />
          </div>
        </button>

        <button
          type="button"
          onClick={() => navigate('/app/memory')}
          className="text-left rounded-[10px] border border-[#DDE5E0] bg-white p-4 hover:border-[#356859] transition-colors duration-150 cursor-pointer"
        >
          <div className="flex items-center justify-between text-xs text-[#566760]">
            <span className="font-medium">Verified Memories</span>
            <Database className="h-4 w-4 text-[#356859]" />
          </div>
          <div className="mt-2 flex items-end justify-between">
            <div>
              <div className="font-display text-2xl font-bold text-[#356859]" data-testid="kpi-memories">
                {metrics.storedMemoriesCount}
              </div>
              <div className="text-[11px] text-[#356859] mt-0.5">Open Memory Library →</div>
            </div>
            <MiniSparkline
              data={[3, 4, 5, 6, metrics.storedMemoriesCount]}
              color="#356859"
            />
          </div>
        </button>
      </div>

      {/* Priority Investigation Banner */}
      {recommendedIncident && (
        <Card className="border-[#C6DDD1] bg-[#E3EFE9]/50">
          <CardContent className="p-4 sm:p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
            <div className="space-y-1.5 min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#356859]">
                  <BrainCircuit className="h-4 w-4" /> Prioritized Investigation Target
                </span>
                <SeverityBadge severity={recommendedIncident.severity} compact />
                <StatusBadge status={recommendedIncident.status} />
              </div>
              <div className="font-display text-base font-semibold text-[#182824]">
                <span className="font-mono text-[#356859] mr-2">{recommendedIncident.id}</span>
                {recommendedIncident.title}
              </div>
              <p className="text-xs text-[#566760]">
                Service <span className="font-mono text-[#182824]">{recommendedIncident.serviceName}</span> ·{' '}
                {recommendedIncident.relatedMemoryIds.length > 0
                  ? `${recommendedIncident.relatedMemoryIds.length} historical memory match(es) recalled (${recommendedIncident.relatedMemoryIds.join(', ')})`
                  : 'No historical memory match yet — start evidence collection.'}
              </p>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <Button variant="outline" size="sm" asChild>
                <Link to={`/app/incidents/${recommendedIncident.id}`}>View Incident</Link>
              </Button>
              <Button size="sm" asChild>
                <Link to={`/app/investigate/${recommendedIncident.id}`}>
                  Investigate <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              </Button>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Telemetry Chart + Service Health */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <Card className="lg:col-span-7">
          <CardHeader className="flex-row items-center justify-between">
            <div>
              <div className="flex items-center gap-2">
                <CardTitle>Service Latency &amp; Error Rate Trend</CardTitle>
                <SimulatedBadge
                  label={
                    API_CONFIG.useLiveBackend ? 'Synthetic Telemetry' : 'Simulated Telemetry'
                  }
                />
              </div>
              <CardDescription>
                {recommendedIncident
                  ? `Focused on ${recommendedIncident.serviceName} (${recommendedIncident.id})`
                  : 'No active incident telemetry available'}
              </CardDescription>
            </div>
            <Link to="/app/analytics" className="text-xs font-medium text-[#356859] hover:underline">
              Analytics →
            </Link>
          </CardHeader>
          <CardContent className="h-64">
            {telemetryTrend.length === 0 ? (
              <div className="h-full flex items-center justify-center text-xs text-[#566760]">
                No telemetry points recorded for the selected time window.
              </div>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={telemetryTrend}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#DDE5E0" />
                  <XAxis dataKey="time" tick={{ fontSize: 11, fill: '#566760' }} />
                  <YAxis
                    yAxisId="left"
                    tick={{ fontSize: 11, fill: '#0369A1' }}
                    label={{
                      value: 'ms',
                      angle: -90,
                      position: 'insideLeft',
                      style: { fontSize: 10, fill: '#566760' },
                    }}
                  />
                  <YAxis
                    yAxisId="right"
                    orientation="right"
                    tick={{ fontSize: 11, fill: '#B91C1C' }}
                    label={{
                      value: '%',
                      angle: 90,
                      position: 'insideRight',
                      style: { fontSize: 10, fill: '#566760' },
                    }}
                  />
                  <Tooltip />
                  <Legend wrapperStyle={{ fontSize: 11 }} />
                  <Area
                    yAxisId="left"
                    type="monotone"
                    dataKey="latencyMs"
                    name="Latency (ms)"
                    stroke="#0369A1"
                    fill="#E0F2FE"
                    strokeWidth={2}
                  />
                  <Area
                    yAxisId="right"
                    type="monotone"
                    dataKey="errorRatePct"
                    name="Error Rate (%)"
                    stroke="#B91C1C"
                    fill="#FEE2E2"
                    strokeWidth={2}
                  />
                </AreaChart>
              </ResponsiveContainer>
            )}
          </CardContent>
        </Card>

        <Card className="lg:col-span-5">
          <CardHeader className="flex-row items-center justify-between">
            <div>
              <CardTitle>Service Health Indicators</CardTitle>
              <CardDescription>Computed from active incident severities</CardDescription>
            </div>
            <Link
              to="/app/services"
              className="text-xs font-medium text-[#356859] hover:underline inline-flex items-center gap-1"
            >
              <Server className="h-3.5 w-3.5" /> Dependency Map
            </Link>
          </CardHeader>
          <CardContent className="space-y-2.5">
            {state.services.slice(0, 5).map((svc) => (
              <Link
                key={svc.id}
                to="/app/services"
                className="flex items-center justify-between rounded-[8px] border border-[#EEF2EF] px-3 py-2 text-xs hover:border-[#356859] transition-colors"
              >
                <div>
                  <div className="font-mono font-medium text-[#182824]">{svc.name}</div>
                  <div className="text-[11px] text-[#566760]">
                    {svc.avgLatencyMs}ms avg · {svc.errorRatePct}% err · {svc.activeIncidents}{' '}
                    active
                  </div>
                </div>
                <HealthBadge health={svc.health} />
              </Link>
            ))}
          </CardContent>
        </Card>
      </div>

      {/* Prioritized Investigation Queue + Compact Activity Timeline */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <Card className="lg:col-span-7">
          <CardHeader className="flex-row items-center justify-between">
            <div>
              <CardTitle>Prioritized Investigation Queue ({activeQueue.length})</CardTitle>
              <CardDescription>Open incidents sorted by severity priority</CardDescription>
            </div>
            <Button variant="ghost" size="sm" asChild>
              <Link to="/app/incidents">
                All Incidents <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </Button>
          </CardHeader>
          <CardContent className="p-0 divide-y divide-[#EEF2EF]">
            {activeQueue.length === 0 ? (
              <div className="p-6">
                <EmptyState
                  title="All incidents resolved"
                  description="Trigger a scenario in Memory Impact Lab or create a new incident to test triage."
                />
              </div>
            ) : (
              activeQueue.slice(0, 5).map((inc) => (
                <div
                  key={inc.id}
                  className="px-5 py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2 hover:bg-[#F6F8F7] transition-colors"
                >
                  <div className="min-w-0 space-y-1">
                    <div className="flex items-center gap-2 flex-wrap">
                      <Link
                        to={`/app/incidents/${inc.id}`}
                        className="font-mono text-xs font-semibold text-[#356859] hover:underline"
                      >
                        {inc.id}
                      </Link>
                      <SeverityBadge severity={inc.severity} compact />
                      <StatusBadge status={inc.status} />
                    </div>
                    <Link
                      to={`/app/incidents/${inc.id}`}
                      className="block text-sm font-medium text-[#182824] hover:text-[#356859]"
                    >
                      {inc.title}
                    </Link>
                    <div className="text-[11px] text-[#566760]">
                      <span className="font-mono">{inc.serviceName}</span> · Owner:{' '}
                      {inc.assignedResponder} · {formatDurationMinutes(inc.durationMinutes)}
                    </div>
                  </div>
                  <Button
                    variant="outline"
                    size="sm"
                    asChild
                    className="shrink-0 self-start sm:self-center"
                  >
                    <Link to={`/app/investigate/${inc.id}`}>Investigate</Link>
                  </Button>
                </div>
              ))
            )}
          </CardContent>
        </Card>

        <Card className="lg:col-span-5">
          <CardHeader className="flex-row items-center justify-between">
            <div>
              <CardTitle>Recent Activity Timeline</CardTitle>
              <CardDescription>Incidents, investigations &amp; memory events</CardDescription>
            </div>
            <Link to="/app/activity" className="text-xs font-medium text-[#356859] hover:underline">
              Full Log →
            </Link>
          </CardHeader>
          <CardContent className="space-y-3">
            {recentIncidentActivity.length === 0 ? (
              <p className="text-xs text-[#566760]">No recent activity recorded.</p>
            ) : (
              recentIncidentActivity.map((ev) => (
                <div key={ev.id} className="flex items-start gap-2.5 text-xs">
                  <span className="mt-1.5 h-1.5 w-1.5 rounded-full bg-[#356859] shrink-0" />
                  <div className="min-w-0 flex-1">
                    <p className="text-[#182824]">{ev.action}</p>
                    <p className="text-[11px] text-[#566760]">
                      {ev.actor} · {formatRelativeTime(ev.timestamp)}
                    </p>
                  </div>
                </div>
              ))
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
