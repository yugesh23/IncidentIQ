import { useEffect, useMemo, useRef, useState } from 'react'
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom'
import {
  Activity,
  AlertTriangle,
  BarChart3,
  Bell,
  BookOpen,
  BrainCircuit,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Database,
  FileText,
  FlaskConical,
  LayoutDashboard,
  Lock,
  LogOut,
  Menu,
  Plug,
  RotateCcw,
  Search,
  Server,
  Settings,
  UserCheck,
  X,
} from 'lucide-react'
import { toast } from 'sonner'
import { Logo } from '@/components/brand/Logo'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip'
import { API_CONFIG } from '@/config/env'
import { useAuth } from '@/contexts/useAuth'
import { useIncidentIQMutations, useIncidentIQState } from '@/hooks/useIncidentIQData'
import { cn, formatRelativeTime } from '@/lib/utils'

export function AppShell() {
  const { user, isAdmin, isViewer, logout } = useAuth()
  const { data: state } = useIncidentIQState()
  const { resetDemo, updateSettings } = useIncidentIQMutations()
  const location = useLocation()
  const navigate = useNavigate()

  const userDisplayName =
    user?.fullName ?? (state?.settings.defaultResponder ?? 'IncidentIQ User').split(' (')[0]
  const userInitials = userDisplayName
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? '')
    .join('') || 'IQ'

  const [mobileOpen, setMobileOpen] = useState(false)
  const [moreToolsOpen, setMoreToolsOpen] = useState(false)
  const [searchQuery, setSearchQuery] = useState('')
  const [searchFocused, setSearchFocused] = useState(false)
  const [notificationsOpen, setNotificationsOpen] = useState(false)
  const [profileOpen, setProfileOpen] = useState(false)
  const [resetConfirmOpen, setResetConfirmOpen] = useState(false)

  const searchInputRef = useRef<HTMLInputElement>(null)
  const collapsed = state?.settings.sidebarCollapsed ?? false

  useEffect(() => {
    window.scrollTo({ top: 0, left: 0, behavior: 'auto' })
  }, [location.pathname])

  const moreToolsRoutes = [
    '/app/alerts',
    '/app/services',
    '/app/playbooks',
    '/app/reports',
    '/app/activity',
    '/app/integrations',
  ]
  const isMoreToolsRoute = moreToolsRoutes.some((r) => location.pathname.startsWith(r))

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (
        e.key === '/' &&
        document.activeElement?.tagName !== 'INPUT' &&
        document.activeElement?.tagName !== 'TEXTAREA' &&
        document.activeElement?.tagName !== 'SELECT'
      ) {
        e.preventDefault()
        searchInputRef.current?.focus()
      }
      if (e.key === 'Escape') {
        setSearchFocused(false)
        setNotificationsOpen(false)
        setProfileOpen(false)
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [])

  const defaultIncidentId = useMemo(() => {
    const active = state?.incidents.find((i) => i.status !== 'Resolved')
    return active?.id ?? state?.incidents[0]?.id ?? 'INC-1042'
  }, [state?.incidents])

  const primaryNav = useMemo(
    () => [
      { label: 'Overview', to: '/app/dashboard', icon: LayoutDashboard },
      { label: 'Incidents', to: '/app/incidents', icon: AlertTriangle },
      {
        label: 'AI Investigator',
        to: `/app/investigate/${defaultIncidentId}`,
        icon: BrainCircuit,
        matchPrefix: '/app/investigate',
      },
      { label: 'Memory', to: '/app/memory', icon: Database },
      { label: 'Analytics', to: '/app/analytics', icon: BarChart3 },
      {
        label: 'Demo Lab',
        to: '/demo',
        icon: FlaskConical,
        extraMatches: ['/app/simulator', '/app/comparison', '/app/demo-lab'],
      },
    ],
    [defaultIncidentId],
  )

  const moreToolsNav = useMemo(
    () => [
      { label: 'Alerts', to: '/app/alerts', icon: Bell },
      { label: 'Services', to: '/app/services', icon: Server },
      { label: 'Playbooks', to: '/app/playbooks', icon: BookOpen },
      { label: 'Postmortems', to: '/app/reports', icon: FileText },
      { label: 'Activity Log', to: '/app/activity', icon: Activity },
      { label: 'Integrations', to: '/app/integrations', icon: Plug },
    ],
    [],
  )

  const breadcrumbs = useMemo(() => {
    if (location.pathname === '/demo' || location.pathname === '/app/demo-lab') {
      return [{ label: 'Memory Impact Lab', to: '/demo' }]
    }
    const segments = location.pathname.replace(/^\/app\/?/, '').split('/').filter(Boolean)
    if (segments.length === 0) return [{ label: 'Overview', to: '/app/dashboard' }]
    const labelMap: Record<string, string> = {
      dashboard: 'Overview',
      incidents: 'Incidents',
      investigate: 'AI Investigator',
      memory: 'Memory',
      analytics: 'Analytics',
      simulator: 'Simulator',
      comparison: 'Memory Comparison',
      reports: 'Postmortems',
      activity: 'Activity Log',
      alerts: 'Alerts',
      services: 'Services',
      playbooks: 'Playbooks',
      integrations: 'Integrations',
      settings: 'Settings',
      new: 'Create Incident',
    }
    return segments.map((seg, idx) => {
      const to = `/app/${segments.slice(0, idx + 1).join('/')}`
      const formatted = labelMap[seg] ?? seg
      return { label: formatted, to }
    })
  }, [location.pathname])

  const searchResults = useMemo(() => {
    const q = searchQuery.trim().toLowerCase()
    if (!q || !state) return { incidents: [], services: [], memories: [] }
    return {
      incidents: state.incidents
        .filter(
          (i) =>
            i.id.toLowerCase().includes(q) ||
            i.title.toLowerCase().includes(q) ||
            i.serviceName.toLowerCase().includes(q),
        )
        .slice(0, 4),
      services: state.services
        .filter(
          (s) => s.name.toLowerCase().includes(q) || s.ownerTeam.toLowerCase().includes(q),
        )
        .slice(0, 3),
      memories: state.memories
        .filter(
          (m) =>
            m.id.toLowerCase().includes(q) ||
            m.title.toLowerCase().includes(q) ||
            m.tags.some((t) => t.toLowerCase().includes(q)),
        )
        .slice(0, 3),
    }
  }, [searchQuery, state])

  const hasSearchHits =
    searchResults.incidents.length > 0 ||
    searchResults.services.length > 0 ||
    searchResults.memories.length > 0

  const firingAlerts = useMemo(
    () => (state?.alerts ?? []).filter((a) => a.status === 'Firing'),
    [state?.alerts],
  )

  const handleConfirmReset = async () => {
    await resetDemo.mutateAsync()
    setResetConfirmOpen(false)
    setProfileOpen(false)
    toast.success('Demo environment reset to baseline synthetic dataset.')
  }

  const showMoreTools = moreToolsOpen || isMoreToolsRoute

  const renderSidebarContent = (isMobileDrawer = false) => {
    const isCollapsed = collapsed && !isMobileDrawer
    return (
      <div className="flex h-full flex-col bg-white border-r border-[#DDE5E0] transition-all duration-200">
        <div
          className={cn(
            'flex h-14 items-center border-b border-[#DDE5E0]',
            isCollapsed ? 'justify-center px-2' : 'justify-between px-4',
          )}
        >
          <Link to="/" className="focus:outline-none" title="IncidentIQ Home">
            <Logo size="sm" collapsed={isCollapsed} />
          </Link>
          {isMobileDrawer ? (
            <button
              type="button"
              className="rounded-md p-1.5 text-[#566760] hover:bg-[#F6F8F7]"
              onClick={() => setMobileOpen(false)}
              aria-label="Close navigation"
            >
              <X className="h-4 w-4" />
            </button>
          ) : (
            !isCollapsed && (
              <button
                type="button"
                onClick={() => updateSettings.mutate({ sidebarCollapsed: true })}
                className="hidden lg:inline-flex rounded-md p-1 text-[#566760] hover:bg-[#F6F8F7] hover:text-[#182824] cursor-pointer"
                aria-label="Collapse sidebar"
                title="Collapse sidebar"
              >
                <ChevronLeft className="h-4 w-4" />
              </button>
            )
          )}
        </div>

        <nav
          className="flex-1 overflow-y-auto px-2.5 py-4 space-y-1"
          aria-label="Primary Sidebar"
        >
          {isCollapsed && (
            <div className="flex justify-center pb-2">
              <button
                type="button"
                onClick={() => updateSettings.mutate({ sidebarCollapsed: false })}
                className="rounded-md p-1.5 text-[#566760] hover:bg-[#F6F8F7] hover:text-[#182824] cursor-pointer"
                aria-label="Expand sidebar"
                title="Expand sidebar"
              >
                <ChevronRight className="h-4 w-4" />
              </button>
            </div>
          )}

          <ul className="space-y-1">
            {primaryNav.map((item) => {
              const Icon = item.icon
              return (
                <li key={item.label}>
                  <NavLink
                    to={item.to}
                    title={isCollapsed ? item.label : undefined}
                    onClick={() => setMobileOpen(false)}
                    className={({ isActive }) => {
                      const active =
                        isActive ||
                        (item.matchPrefix && location.pathname.startsWith(item.matchPrefix)) ||
                        (item.extraMatches?.some((m) => location.pathname.startsWith(m)) ?? false)
                      return cn(
                        'flex items-center gap-2.5 rounded-[8px] px-2.5 py-2 text-[13.5px] font-medium transition-colors duration-150',
                        isCollapsed && 'justify-center px-2',
                        active
                          ? 'bg-[#E3EFE9] text-[#356859]'
                          : 'text-[#566760] hover:bg-[#F6F8F7] hover:text-[#182824]',
                      )
                    }}
                  >
                    <Icon className="h-4 w-4 shrink-0" />
                    {!isCollapsed && <span>{item.label}</span>}
                  </NavLink>
                </li>
              )
            })}
          </ul>

          <div className="pt-3 mt-3 border-t border-[#EEF2EF]">
            {!isCollapsed ? (
              <button
                type="button"
                onClick={() => setMoreToolsOpen((prev) => !prev)}
                aria-expanded={showMoreTools}
                className="w-full flex items-center justify-between rounded-[8px] px-2.5 py-1.5 text-[11px] font-semibold uppercase tracking-wider text-[#566760] hover:text-[#182824] hover:bg-[#F6F8F7] cursor-pointer"
              >
                <span>More Tools</span>
                <ChevronDown
                  className={cn(
                    'h-3.5 w-3.5 transition-transform duration-150',
                    showMoreTools ? 'rotate-180' : '',
                  )}
                />
              </button>
            ) : (
              <div className="px-2 py-1 text-center text-[10px] font-semibold text-[#8A9A93]">
                Tools
              </div>
            )}

            {(showMoreTools || isCollapsed) && (
              <ul className="mt-1 space-y-0.5">
                {moreToolsNav.map((item) => {
                  const Icon = item.icon
                  return (
                    <li key={item.label}>
                      <NavLink
                        to={item.to}
                        title={isCollapsed ? item.label : undefined}
                        onClick={() => setMobileOpen(false)}
                        className={({ isActive }) =>
                          cn(
                            'flex items-center gap-2.5 rounded-[8px] px-2.5 py-1.5 text-[13px] font-medium transition-colors duration-150',
                            isCollapsed && 'justify-center px-2',
                            isActive
                              ? 'bg-[#E3EFE9] text-[#356859]'
                              : 'text-[#566760] hover:bg-[#F6F8F7] hover:text-[#182824]',
                          )
                        }
                      >
                        <Icon className="h-4 w-4 shrink-0" />
                        {!isCollapsed && <span>{item.label}</span>}
                      </NavLink>
                    </li>
                  )
                })}
              </ul>
            )}
          </div>
        </nav>

        <div className="border-t border-[#DDE5E0] p-2.5">
          <NavLink
            to="/app/settings"
            title={isCollapsed ? 'Settings' : undefined}
            onClick={() => setMobileOpen(false)}
            className={({ isActive }) =>
              cn(
                'flex items-center gap-2.5 rounded-[8px] px-2.5 py-2 text-[13.5px] font-medium transition-colors duration-150',
                isCollapsed && 'justify-center px-2',
                isActive
                  ? 'bg-[#E3EFE9] text-[#356859]'
                  : 'text-[#566760] hover:bg-[#F6F8F7] hover:text-[#182824]',
              )
            }
          >
            <Settings className="h-4 w-4 shrink-0" />
            {!isCollapsed && <span>Settings</span>}
          </NavLink>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-[#F6F8F7] text-[#182824] flex overflow-x-clip">
      <aside
        className={cn(
          'hidden lg:block lg:shrink-0 lg:sticky lg:top-0 lg:h-screen transition-all duration-200',
          collapsed ? 'lg:w-16' : 'lg:w-60',
        )}
      >
        {renderSidebarContent(false)}
      </aside>

      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-[#182824]/40"
            onClick={() => setMobileOpen(false)}
            aria-hidden="true"
          />
          <div className="relative z-10 w-64 max-w-[85vw] h-full">
            {renderSidebarContent(true)}
          </div>
        </div>
      )}

      <div className="flex-1 min-w-0 flex flex-col">
        <header className="sticky top-0 z-30 flex h-14 items-center justify-between gap-3 border-b border-[#DDE5E0] bg-white px-4 lg:px-6">
          <div className="flex items-center gap-2.5 min-w-0">
            <button
              type="button"
              className="lg:hidden rounded-[8px] p-1.5 text-[#566760] hover:bg-[#F6F8F7]"
              onClick={() => setMobileOpen(true)}
              aria-label="Open navigation menu"
            >
              <Menu className="h-5 w-5" />
            </button>

            <nav aria-label="Breadcrumb" className="hidden md:flex items-center gap-1.5 text-xs">
              <span className="rounded-[6px] bg-[#F6F8F7] border border-[#DDE5E0] px-2 py-0.5 font-medium text-[#182824]">
                {state?.settings.workspaceName ?? 'Prod-Demo SRE'}
              </span>
              {breadcrumbs.map((crumb) => (
                <div key={crumb.to} className="flex items-center gap-1.5">
                  <ChevronRight className="h-3.5 w-3.5 text-[#8A9A93]" />
                  <Link
                    to={crumb.to}
                    className="font-medium text-[#566760] hover:text-[#356859] truncate max-w-[160px]"
                  >
                    {crumb.label}
                  </Link>
                </div>
              ))}
            </nav>
          </div>

          <div className="relative flex-1 max-w-sm">
            <Search className="pointer-events-none absolute left-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-[#8A9A93]" />
            <input
              ref={searchInputRef}
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              onFocus={() => setSearchFocused(true)}
              onBlur={() => setTimeout(() => setSearchFocused(false), 180)}
              placeholder="Search incidents, services, memory..."
              aria-label="Global search"
              className="h-8 w-full rounded-[8px] border border-[#DDE5E0] bg-[#F6F8F7] pl-8 pr-8 text-xs text-[#182824] placeholder:text-[#8A9A93] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#356859]"
            />
            <kbd className="pointer-events-none hidden sm:inline-flex absolute right-2 top-1/2 -translate-y-1/2 items-center rounded border border-[#DDE5E0] bg-white px-1.5 text-[10px] font-mono text-[#566760]">
              /
            </kbd>

            {searchFocused && searchQuery.trim().length > 0 && (
              <div className="absolute left-0 right-0 top-10 z-40 rounded-[10px] border border-[#DDE5E0] bg-white shadow-lg p-2 space-y-2 max-h-96 overflow-y-auto">
                {!hasSearchHits && (
                  <p className="px-2 py-3 text-xs text-[#566760]">
                    No matching incidents, services, or memories found.
                  </p>
                )}
                {searchResults.incidents.length > 0 && (
                  <div>
                    <div className="px-2 py-1 text-[10px] font-semibold uppercase tracking-wider text-[#566760]">
                      Incidents
                    </div>
                    {searchResults.incidents.map((inc) => (
                      <button
                        key={inc.id}
                        type="button"
                        onMouseDown={() => {
                          navigate(`/app/incidents/${inc.id}`)
                          setSearchQuery('')
                        }}
                        className="w-full text-left flex items-center justify-between rounded-[6px] px-2 py-1.5 text-xs hover:bg-[#F6F8F7] cursor-pointer"
                      >
                        <span className="truncate font-medium text-[#182824]">
                          <span className="font-mono text-[#356859] mr-1.5">{inc.id}</span>
                          {inc.title}
                        </span>
                        <span className="text-[#566760] shrink-0 ml-2">{inc.severity}</span>
                      </button>
                    ))}
                  </div>
                )}
                {searchResults.services.length > 0 && (
                  <div>
                    <div className="px-2 py-1 text-[10px] font-semibold uppercase tracking-wider text-[#566760]">
                      Services
                    </div>
                    {searchResults.services.map((svc) => (
                      <button
                        key={svc.id}
                        type="button"
                        onMouseDown={() => {
                          navigate('/app/services')
                          setSearchQuery('')
                        }}
                        className="w-full text-left flex items-center justify-between rounded-[6px] px-2 py-1.5 text-xs hover:bg-[#F6F8F7] cursor-pointer"
                      >
                        <span className="font-mono font-medium text-[#182824]">{svc.name}</span>
                        <span className="text-[#566760]">{svc.health}</span>
                      </button>
                    ))}
                  </div>
                )}
                {searchResults.memories.length > 0 && (
                  <div>
                    <div className="px-2 py-1 text-[10px] font-semibold uppercase tracking-wider text-[#566760]">
                      Verified Memories
                    </div>
                    {searchResults.memories.map((mem) => (
                      <button
                        key={mem.id}
                        type="button"
                        onMouseDown={() => {
                          navigate(`/app/memory?highlight=${mem.id}`)
                          setSearchQuery('')
                        }}
                        className="w-full text-left flex items-center justify-between rounded-[6px] px-2 py-1.5 text-xs hover:bg-[#F6F8F7] cursor-pointer"
                      >
                        <span className="truncate text-[#182824]">
                          <span className="font-mono text-[#0369A1] mr-1.5">{mem.id}</span>
                          {mem.title}
                        </span>
                      </button>
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <Tooltip>
              <TooltipTrigger asChild>
                <Link
                  to="/app/integrations"
                  className="hidden sm:inline-flex items-center gap-1.5 rounded-full border border-[#DDE5E0] bg-[#F6F8F7] px-2.5 py-1 text-[11px] font-medium text-[#566760] hover:border-[#356859] transition-colors"
                >
                  <span
                    className={cn(
                      'h-1.5 w-1.5 rounded-full',
                      API_CONFIG.useLiveBackend ? 'bg-[#15803D]' : 'bg-[#0369A1]',
                    )}
                  />
                  <span>{API_CONFIG.useLiveBackend ? 'Live API' : 'Demo Mode'}</span>
                </Link>
              </TooltipTrigger>
              <TooltipContent>
                {API_CONFIG.useLiveBackend
                  ? 'Connected to FastAPI backend. Memory Reflect uses live Hindsight Cloud.'
                  : 'Running on simulated local telemetry. External providers disconnected.'}
              </TooltipContent>
            </Tooltip>

            <div className="relative">
              <Button
                variant="ghost"
                size="icon"
                onClick={() => {
                  setNotificationsOpen((prev) => !prev)
                  setProfileOpen(false)
                }}
                aria-label="Notification center"
                className="relative h-8 w-8"
              >
                <Bell className="h-4 w-4" />
                {firingAlerts.length > 0 && (
                  <span className="absolute right-1.5 top-1.5 h-2 w-2 rounded-full bg-[#B91C1C]" />
                )}
              </Button>
              {notificationsOpen && (
                <div className="absolute right-0 top-10 z-40 w-80 rounded-[10px] border border-[#DDE5E0] bg-white shadow-lg p-3">
                  <div className="flex items-center justify-between pb-2 border-b border-[#EEF2EF]">
                    <span className="text-xs font-semibold text-[#182824]">
                      Firing Alerts ({firingAlerts.length})
                    </span>
                    <Link
                      to="/app/alerts"
                      onClick={() => setNotificationsOpen(false)}
                      className="text-xs text-[#356859] hover:underline font-medium"
                    >
                      View all
                    </Link>
                  </div>
                  <div className="mt-2 space-y-2 max-h-64 overflow-y-auto">
                    {firingAlerts.length === 0 ? (
                      <p className="text-xs text-[#566760] py-3 text-center">
                        No firing alerts at this moment.
                      </p>
                    ) : (
                      firingAlerts.map((alert) => (
                        <Link
                          key={alert.id}
                          to={
                            alert.linkedIncidentId
                              ? `/app/incidents/${alert.linkedIncidentId}`
                              : '/app/alerts'
                          }
                          onClick={() => setNotificationsOpen(false)}
                          className="block rounded-[8px] border border-[#EEF2EF] bg-[#F6F8F7] p-2 text-xs hover:border-[#356859] transition-colors"
                        >
                          <div className="flex items-center justify-between">
                            <span className="font-mono font-medium text-[#B91C1C]">
                              {alert.severity} · {alert.serviceName}
                            </span>
                            <span className="text-[#566760]">
                              {formatRelativeTime(alert.triggeredAt)}
                            </span>
                          </div>
                          <p className="mt-1 text-[#182824]">{alert.title}</p>
                        </Link>
                      ))
                    )}
                  </div>
                </div>
              )}
            </div>

            <div className="relative">
              <button
                type="button"
                onClick={() => {
                  setProfileOpen((prev) => !prev)
                  setNotificationsOpen(false)
                }}
                className="flex items-center gap-2 rounded-[8px] border border-[#DDE5E0] bg-white px-2 py-1 text-xs font-medium text-[#182824] hover:bg-[#F6F8F7] cursor-pointer"
                aria-label="Profile menu"
              >
                <span className="flex h-6 w-6 items-center justify-center rounded-full bg-[#E3EFE9] text-[#356859] text-[11px] font-semibold">
                  {userInitials}
                </span>
                <span className="hidden md:inline">{userDisplayName}</span>
                {user && (
                  <Badge
                    variant={
                      user.role === 'Admin'
                        ? 'default'
                        : user.role === 'Responder'
                          ? 'success'
                          : 'neutral'
                    }
                    className="hidden sm:inline-flex text-[10px] px-1.5 py-0"
                  >
                    {user.role}
                  </Badge>
                )}
              </button>
              {profileOpen && (
                <div className="absolute right-0 top-10 z-40 w-64 rounded-[10px] border border-[#DDE5E0] bg-white shadow-lg p-2">
                  <div className="px-2.5 py-2 border-b border-[#EEF2EF] space-y-1">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-semibold text-[#182824] truncate">
                        {userDisplayName}
                      </span>
                      {user && (
                        <Badge
                          variant={
                            user.role === 'Admin'
                              ? 'default'
                              : user.role === 'Responder'
                                ? 'success'
                                : 'neutral'
                          }
                          className="text-[10px] px-1.5 py-0 shrink-0"
                        >
                          {user.role}
                        </Badge>
                      )}
                    </div>
                    <div className="text-[11px] text-[#566760] truncate">
                      {user?.email ?? state?.settings.workspaceName ?? 'Prod-Demo SRE'}
                    </div>
                  </div>
                  <div className="pt-1 space-y-0.5">
                    <Link
                      to="/app/settings"
                      onClick={() => setProfileOpen(false)}
                      className="flex items-center gap-2 rounded-[6px] px-2.5 py-1.5 text-xs text-[#566760] hover:bg-[#F6F8F7] hover:text-[#182824]"
                    >
                      <UserCheck className="h-3.5 w-3.5" /> Workspace Settings
                    </Link>
                    <Link
                      to="/demo"
                      onClick={() => setProfileOpen(false)}
                      className="flex items-center gap-2 rounded-[6px] px-2.5 py-1.5 text-xs text-[#566760] hover:bg-[#F6F8F7] hover:text-[#182824]"
                    >
                      <FlaskConical className="h-3.5 w-3.5" /> Memory Impact Lab
                    </Link>
                    {isAdmin && (
                      <button
                        type="button"
                        onClick={() => {
                          setProfileOpen(false)
                          setResetConfirmOpen(true)
                        }}
                        className="w-full flex items-center gap-2 rounded-[6px] px-2.5 py-1.5 text-xs text-[#B91C1C] hover:bg-[#FEF2F2] cursor-pointer"
                      >
                        <RotateCcw className="h-3.5 w-3.5" /> Reset Demo Data
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => {
                        setProfileOpen(false)
                        logout()
                        navigate('/login', { replace: true })
                      }}
                      className="w-full flex items-center gap-2 rounded-[6px] px-2.5 py-1.5 text-xs text-[#182824] hover:bg-[#F6F8F7] cursor-pointer border-t border-[#EEF2EF] mt-1 pt-2"
                    >
                      <LogOut className="h-3.5 w-3.5 text-[#566760]" /> Sign Out
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        </header>

        <main
          className={cn(
            'flex-1 w-full max-w-[1440px] mx-auto iq-page-enter',
            state?.settings.compactDensity ? 'px-4 py-4 lg:px-6' : 'px-4 py-6 lg:px-8',
          )}
        >
          {isViewer && (
            <div className="mb-4 rounded-[8px] border border-[#DDE5E0] bg-white px-3.5 py-2 text-xs text-[#566760] flex items-center gap-2">
              <Lock className="h-3.5 w-3.5 text-[#356859] shrink-0" />
              <span>
                Signed in as <strong className="text-[#182824]">{userDisplayName}</strong> with{' '}
                <strong className="text-[#182824]">Viewer</strong> (read-only) permissions. Incident
                mutations, investigations, and admin settings are restricted.
              </span>
            </div>
          )}
          <Outlet />
        </main>
      </div>

      <Dialog open={resetConfirmOpen} onOpenChange={setResetConfirmOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Reset Demo Environment?</DialogTitle>
            <DialogDescription>
              This restores the initial synthetic incidents, verified memories, alerts, and Demo
              Lab progress in browser localStorage.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="outline" onClick={() => setResetConfirmOpen(false)}>
              Cancel
            </Button>
            <Button
              variant="destructive"
              onClick={handleConfirmReset}
              disabled={resetDemo.isPending}
            >
              Reset Demo Data
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}
