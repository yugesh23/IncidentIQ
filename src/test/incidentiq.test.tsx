import '@testing-library/jest-dom/vitest'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { beforeEach, describe, expect, it } from 'vitest'
import { AppRoutes } from '@/App'
import { computeDashboardMetrics, mockApiClient } from '@/services/api'
import { loadDemoState, resetDemoState, STORAGE_KEY } from '@/services/api/storage'

function renderAtRoute(route: string) {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  })
  return render(
    <QueryClientProvider client={queryClient}>
      <MemoryRouter initialEntries={[route]}>
        <AppRoutes />
      </MemoryRouter>
    </QueryClientProvider>,
  )
}

describe('IncidentIQ Mock API & Persistence', () => {
  beforeEach(() => {
    window.localStorage.clear()
    resetDemoState()
  })

  it('seeds baseline synthetic data and computes dashboard metrics accurately', () => {
    const state = loadDemoState()
    const metrics = computeDashboardMetrics(state)
    expect(state.incidents.length).toBeGreaterThanOrEqual(6)
    expect(state.memories.length).toBeGreaterThanOrEqual(6)
    expect(metrics.activeCount).toBe(3)
    expect(metrics.criticalCount).toBe(1)
    expect(metrics.resolvedCount).toBe(3)
    expect(metrics.storedMemoriesCount).toBe(6)
  })

  it('creates an incident with uploaded log lines, records failed attempt, and retains verified memory', async () => {
    const created = await mockApiClient.createIncident({
      title: 'Test P1 checkout timeout',
      summary: 'Simulated test summary for pool saturation.',
      serviceName: 'checkout-service',
      severity: 'P1',
      assignedResponder: 'Ananya Rao',
      businessImpact: 'Elevated 503 errors on checkout.',
      initialLogMessage: 'ERROR HikariPool-1 - Connection is not available\nWARN wait queue=45',
      uploadedLogFilename: 'checkout-error.log',
    })

    expect(created.id).toMatch(/^INC-/)
    expect(created.status).toBe('Detected')
    expect(created.logs).toHaveLength(2)
    expect(created.logs[0].source).toContain('checkout-error.log')

    await mockApiClient.runInvestigation(created.id, false)
    const afterAttempt = await mockApiClient.recordAttempt(
      created.id,
      'Doubled HikariPool size — worsened lock contention',
      'Ananya Rao',
    )
    expect(afterAttempt.failedAttempts).toHaveLength(1)

    await expect(
      mockApiClient.resolveIncident({
        incidentId: created.id,
        confirmedRootCause: '',
        resolutionNotes: '',
        successfulActions: [],
        failedAttempts: [],
        retainToMemory: true,
      }),
    ).rejects.toThrow()

    const beforeCount = loadDemoState().memories.length
    const result = await mockApiClient.resolveIncident({
      incidentId: created.id,
      confirmedRootCause: 'External HTTP call inside orderTx starved pool',
      resolutionNotes: 'Applied PgBouncer 5000ms idle-in-transaction timeout.',
      successfulActions: ['Apply PgBouncer timeout'],
      failedAttempts: [],
      retainToMemory: true,
      generatePostmortem: true,
    })

    expect(result.incident.status).toBe('Resolved')
    expect(result.incident.memoryRetained).toBe(true)
    expect(result.createdMemory?.failedAttempts).toContain(
      'Doubled HikariPool size — worsened lock contention',
    )
    expect(result.createdReport).toBeDefined()
    expect(loadDemoState().memories.length).toBe(beforeCount + 1)

    // Verify persistence in localStorage across reloads
    expect(window.localStorage.getItem(STORAGE_KEY)).toBeTruthy()
  })

  it('supports triggering simulator scenarios with modified symptoms', async () => {
    const sim = await mockApiClient.triggerSimulatorScenario('sim-db-pool', true)
    expect(sim.title).toContain('Modified Symptom')
    expect(sim.logs[0].message).toContain('PgBouncer')
  })

  it('deletes a demo incident while preserving stored memories', async () => {
    const memoriesBefore = loadDemoState().memories.length
    await mockApiClient.deleteIncident('INC-1040')
    const after = loadDemoState()
    expect(after.incidents.some((i) => i.id === 'INC-1040')).toBe(false)
    expect(after.memories.length).toBe(memoriesBefore)
  })
})

describe('IncidentIQ Routes, Branding & UI', () => {
  beforeEach(() => {
    window.localStorage.clear()
    resetDemoState()
  })

  it('renders IncidentIQ landing page without Nexus branding', () => {
    renderAtRoute('/')
    expect(
      screen.getByRole('heading', { name: /Resolve faster\. Remember everything\./i }),
    ).toBeInTheDocument()
    expect(screen.getAllByText(/Launch Interactive Demo/i).length).toBeGreaterThan(0)
    expect(document.body.textContent).not.toMatch(/nexus/i)
  })

  it('renders 404 page for unknown routes', () => {
    renderAtRoute('/non-existent-route')
    expect(screen.getByText(/404 — ROUTE NOT FOUND/i)).toBeInTheDocument()
  })

  it('renders Operational Memory with Incident History, Lessons Learned, and Memory Activity tabs', async () => {
    renderAtRoute('/app/memory')
    expect(await screen.findByText(/Operational Memory/i)).toBeInTheDocument()
    expect(screen.getByTestId('memory-count')).toHaveTextContent('6')
    expect(screen.getByRole('tab', { name: /Incident History/i })).toBeInTheDocument()
    expect(screen.getByRole('tab', { name: /Lessons Learned/i })).toBeInTheDocument()
    expect(screen.getByRole('tab', { name: /Memory Activity/i })).toBeInTheDocument()
  })

  it('renders Memory Comparison page with Without Memory and With Memory panels', async () => {
    renderAtRoute('/app/comparison')
    expect(await screen.findByRole('heading', { name: 'Without Memory' })).toBeInTheDocument()
    expect(screen.getByRole('heading', { name: 'With Memory' })).toBeInTheDocument()
    expect(screen.getByText(/What the Retrieved Memory Contributed/i)).toBeInTheDocument()
  })

  it('renders Integrations with accurate Disconnected, Degraded, and Simulated Local states', async () => {
    renderAtRoute('/app/integrations')
    expect(await screen.findByText('Groq')).toBeInTheDocument()
    expect(screen.getByText('Hindsight')).toBeInTheDocument()
    expect(screen.getByText('FastAPI')).toBeInTheDocument()
    expect(screen.getByText('PostgreSQL')).toBeInTheDocument()
    expect(screen.getByText('Prometheus')).toBeInTheDocument()
    expect(screen.getByText('Simulated Local')).toBeInTheDocument()
    expect(screen.getByText('Degraded')).toBeInTheDocument()
    expect(screen.getAllByText('Disconnected').length).toBeGreaterThanOrEqual(3)
  })
})
