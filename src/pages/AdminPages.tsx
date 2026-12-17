import { useState } from 'react'
import { Link } from 'react-router-dom'
import {
  AlertTriangle,
  Bell,
  CloudOff,
  Database,
  Lock,
  Palette,
  Plug,
  RotateCcw,
  Save,
  Settings as SettingsIcon,
  ShieldCheck,
  Sliders,
} from 'lucide-react'
import { toast } from 'sonner'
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
import { Input, Select } from '@/components/ui/input'
import { PageLoadingSkeleton } from '@/components/ui/states'
import { Switch } from '@/components/ui/switch'
import { API_CONFIG } from '@/config/env'
import { useAuth } from '@/contexts/useAuth'
import {
  useAdminUsers,
  useIncidentIQMutations,
  useIncidentIQState,
} from '@/hooks/useIncidentIQData'
import type { IntegrationConnectionState, UserRole } from '@/types/incident'

function connectionBadgeVariant(status: IntegrationConnectionState) {
  if (status === 'Connected') return 'success'
  if (status === 'Simulated Local') return 'default'
  if (status === 'Degraded') return 'warning'
  return 'critical'
}

export function IntegrationsPage() {
  const { isAdmin } = useAuth()
  const { data: state, isLoading } = useIncidentIQState()
  const { toggleIntegration } = useIncidentIQMutations()

  if (isLoading || !state) {
    return <PageLoadingSkeleton />
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="Integrations"
        description="Accurate connection health for external providers. No fake connected statuses are shown when backend services are unavailable."
      />

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {state.integrations.map((item) => (
          <Card key={item.id}>
            <CardHeader>
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <Plug className="h-4 w-4 text-[#356859]" />
                  <CardTitle>{item.name}</CardTitle>
                </div>
                <Badge variant={connectionBadgeVariant(item.status)} className="gap-1">
                  {item.status === 'Disconnected' && <CloudOff className="h-3 w-3" />}
                  {item.status === 'Degraded' && <AlertTriangle className="h-3 w-3" />}
                  {item.status}
                </Badge>
              </div>
              <CardDescription>{item.category}</CardDescription>
            </CardHeader>
            <CardContent className="space-y-3 text-xs">
              <p className="text-[#566760] leading-relaxed">{item.description}</p>
              <div className="rounded-[8px] border border-[#DDE5E0] bg-[#F6F8F7] px-2.5 py-2 font-mono text-[11px] text-[#182824]">
                {item.endpointPreview}
              </div>
              <div className="text-[11px] text-[#566760]">{item.readinessNote}</div>
              <div className="flex items-center justify-between pt-2 border-t border-[#EEF2EF]">
                <span className="text-[#566760]">{item.lastSync}</span>
                <Button
                  variant="outline"
                  size="sm"
                  disabled={!isAdmin || toggleIntegration.isPending}
                  title={isAdmin ? undefined : 'Administrator role required to run health checks'}
                  onClick={async () => {
                    try {
                      const updated = await toggleIntegration.mutateAsync(item.id)
                      toast.info(`${updated.name}: ${updated.status} — ${updated.readinessNote}`)
                    } catch (err) {
                      toast.error(
                        err instanceof Error ? err.message : `Failed to check ${item.name}`,
                      )
                    }
                  }}
                >
                  Check Health
                </Button>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  )
}

export function SettingsPage() {
  const { user: currentUser, isAdmin } = useAuth()
  const { data: state, isLoading } = useIncidentIQState()
  const { data: adminUsers } = useAdminUsers()
  const { updateSettings, resetDemo, updateUserRole } = useIncidentIQMutations()

  const [workspaceDraft, setWorkspaceDraft] = useState<string | null>(null)
  const [responderDraft, setResponderDraft] = useState<string | null>(null)
  const [apiUrlDraft, setApiUrlDraft] = useState<string | null>(null)
  const [wsUrlDraft, setWsUrlDraft] = useState<string | null>(null)
  const [resetOpen, setResetOpen] = useState(false)

  if (isLoading || !state) {
    return <PageLoadingSkeleton />
  }

  const workspaceName = workspaceDraft ?? state.settings.workspaceName
  const defaultResponder = responderDraft ?? state.settings.defaultResponder
  const apiBaseUrlPlaceholder = apiUrlDraft ?? state.settings.apiBaseUrlPlaceholder
  const wsBaseUrlPlaceholder = wsUrlDraft ?? state.settings.wsBaseUrlPlaceholder

  const handleSaveGeneral = async () => {
    await updateSettings.mutateAsync({
      workspaceName: workspaceName.trim() || 'Prod-Demo SRE',
      defaultResponder: defaultResponder.trim() || 'Ananya Rao (Principal SRE)',
    })
    toast.success('General settings saved.')
  }

  const handleSaveAdvanced = async () => {
    await updateSettings.mutateAsync({
      apiBaseUrlPlaceholder: apiBaseUrlPlaceholder.trim(),
      wsBaseUrlPlaceholder: wsBaseUrlPlaceholder.trim(),
    })
    toast.success('Backend integration endpoints updated.')
  }

  const handleConfirmReset = async () => {
    await resetDemo.mutateAsync()
    setWorkspaceDraft(null)
    setResponderDraft(null)
    setApiUrlDraft(null)
    setWsUrlDraft(null)
    setResetOpen(false)
    toast.success('Demo data reset to clean synthetic baseline.')
  }

  return (
    <div className="space-y-6 max-w-4xl">
      <PageHeader
        title="Settings"
        description="Configure workspace identity, appearance, notifications, memory verification governance, and backend integration readiness."
      />

      {!isAdmin && (
        <div className="rounded-[8px] border border-[#DDE5E0] bg-white px-4 py-3 text-xs text-[#566760] flex items-center gap-2">
          <Lock className="h-4 w-4 text-[#356859] shrink-0" />
          <span>
            Workspace configuration, user role management, and demo resets require{' '}
            <strong className="text-[#182824]">Admin</strong> permissions. Current role:{' '}
            <strong className="text-[#182824]">{currentUser?.role ?? 'Viewer'}</strong>.
          </span>
        </div>
      )}

      {/* 1. General */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <SettingsIcon className="h-4 w-4 text-[#356859]" /> General
          </CardTitle>
          <CardDescription>Workspace label and default on-call responder identity</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4 text-xs">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="font-medium text-[#182824]">Workspace Name</label>
              <Input
                value={workspaceName}
                onChange={(e) => setWorkspaceDraft(e.target.value)}
                className="mt-1"
              />
            </div>
            <div>
              <label className="font-medium text-[#182824]">Default On-Call Responder</label>
              <Input
                value={defaultResponder}
                onChange={(e) => setResponderDraft(e.target.value)}
                className="mt-1"
              />
            </div>
          </div>
          <div className="flex justify-end">
            <Button size="sm" onClick={handleSaveGeneral} disabled={!isAdmin || updateSettings.isPending}>
              <Save className="h-3.5 w-3.5" /> Save General
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* 2. Appearance */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Palette className="h-4 w-4 text-[#356859]" /> Appearance
          </CardTitle>
          <CardDescription>Layout density and navigation rail preferences</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4 text-xs">
          <div className="flex items-center justify-between gap-4">
            <div>
              <div className="font-medium text-sm text-[#182824]">Compact Workspace Density</div>
              <div className="text-[#566760]">
                Reduces outer workspace padding for dense 1366×768 laptop displays.
              </div>
            </div>
            <Switch
              checked={state.settings.compactDensity}
              disabled={!isAdmin}
              onCheckedChange={(checked) => updateSettings.mutate({ compactDensity: checked })}
            />
          </div>
          <div className="flex items-center justify-between gap-4 border-t border-[#EEF2EF] pt-4">
            <div>
              <div className="font-medium text-sm text-[#182824]">Collapsed Sidebar Rail</div>
              <div className="text-[#566760]">
                Start with a compact icon-only sidebar on desktop screens.
              </div>
            </div>
            <Switch
              checked={state.settings.sidebarCollapsed}
              disabled={!isAdmin}
              onCheckedChange={(checked) => updateSettings.mutate({ sidebarCollapsed: checked })}
            />
          </div>
        </CardContent>
      </Card>

      {/* 3. Notifications */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Bell className="h-4 w-4 text-[#356859]" /> Notifications
          </CardTitle>
          <CardDescription>Control in-app alert banners and memory retention toasts</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4 text-xs">
          <div className="flex items-center justify-between gap-4">
            <div>
              <div className="font-medium text-sm text-[#182824]">
                Enable P1 Critical Alert Indicators
              </div>
              <div className="text-[#566760]">
                Highlight firing P1 alerts in the top header notification center.
              </div>
            </div>
            <Switch
              checked={state.settings.notifyOnP1}
              disabled={!isAdmin}
              onCheckedChange={(checked) => updateSettings.mutate({ notifyOnP1: checked })}
            />
          </div>
          <div className="flex items-center justify-between gap-4 border-t border-[#EEF2EF] pt-4">
            <div>
              <div className="font-medium text-sm text-[#182824]">
                Confirm Verified Memory Retention
              </div>
              <div className="text-[#566760]">
                Display toast feedback whenever verified learning is saved.
              </div>
            </div>
            <Switch
              checked={state.settings.notifyOnMemoryRetain}
              disabled={!isAdmin}
              onCheckedChange={(checked) =>
                updateSettings.mutate({ notifyOnMemoryRetain: checked })
              }
            />
          </div>
        </CardContent>
      </Card>

      {/* 4. Memory Preferences */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Database className="h-4 w-4 text-[#356859]" /> Memory Preferences
          </CardTitle>
          <CardDescription>
            Human verification remains mandatory before promoting AI hypotheses to memory
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4 text-xs">
          <div className="flex items-center justify-between gap-4">
            <div>
              <div className="font-medium text-sm text-[#182824]">
                Automatic Historical Recall on New Incidents
              </div>
              <div className="text-[#566760]">
                Automatically query local verified memories when creating or simulating incidents.
              </div>
            </div>
            <Switch
              checked={state.settings.autoRecallEnabled}
              disabled={!isAdmin}
              onCheckedChange={(checked) => updateSettings.mutate({ autoRecallEnabled: checked })}
            />
          </div>

          <div className="flex items-center justify-between gap-4 border-t border-[#EEF2EF] pt-4">
            <div>
              <div className="font-medium text-sm text-[#182824] flex items-center gap-1.5">
                <Lock className="h-3.5 w-3.5 text-[#356859]" /> Mandatory Human Verification Gate
              </div>
              <div className="text-[#566760]">
                Locked ON: unverified AI hypotheses can never be stored as confirmed memory.
              </div>
            </div>
            <Switch checked={true} disabled aria-label="Mandatory human verification locked on" />
          </div>

          <div className="border-t border-[#EEF2EF] pt-4">
            <label className="font-medium text-xs text-[#182824]">Retention Policy</label>
            <Select
              value={state.settings.memoryRetentionPolicy}
              disabled={!isAdmin}
              onChange={(e) =>
                updateSettings.mutate({
                  memoryRetentionPolicy: e.target.value as
                    | 'Verified Outcomes Only'
                    | 'Manual Approval Required',
                })
              }
              className="mt-1.5 max-w-sm"
            >
              <option value="Verified Outcomes Only">Verified Outcomes Only</option>
              <option value="Manual Approval Required">Manual Approval Required</option>
            </Select>
          </div>
        </CardContent>
      </Card>

      {/* 5. Integrations Summary */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Plug className="h-4 w-4 text-[#356859]" /> Integrations
          </CardTitle>
          <CardDescription>
            {API_CONFIG.useLiveBackend
              ? 'Connected to FastAPI backend; live provider status reflects backend health checks'
              : 'Providers are currently running in offline simulated demo mode'}
          </CardDescription>
        </CardHeader>
        <CardContent className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
          <div className="text-[#566760]">
            Groq, Hindsight Cloud, FastAPI, PostgreSQL, and Prometheus adapters are typed and
            ready for backend wiring. No secrets are stored in frontend code or localStorage.
          </div>
          <Button variant="outline" size="sm" asChild className="shrink-0">
            <Link to="/app/integrations">View Integrations</Link>
          </Button>
        </CardContent>
      </Card>

      {/* 6. Advanced */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Sliders className="h-4 w-4 text-[#356859]" /> Advanced
          </CardTitle>
          <CardDescription>
            Future FastAPI / WebSocket endpoint configuration &amp; local demo reset
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4 text-xs">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="font-medium text-[#182824]">FastAPI Base URL (Target)</label>
              <Input
                value={apiBaseUrlPlaceholder}
                onChange={(e) => setApiUrlDraft(e.target.value)}
                className="mt-1 font-mono"
              />
            </div>
            <div>
              <label className="font-medium text-[#182824]">WebSocket Stream URL (Target)</label>
              <Input
                value={wsBaseUrlPlaceholder}
                onChange={(e) => setWsUrlDraft(e.target.value)}
                className="mt-1 font-mono"
              />
            </div>
          </div>

          <div className="flex items-center justify-between gap-4 border-t border-[#EEF2EF] pt-4">
            <div>
              <div className="font-medium text-sm text-[#182824]">
                LangGraph Orchestration Target
              </div>
              <div className="text-[#566760]">
                Marks backend orchestration mode for future FastAPI integration.
              </div>
            </div>
            <Switch
              checked={state.settings.langGraphOrchestrationPlaceholder}
              disabled={!isAdmin}
              onCheckedChange={(checked) =>
                updateSettings.mutate({ langGraphOrchestrationPlaceholder: checked })
              }
            />
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#EEF2EF] pt-4">
            <Button
              variant="destructive"
              size="sm"
              disabled={!isAdmin}
              onClick={() => setResetOpen(true)}
            >
              <RotateCcw className="h-3.5 w-3.5" /> Reset Demo Data
            </Button>
            <Button size="sm" onClick={handleSaveAdvanced} disabled={!isAdmin}>
              <Save className="h-3.5 w-3.5" /> Save Advanced Endpoints
            </Button>
          </div>
        </CardContent>
      </Card>

      {isAdmin && adminUsers && (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <ShieldCheck className="h-4 w-4 text-[#356859]" /> User Access &amp; Roles
            </CardTitle>
            <CardDescription>
              Administrator-only RBAC management. Public sign-ups default to Viewer.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-2.5 text-xs">
            {adminUsers.map((u) => (
              <div
                key={u.id}
                className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 rounded-[8px] border border-[#DDE5E0] bg-[#F6F8F7] px-3 py-2"
              >
                <div className="min-w-0">
                  <div className="font-semibold text-[#182824] truncate">{u.fullName}</div>
                  <div className="font-mono text-[11px] text-[#566760] truncate">{u.email}</div>
                </div>
                <Select
                  aria-label={`Role for ${u.email}`}
                  value={u.role}
                  disabled={u.id === currentUser?.id || updateUserRole.isPending}
                  onChange={async (e) => {
                    const nextRole = e.target.value as UserRole
                    try {
                      await updateUserRole.mutateAsync({ userId: u.id, role: nextRole })
                      toast.success(`Updated ${u.email} role to ${nextRole}`)
                    } catch (err) {
                      toast.error(err instanceof Error ? err.message : 'Unable to update role')
                    }
                  }}
                  className="w-36 h-8 text-xs bg-white"
                >
                  <option value="Viewer">Viewer</option>
                  <option value="Responder">Responder</option>
                  <option value="Admin">Admin</option>
                </Select>
              </div>
            ))}
          </CardContent>
        </Card>
      )}

      <Dialog open={resetOpen} onOpenChange={setResetOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Reset All Demo Data?</DialogTitle>
            <DialogDescription>
              This clears your locally modified incidents, retained memories, postmortems, and
              settings, restoring the original synthetic dataset.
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
