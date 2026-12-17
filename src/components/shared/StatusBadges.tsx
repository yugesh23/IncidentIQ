import { Badge } from '@/components/ui/badge'
import type { IncidentSeverity, IncidentStatus, ServiceHealth } from '@/types/incident'

const severityConfig: Record<
  IncidentSeverity,
  { label: string; shortLabel: string; variant: 'critical' | 'warning' | 'info' | 'neutral' }
> = {
  P1: { label: 'P1 — Critical', shortLabel: 'P1', variant: 'critical' },
  P2: { label: 'P2 — High', shortLabel: 'P2', variant: 'warning' },
  P3: { label: 'P3 — Medium', shortLabel: 'P3', variant: 'info' },
  P4: { label: 'P4 — Low', shortLabel: 'P4', variant: 'neutral' },
}

const statusConfig: Record<
  IncidentStatus,
  { label: string; variant: 'critical' | 'warning' | 'default' | 'success' | 'info' | 'neutral' }
> = {
  Detected: { label: 'Detected', variant: 'critical' },
  Investigating: { label: 'Investigating', variant: 'warning' },
  Identified: { label: 'Identified', variant: 'info' },
  Mitigating: { label: 'Mitigating', variant: 'warning' },
  Monitoring: { label: 'Monitoring', variant: 'default' },
  Resolved: { label: 'Resolved', variant: 'success' },
}

const healthConfig: Record<
  ServiceHealth,
  { label: string; variant: 'success' | 'warning' | 'critical' }
> = {
  Healthy: { label: 'Healthy', variant: 'success' },
  Degraded: { label: 'Degraded', variant: 'warning' },
  Outage: { label: 'Outage', variant: 'critical' },
}

export function SeverityBadge({
  severity,
  compact = false,
}: {
  severity: IncidentSeverity
  compact?: boolean
}) {
  const cfg = severityConfig[severity]
  return <Badge variant={cfg.variant}>{compact ? cfg.shortLabel : cfg.label}</Badge>
}

export function StatusBadge({ status }: { status: IncidentStatus }) {
  const cfg = statusConfig[status]
  return <Badge variant={cfg.variant}>{cfg.label}</Badge>
}

export function HealthBadge({ health }: { health: ServiceHealth }) {
  const cfg = healthConfig[health]
  return <Badge variant={cfg.variant}>{cfg.label}</Badge>
}

export function SimulatedBadge({ label = 'Simulated' }: { label?: string }) {
  return <Badge variant="simulated">{label}</Badge>
}
