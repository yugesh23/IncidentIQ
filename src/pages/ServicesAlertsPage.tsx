import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { ArrowRight, Bell, Check, GitBranch, Server, VolumeX } from 'lucide-react'
import { toast } from 'sonner'
import { PageHeader } from '@/components/shared/PageHeader'
import { HealthBadge, SeverityBadge } from '@/components/shared/StatusBadges'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Select } from '@/components/ui/input'
import { EmptyState, ErrorState, PageLoadingSkeleton } from '@/components/ui/states'
import { Switch } from '@/components/ui/switch'
import { useAuth } from '@/contexts/useAuth'
import { useIncidentIQMutations, useIncidentIQState } from '@/hooks/useIncidentIQData'
import { formatRelativeTime } from '@/lib/utils'
import type { ServiceHealth } from '@/types/incident'

function healthColor(health: ServiceHealth) {
  if (health === 'Outage') return { stroke: '#B91C1C', bg: '#FEF2F2', text: '#B91C1C' }
  if (health === 'Degraded') return { stroke: '#B45309', bg: '#FFFBEB', text: '#B45309' }
  return { stroke: '#15803D', bg: '#F0FDF4', text: '#15803D' }
}

export function ServicesPage() {
  const { data: state, isLoading, isError, refetch } = useIncidentIQState()
  const [tierFilter, setTierFilter] = useState('ALL')
  const [selectedServiceName, setSelectedServiceName] = useState<string>('checkout-service')

  if (isLoading) {
    return <PageLoadingSkeleton />
  }

  if (isError || !state) {
    return (
      <ErrorState
        description="Unable to load Services catalog."
        action={
          <Button variant="outline" size="sm" onClick={() => refetch()}>
            Retry
          </Button>
        }
      />
    )
  }

  const services = state.services.filter((s) => tierFilter === 'ALL' || s.tier === tierFilter)
  const selectedSvc =
    state.services.find((s) => s.name === selectedServiceName) ?? state.services[0]
  const upstreamCallers = state.services.filter((s) =>
    s.dependencies.includes(selectedSvc.name),
  )
  const downstreamDeps = selectedSvc.dependencies
    .map((name) => state.services.find((s) => s.name === name))
    .filter((s): s is NonNullable<typeof s> => Boolean(s))
  const relatedIncidents = state.incidents.filter(
    (i) => i.serviceName === selectedSvc.name,
  )

  return (
    <div className="space-y-6">
      <PageHeader
        title="Services & Dependency Map"
        description="Interactive directional dependency topology highlighting healthy, degraded, and unavailable services with related incidents."
        actions={
          <Select
            aria-label="Filter services by tier"
            value={tierFilter}
            onChange={(e) => setTierFilter(e.target.value)}
            className="w-36 h-8 text-xs"
          >
            <option value="ALL">All Tiers</option>
            <option value="Tier-0">Tier-0 Critical</option>
            <option value="Tier-1">Tier-1 Core</option>
            <option value="Tier-2">Tier-2 Standard</option>
          </Select>
        }
      />

      {/* Interactive Directional Dependency Map */}
      <Card>
        <CardHeader className="pb-3">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <div>
              <CardTitle className="flex items-center gap-2">
                <GitBranch className="h-4 w-4 text-[#356859]" /> Service Dependency Map
              </CardTitle>
              <CardDescription>
                Click any upstream or downstream node to inspect its directional dependencies and
                incidents
              </CardDescription>
            </div>
            <div className="flex items-center gap-2 flex-wrap">
              <div className="hidden sm:flex items-center gap-3 text-[11px] text-[#566760] mr-2">
                <span className="inline-flex items-center gap-1">
                  <span className="h-2 w-2 rounded-full bg-[#15803D]" /> Healthy
                </span>
                <span className="inline-flex items-center gap-1">
                  <span className="h-2 w-2 rounded-full bg-[#B45309]" /> Degraded
                </span>
                <span className="inline-flex items-center gap-1">
                  <span className="h-2 w-2 rounded-full bg-[#B91C1C]" /> Unavailable
                </span>
              </div>
              <Select
                aria-label="Focus service in dependency map"
                value={selectedSvc.name}
                onChange={(e) => setSelectedServiceName(e.target.value)}
                className="w-52 h-8 text-xs font-mono"
              >
                {state.services.map((s) => (
                  <option key={s.id} value={s.name}>
                    {s.name}
                  </option>
                ))}
              </Select>
            </div>
          </div>
        </CardHeader>
        <CardContent className="space-y-4">
          {/* Desktop Directional SVG Graph */}
          <div className="hidden md:block">
            <svg
              viewBox="0 0 760 220"
              className="w-full h-auto rounded-[10px] border border-[#DDE5E0] bg-[#F6F8F7]"
              role="img"
              aria-label={`Directional dependency graph for ${selectedSvc.name}`}
            >
              <defs>
                <marker
                  id="iq-arrow"
                  viewBox="0 0 10 10"
                  refX="8"
                  refY="5"
                  markerWidth="6"
                  markerHeight="6"
                  orient="auto-start-reverse"
                >
                  <path d="M 0 1 L 10 5 L 0 9 z" fill="#566760" />
                </marker>
              </defs>

              <text x="110" y="22" textAnchor="middle" className="fill-[#566760] text-[10px] font-semibold">
                UPSTREAM CALLERS
              </text>
              <text x="380" y="22" textAnchor="middle" className="fill-[#356859] text-[10px] font-semibold">
                SELECTED SERVICE
              </text>
              <text x="650" y="22" textAnchor="middle" className="fill-[#566760] text-[10px] font-semibold">
                DOWNSTREAM DEPENDENCIES
              </text>

              {/* Upstream edges & nodes */}
              {upstreamCallers.length === 0 ? (
                <text x="110" y="114" textAnchor="middle" className="fill-[#8A9A93] text-[11px]">
                  Edge / Entry Service
                </text>
              ) : (
                upstreamCallers.map((u, idx) => {
                  const y = 65 + idx * 48
                  const c = healthColor(u.health)
                  return (
                    <g key={u.id} onClick={() => setSelectedServiceName(u.name)} className="cursor-pointer">
                      <line
                        x1="196"
                        y1={y}
                        x2="282"
                        y2="110"
                        stroke="#566760"
                        strokeWidth="1.5"
                        markerEnd="url(#iq-arrow)"
                      />
                      <rect
                        x="22"
                        y={y - 16}
                        width="174"
                        height="32"
                        rx="7"
                        fill={c.bg}
                        stroke={c.stroke}
                        strokeWidth="1.4"
                      />
                      <text x="109" y={y + 4} textAnchor="middle" className="fill-[#182824] text-[10.5px] font-mono">
                        {u.name}
                      </text>
                    </g>
                  )
                })
              )}

              {/* Focused Center Service */}
              {(() => {
                const c = healthColor(selectedSvc.health)
                return (
                  <g>
                    <rect
                      x="285"
                      y="78"
                      width="190"
                      height="64"
                      rx="10"
                      fill="#FFFFFF"
                      stroke={c.stroke}
                      strokeWidth="2.4"
                    />
                    <text
                      x="380"
                      y="104"
                      textAnchor="middle"
                      className="fill-[#182824] text-[12px] font-mono font-bold"
                    >
                      {selectedSvc.name}
                    </text>
                    <text
                      x="380"
                      y="124"
                      textAnchor="middle"
                      fill={c.text}
                      className="text-[10.5px] font-semibold"
                    >
                      {selectedSvc.health === 'Outage' ? 'Unavailable' : selectedSvc.health} ·{' '}
                      {selectedSvc.avgLatencyMs}ms
                    </text>
                  </g>
                )
              })()}

              {/* Downstream edges & nodes */}
              {downstreamDeps.length === 0 ? (
                <text x="650" y="114" textAnchor="middle" className="fill-[#8A9A93] text-[11px]">
                  Leaf Dependency
                </text>
              ) : (
                downstreamDeps.map((d, idx) => {
                  const y = 65 + idx * 48
                  const c = healthColor(d.health)
                  return (
                    <g key={d.id} onClick={() => setSelectedServiceName(d.name)} className="cursor-pointer">
                      <line
                        x1="475"
                        y1="110"
                        x2="560"
                        y2={y}
                        stroke="#566760"
                        strokeWidth="1.5"
                        markerEnd="url(#iq-arrow)"
                      />
                      <rect
                        x="564"
                        y={y - 16}
                        width="174"
                        height="32"
                        rx="7"
                        fill={c.bg}
                        stroke={c.stroke}
                        strokeWidth="1.4"
                      />
                      <text x="651" y={y + 4} textAnchor="middle" className="fill-[#182824] text-[10.5px] font-mono">
                        {d.name}
                      </text>
                    </g>
                  )
                })
              )}
            </svg>
          </div>

          {/* Mobile/Tablet Readable Dependency Cards */}
          <div className="md:hidden grid grid-cols-1 gap-3 text-xs">
            <div className="rounded-[8px] border border-[#DDE5E0] bg-[#F6F8F7] p-3 space-y-1.5">
              <div className="font-semibold text-[#566760]">Upstream Callers ({upstreamCallers.length})</div>
              {upstreamCallers.map((u) => (
                <button
                  key={u.id}
                  type="button"
                  onClick={() => setSelectedServiceName(u.name)}
                  className="w-full flex items-center justify-between rounded bg-white border border-[#DDE5E0] px-2.5 py-1.5 font-mono"
                >
                  <span>{u.name}</span>
                  <HealthBadge health={u.health} />
                </button>
              ))}
            </div>
            <div className="rounded-[8px] border border-[#DDE5E0] bg-[#F6F8F7] p-3 space-y-1.5">
              <div className="font-semibold text-[#566760]">
                Downstream Dependencies ({downstreamDeps.length})
              </div>
              {downstreamDeps.map((d) => (
                <button
                  key={d.id}
                  type="button"
                  onClick={() => setSelectedServiceName(d.name)}
                  className="w-full flex items-center justify-between rounded bg-white border border-[#DDE5E0] px-2.5 py-1.5 font-mono"
                >
                  <span>{d.name}</span>
                  <HealthBadge health={d.health} />
                </button>
              ))}
            </div>
          </div>

          {/* Related Incidents for Selected Service */}
          <div className="rounded-[8px] border border-[#DDE5E0] bg-white p-4 text-xs space-y-2">
            <div className="flex items-center justify-between">
              <span className="font-semibold text-[#182824]">
                Incidents Involving <span className="font-mono text-[#356859]">{selectedSvc.name}</span> ({relatedIncidents.length})
              </span>
              <span className="text-[#566760]">Owner: {selectedSvc.ownerTeam}</span>
            </div>
            {relatedIncidents.length === 0 ? (
              <p className="text-[#566760]">No incidents recorded for this service.</p>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {relatedIncidents.map((inc) => (
                  <Link
                    key={inc.id}
                    to={`/app/incidents/${inc.id}`}
                    className="flex items-center justify-between rounded-[6px] border border-[#DDE5E0] bg-[#F6F8F7] px-3 py-2 hover:border-[#356859]"
                  >
                    <span className="truncate font-medium text-[#182824]">
                      <span className="font-mono text-[#356859] mr-1.5">{inc.id}</span>
                      {inc.title}
                    </span>
                    <ArrowRight className="h-3.5 w-3.5 text-[#566760] shrink-0 ml-2" />
                  </Link>
                ))}
              </div>
            )}
          </div>
        </CardContent>
      </Card>

      {/* Service Catalog Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {services.map((svc) => {
          const activeForSvc = state.incidents.filter(
            (i) => i.serviceName === svc.name && i.status !== 'Resolved',
          )
          return (
            <Card
              key={svc.id}
              className={selectedSvc.name === svc.name ? 'border-[#356859]' : ''}
            >
              <CardHeader>
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2 min-w-0">
                    <Server className="h-4 w-4 text-[#356859] shrink-0" />
                    <CardTitle className="font-mono truncate">{svc.name}</CardTitle>
                  </div>
                  <HealthBadge health={svc.health} />
                </div>
                <CardDescription>
                  {svc.tier} · {svc.ownerTeam}
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-3 text-xs">
                <div className="grid grid-cols-3 gap-2 rounded-[8px] border border-[#EEF2EF] bg-[#F6F8F7] p-2.5 text-center">
                  <div>
                    <div className="text-[11px] text-[#566760]">Uptime</div>
                    <div className="font-semibold text-[#182824]">{svc.uptimePct}%</div>
                  </div>
                  <div>
                    <div className="text-[11px] text-[#566760]">Avg Latency</div>
                    <div className="font-semibold text-[#182824]">{svc.avgLatencyMs}ms</div>
                  </div>
                  <div>
                    <div className="text-[11px] text-[#566760]">Error Rate</div>
                    <div className="font-semibold text-[#182824]">{svc.errorRatePct}%</div>
                  </div>
                </div>

                <div className="flex items-center justify-between pt-1">
                  <button
                    type="button"
                    onClick={() => setSelectedServiceName(svc.name)}
                    className="text-[#356859] hover:underline font-medium cursor-pointer"
                  >
                    Inspect Dependencies
                  </button>
                  {activeForSvc[0] ? (
                    <Link
                      to={`/app/incidents/${activeForSvc[0].id}`}
                      className="font-mono text-[#B91C1C] hover:underline font-medium"
                    >
                      {activeForSvc[0].id} →
                    </Link>
                  ) : (
                    <span className="text-[#566760]">0 active</span>
                  )}
                </div>
              </CardContent>
            </Card>
          )
        })}
      </div>
    </div>
  )
}

export function AlertsPage() {
  const { canOperate } = useAuth()
  const { data: state, isLoading } = useIncidentIQState()
  const { updateAlertStatus } = useIncidentIQMutations()
  const [statusFilter, setStatusFilter] = useState('ALL')
  const [groupByService, setGroupByService] = useState(true)

  const alerts = useMemo(
    () => (state?.alerts ?? []).filter((a) => statusFilter === 'ALL' || a.status === statusFilter),
    [state?.alerts, statusFilter],
  )

  const groupedAlerts = useMemo(() => {
    const map = new Map<string, typeof alerts>()
    alerts.forEach((a) => {
      const list = map.get(a.serviceName) ?? []
      list.push(a)
      map.set(a.serviceName, list)
    })
    return Array.from(map.entries())
  }, [alerts])

  if (isLoading || !state) {
    return <PageLoadingSkeleton />
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="Alerts"
        description="Threshold and anomaly alerts grouped by service and linked directly to active incidents."
        actions={
          <div className="flex items-center gap-3 flex-wrap">
            <label className="inline-flex items-center gap-2 text-xs text-[#566760] cursor-pointer">
              <Switch checked={groupByService} onCheckedChange={setGroupByService} />
              <span>Group by Service</span>
            </label>
            <Select
              aria-label="Filter alerts by status"
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="w-40 h-8 text-xs"
            >
              <option value="ALL">All Alerts</option>
              <option value="Firing">Firing</option>
              <option value="Acknowledged">Acknowledged</option>
              <option value="Suppressed">Suppressed</option>
              <option value="Resolved">Resolved</option>
            </Select>
          </div>
        }
      />

      {alerts.length === 0 ? (
        <EmptyState
          title="No alerts match this filter"
          description="Select another alert status filter to review historical or firing signals."
        />
      ) : groupByService ? (
        <div className="space-y-4">
          {groupedAlerts.map(([serviceName, items]) => (
            <Card key={serviceName}>
              <CardHeader className="py-3 bg-[#F6F8F7] flex-row items-center justify-between">
                <CardTitle className="font-mono text-xs">{serviceName}</CardTitle>
                <Badge variant="neutral">{items.length} alert(s)</Badge>
              </CardHeader>
              <CardContent className="p-0 divide-y divide-[#EEF2EF]">
                {items.map((alert) => (
                  <div
                    key={alert.id}
                    className="px-4 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs"
                  >
                    <div className="space-y-1 min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="font-mono font-semibold text-[#182824]">{alert.id}</span>
                        <SeverityBadge severity={alert.severity} compact />
                        <Badge
                          variant={
                            alert.status === 'Firing'
                              ? 'critical'
                              : alert.status === 'Resolved'
                                ? 'success'
                                : 'warning'
                          }
                        >
                          {alert.status}
                        </Badge>
                        <span className="text-[#566760]">
                          {formatRelativeTime(alert.triggeredAt)}
                        </span>
                      </div>
                      <div className="font-medium text-[#182824]">{alert.title}</div>
                      <div className="font-mono text-[11px] text-[#566760]">
                        {alert.metricCondition}
                      </div>
                    </div>
                    <div className="flex items-center gap-1.5 shrink-0">
                      {alert.linkedIncidentId && (
                        <Button variant="outline" size="sm" asChild>
                          <Link to={`/app/incidents/${alert.linkedIncidentId}`}>
                            {alert.linkedIncidentId}
                          </Link>
                        </Button>
                      )}
                      {alert.status === 'Firing' && (
                        <Button
                          variant="secondary"
                          size="sm"
                          disabled={!canOperate}
                          onClick={() => {
                            updateAlertStatus.mutate({
                              alertId: alert.id,
                              status: 'Acknowledged',
                            })
                            toast.success(`Acknowledged ${alert.id}`)
                          }}
                        >
                          <Check className="h-3.5 w-3.5" /> Acknowledge
                        </Button>
                      )}
                      {alert.status !== 'Resolved' && (
                        <Button
                          variant="ghost"
                          size="sm"
                          disabled={!canOperate}
                          onClick={() => {
                            updateAlertStatus.mutate({
                              alertId: alert.id,
                              status: 'Suppressed',
                            })
                            toast.info(`Suppressed ${alert.id}`)
                          }}
                          aria-label={`Suppress ${alert.id}`}
                        >
                          <VolumeX className="h-3.5 w-3.5" />
                        </Button>
                      )}
                    </div>
                  </div>
                ))}
              </CardContent>
            </Card>
          ))}
        </div>
      ) : (
        <Card>
          <CardContent className="p-0 divide-y divide-[#EEF2EF]">
            {alerts.map((alert) => (
              <div
                key={alert.id}
                className="px-4 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs"
              >
                <div className="space-y-1">
                  <div className="flex items-center gap-2 flex-wrap">
                    <Bell className="h-3.5 w-3.5 text-[#566760]" />
                    <span className="font-mono font-semibold">{alert.id}</span>
                    <span className="font-mono text-[#356859]">{alert.serviceName}</span>
                    <SeverityBadge severity={alert.severity} compact />
                    <Badge
                      variant={
                        alert.status === 'Firing'
                          ? 'critical'
                          : alert.status === 'Resolved'
                            ? 'success'
                            : 'warning'
                      }
                    >
                      {alert.status}
                    </Badge>
                  </div>
                  <div className="font-medium text-[#182824]">{alert.title}</div>
                </div>
                <div className="flex items-center gap-1.5 shrink-0">
                  {alert.linkedIncidentId && (
                    <Button variant="outline" size="sm" asChild>
                      <Link to={`/app/incidents/${alert.linkedIncidentId}`}>
                        {alert.linkedIncidentId}
                      </Link>
                    </Button>
                  )}
                  {alert.status === 'Firing' && (
                    <Button
                      variant="secondary"
                      size="sm"
                      disabled={!canOperate}
                      onClick={() => {
                        updateAlertStatus.mutate({
                          alertId: alert.id,
                          status: 'Acknowledged',
                        })
                        toast.success(`Acknowledged ${alert.id}`)
                      }}
                    >
                      Acknowledge
                    </Button>
                  )}
                </div>
              </div>
            ))}
          </CardContent>
        </Card>
      )}
    </div>
  )
}
