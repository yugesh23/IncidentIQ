import '@testing-library/jest-dom/vitest'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { beforeEach, describe, expect, it, vi } from 'vitest'

vi.mock('@/config/env', () => ({
  API_CONFIG: {
    baseUrl: 'http://localhost:8000/api/v1',
    wsUrl: 'ws://localhost:8000/ws',
    useLiveBackend: false,
    requestTimeoutMs: 8000,
    maxRetries: 2,
  },
}))

import { AppRoutes } from '@/App'
import { computeDashboardMetrics, liveApiClient, mockApiClient } from '@/services/api'
import {
  getStoredAuthToken,
  MOCK_AUTH_USER_KEY,
  MOCK_SIGNED_OUT_KEY,
  setStoredAuthToken,
  subscribeUnauthorized,
} from '@/services/api/authStorage'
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
    window.sessionStorage.clear()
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

  it('generates a simulated Hindsight reflection without persisting synthetic memory records', async () => {
    const memoriesBefore = loadDemoState().memories.length
    await expect(mockApiClient.generateReflection('   ')).rejects.toThrow()

    const reflection = await mockApiClient.generateReflection(
      'Identify recurring incident patterns, successful resolutions, failed attempts and preventive recommendations.',
    )

    expect(reflection.status).toBe('simulated')
    expect(reflection.provider).toBe('Simulated Local Adapter')
    expect(reflection.isSimulated).toBe(true)
    expect(reflection.durationMs).toBeGreaterThanOrEqual(0)
    expect(reflection.generatedAt).toBeTruthy()
    expect(reflection.reflection).toContain('## Local Simulated Reflection Summary')
    expect(loadDemoState().memories.length).toBe(memoriesBefore)
  })

  it('calls POST /api/v1/memories/reflect cleanly in liveApiClient', async () => {
    const mockPayload = {
      status: 'completed',
      provider: 'Hindsight Cloud',
      query: 'Identify recurring patterns',
      reflection: '## Hindsight Cloud Synthesis\n- Recurring connection pool timeout.',
      generatedAt: '2026-12-17T12:00:00Z',
      durationMs: 1420,
      isSimulated: false,
    }
    const fetchMock = vi.fn().mockResolvedValue(
      new Response(JSON.stringify(mockPayload), {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      }),
    )
    vi.stubGlobal('fetch', fetchMock)

    try {
      const response = await liveApiClient.generateReflection('Identify recurring patterns')
      expect(fetchMock).toHaveBeenCalledTimes(1)
      const [url, init] = fetchMock.mock.calls[0] as [string, RequestInit]
      expect(url).toBe('http://localhost:8000/api/v1/memories/reflect')
      expect(init.method).toBe('POST')
      expect(init.body).toBe(JSON.stringify({ query: 'Identify recurring patterns' }))
      expect(response).toEqual(mockPayload)
    } finally {
      vi.unstubAllGlobals()
    }
  })

  it('clears stored token and emits unauthorized signal on live 401 without falling back to mock data', async () => {
    setStoredAuthToken('expired.jwt.token')
    const onUnauthorized = vi.fn()
    const unsubscribe = subscribeUnauthorized(onUnauthorized)
    const fetchMock = vi.fn().mockResolvedValue(
      new Response(JSON.stringify({ detail: 'Authentication token has expired' }), {
        status: 401,
        headers: { 'Content-Type': 'application/json' },
      }),
    )
    vi.stubGlobal('fetch', fetchMock)

    try {
      await expect(liveApiClient.getFullState()).rejects.toMatchObject({
        status: 401,
        code: 'HTTP_ERROR',
      })
      expect(getStoredAuthToken()).toBeNull()
      expect(onUnauthorized).toHaveBeenCalledWith('Authentication token has expired')
    } finally {
      unsubscribe()
      vi.unstubAllGlobals()
      setStoredAuthToken(null)
    }
  })
})

describe('IncidentIQ Routes, Branding & UI', () => {
  beforeEach(() => {
    window.localStorage.clear()
    window.sessionStorage.clear()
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

  it('generates and renders Markdown reflection inside the Memory Explorer Lessons Learned tab', async () => {
    renderAtRoute('/app/memory')
    const lessonsTab = await screen.findByRole('tab', { name: /Lessons Learned/i })
    fireEvent.mouseDown(lessonsTab)
    fireEvent.click(lessonsTab)

    expect(
      await screen.findByText(/Historical Intelligence \(Hindsight Reflect\)/i),
    ).toBeInTheDocument()

    const queryBox = screen.getByLabelText(/Reflection query/i)
    fireEvent.change(queryBox, {
      target: {
        value: 'Summarize recurring connection pool patterns and failed remediation steps.',
      },
    })

    const generateButton = screen.getByRole('button', { name: /Generate Reflection/i })
    fireEvent.click(generateButton)

    await waitFor(() => {
      expect(screen.getByText(/Local Simulated Reflection Summary/i)).toBeInTheDocument()
    })
    expect(screen.getByText(/Simulated Local Adapter/i)).toBeInTheDocument()
    expect(screen.getByRole('button', { name: /Copy Reflection/i })).toBeInTheDocument()
  })

  it('renders Memory Comparison page with Without Memory and With Memory panels', async () => {
    renderAtRoute('/app/comparison')
    expect(await screen.findByRole('heading', { name: 'Without Memory' })).toBeInTheDocument()
    expect(screen.getByRole('heading', { name: 'With Memory' })).toBeInTheDocument()
    expect(screen.getByText(/What the Retrieved Memory Contributed/i)).toBeInTheDocument()
  })

  it('runs Memory ON vs OFF comparison on two separate fresh incidents and distinguishes hypotheses from verified root cause', async () => {
    const runSpy = vi.spyOn(mockApiClient, 'runInvestigation')
    try {
      renderAtRoute('/app/comparison')
      const runButton = await screen.findByRole('button', { name: /Run Comparison/i })
      fireEvent.click(runButton)

      await waitFor(() => {
        expect(screen.getByText(/0 recalled \(disabled\)/i)).toBeInTheDocument()
        expect(screen.getByText(/1 recalled · 1 cited/i)).toBeInTheDocument()
      })

      expect(runSpy).toHaveBeenCalledTimes(2)
      const [baselineId, baselineMem] = runSpy.mock.calls[0]
      const [memoryId, memoryMem] = runSpy.mock.calls[1]
      expect(baselineMem).toBe(false)
      expect(memoryMem).toBe(true)
      expect(baselineId).not.toBe(memoryId)

      expect(screen.getAllByText(/AI-Generated · Unverified/i)).toHaveLength(2)
      expect(screen.getAllByText(/Awaiting Verification/i)).toHaveLength(2)
      expect(screen.getAllByText(/MEM-201/i).length).toBeGreaterThan(0)
    } finally {
      runSpy.mockRestore()
    }
  })

  it('preserves completed baseline result independently and retries a failed memory-assisted investigation', async () => {
    const originalRun = mockApiClient.runInvestigation.bind(mockApiClient)
    const runSpy = vi
      .spyOn(mockApiClient, 'runInvestigation')
      .mockImplementationOnce((id, memoryEnabled) => originalRun(id, memoryEnabled))
      .mockRejectedValueOnce(new Error('Simulated Hindsight recall timeout'))
      .mockImplementationOnce((id, memoryEnabled) => originalRun(id, memoryEnabled))

    try {
      renderAtRoute('/app/comparison')
      const runButton = await screen.findByRole('button', { name: /Run Comparison/i })
      fireEvent.click(runButton)

      await waitFor(() => {
        expect(screen.getByText(/0 recalled \(disabled\)/i)).toBeInTheDocument()
        expect(screen.getByText(/Simulated Hindsight recall timeout/i)).toBeInTheDocument()
      })

      const retryButton = screen.getByRole('button', { name: /Retry With Memory/i })
      fireEvent.click(retryButton)

      await waitFor(() => {
        expect(screen.getByText(/1 recalled · 1 cited/i)).toBeInTheDocument()
      })
      // Baseline remains intact after independent retry
      expect(screen.getByText(/0 recalled \(disabled\)/i)).toBeInTheDocument()
    } finally {
      runSpy.mockRestore()
    }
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

  it('renders Login and Register pages, registers a Viewer user, and restricts write actions', async () => {
    window.localStorage.setItem(MOCK_SIGNED_OUT_KEY, 'true')
    renderAtRoute('/register')
    expect(
      await screen.findByRole('heading', { name: /Create IncidentIQ Account/i }),
    ).toBeInTheDocument()

    fireEvent.change(screen.getByLabelText(/Full Name/i), { target: { value: 'Priya Viewer' } })
    fireEvent.change(screen.getByLabelText(/Work Email/i), {
      target: { value: 'priya.viewer@incidentiq.test' },
    })
    fireEvent.change(screen.getByLabelText(/^Password/i), {
      target: { value: 'StrongViewerPass123' },
    })
    fireEvent.change(screen.getByLabelText(/Confirm Password/i), {
      target: { value: 'StrongViewerPass123' },
    })

    fireEvent.click(screen.getByRole('button', { name: /Create Viewer Account/i }))

    expect(await screen.findByText(/Signed in as/i)).toBeInTheDocument()
    expect(screen.getAllByText(/Priya Viewer/).length).toBeGreaterThanOrEqual(2)
    expect(window.localStorage.getItem(MOCK_AUTH_USER_KEY)).toContain('"role":"Viewer"')

    // Verify Viewer cannot access Comparison "Run Comparison" mutation control
    fireEvent.click(screen.getByRole('link', { name: /Demo Lab/i }))
    fireEvent.click(await screen.findByRole('link', { name: /Memory Comparison/i }))
    expect(await screen.findByRole('button', { name: /Run Comparison/i })).toBeDisabled()

    // Sign out redirects to /login
    fireEvent.click(screen.getByLabelText(/Profile menu/i))
    fireEvent.click(screen.getByRole('button', { name: /Sign Out/i }))
    expect(await screen.findByRole('heading', { name: /Sign in to IncidentIQ/i })).toBeInTheDocument()
  })

  it('displays error on invalid login credentials without granting access', async () => {
    window.localStorage.setItem(MOCK_SIGNED_OUT_KEY, 'true')
    renderAtRoute('/login')
    expect(await screen.findByRole('heading', { name: /Sign in to IncidentIQ/i })).toBeInTheDocument()

    fireEvent.change(screen.getByLabelText(/Work Email/i), {
      target: { value: 'unknown@incidentiq.test' },
    })
    fireEvent.change(screen.getByLabelText(/^Password/i), { target: { value: 'badpass' } })
    fireEvent.click(screen.getByRole('button', { name: /^Sign In$/i }))

    expect(await screen.findByRole('alert')).toHaveTextContent(/Invalid email or password/i)
    expect(screen.getByRole('heading', { name: /Sign in to IncidentIQ/i })).toBeInTheDocument()
  })
})
