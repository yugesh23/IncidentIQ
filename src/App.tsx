import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom'
import { Toaster } from 'sonner'
import { AppShell } from '@/components/layout/AppShell'
import { ErrorBoundary } from '@/components/shared/ErrorBoundary'
import { TooltipProvider } from '@/components/ui/tooltip'
import { IntegrationsPage, SettingsPage } from '@/pages/AdminPages'
import { AnalyticsPage } from '@/pages/AnalyticsPage'
import { ComparisonPage } from '@/pages/ComparisonPage'
import { DashboardPage } from '@/pages/DashboardPage'
import { DemoPortalPage } from '@/pages/DemoPortalPage'
import { IncidentDetailPage } from '@/pages/IncidentDetailPage'
import { IncidentsPage } from '@/pages/IncidentsPage'
import { InvestigatePage } from '@/pages/InvestigatePage'
import { LandingPage } from '@/pages/LandingPage'
import { MemoryExplorerPage } from '@/pages/MemoryExplorerPage'
import { NewIncidentPage } from '@/pages/NewIncidentPage'
import { NotFoundPage } from '@/pages/NotFoundPage'
import { PlaybooksPage } from '@/pages/PlaybooksPage'
import {
  ActivityPage,
  ReportDetailPage,
  ReportsPage,
} from '@/pages/ReportsAnalyticsActivityPage'
import { AlertsPage, ServicesPage } from '@/pages/ServicesAlertsPage'
import { SimulatorPage } from '@/pages/SimulatorPage'

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      retry: false,
      refetchOnWindowFocus: false,
    },
  },
})

export function AppRoutes() {
  return (
    <TooltipProvider delayDuration={250}>
      <Routes>
        <Route path="/" element={<LandingPage />} />

        <Route element={<AppShell />}>
          <Route path="/demo" element={<DemoPortalPage />} />
        </Route>

        <Route path="/app" element={<AppShell />}>
          <Route index element={<Navigate to="/app/dashboard" replace />} />
          <Route path="dashboard" element={<DashboardPage />} />
          <Route path="demo-lab" element={<DemoPortalPage />} />
          <Route path="incidents" element={<IncidentsPage />} />
          <Route path="incidents/new" element={<NewIncidentPage />} />
          <Route path="incidents/:id" element={<IncidentDetailPage />} />
          <Route path="investigate/:id" element={<InvestigatePage />} />
          <Route path="memory" element={<MemoryExplorerPage />} />
          <Route path="playbooks" element={<PlaybooksPage />} />
          <Route path="services" element={<ServicesPage />} />
          <Route path="alerts" element={<AlertsPage />} />
          <Route path="simulator" element={<SimulatorPage />} />
          <Route path="comparison" element={<ComparisonPage />} />
          <Route path="reports" element={<ReportsPage />} />
          <Route path="reports/:id" element={<ReportDetailPage />} />
          <Route path="analytics" element={<AnalyticsPage />} />
          <Route path="activity" element={<ActivityPage />} />
          <Route path="integrations" element={<IntegrationsPage />} />
          <Route path="settings" element={<SettingsPage />} />
          <Route path="*" element={<NotFoundPage />} />
        </Route>

        <Route path="*" element={<NotFoundPage />} />
      </Routes>
    </TooltipProvider>
  )
}

export function App() {
  return (
    <ErrorBoundary>
      <QueryClientProvider client={queryClient}>
        <BrowserRouter>
          <AppRoutes />
          <Toaster position="bottom-right" richColors closeButton />
        </BrowserRouter>
      </QueryClientProvider>
    </ErrorBoundary>
  )
}

export default App
