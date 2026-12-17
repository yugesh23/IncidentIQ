import { useState } from 'react'
import { Link } from 'react-router-dom'
import {
  Activity,
  ArrowRight,
  BrainCircuit,
  CheckCircle2,
  Database,
  FileSearch,
  Lock,
  ShieldCheck,
  XCircle,
} from 'lucide-react'
import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import { Logo } from '@/components/brand/Logo'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'

const HERO_LATENCY_DATA = [
  { time: '20:00', latencyMs: 145 },
  { time: '20:05', latencyMs: 210 },
  { time: '20:10', latencyMs: 640 },
  { time: '20:15', latencyMs: 1180 },
  { time: '20:20', latencyMs: 1340 },
  { time: '20:25', latencyMs: 1290 },
]

const WORKFLOW_STEPS = [
  {
    num: '01',
    title: 'Detect',
    desc: 'Capture service anomalies, error spikes, and structured logs in one prioritized queue.',
    icon: Activity,
  },
  {
    num: '02',
    title: 'Investigate',
    desc: 'Translate raw traces into plain-language evidence and ranked root-cause hypotheses.',
    icon: FileSearch,
  },
  {
    num: '03',
    title: 'Remember',
    desc: 'Recall verified historical incidents, proven fixes, and failed attempts to avoid.',
    icon: Database,
  },
  {
    num: '04',
    title: 'Resolve',
    desc: 'Require explicit engineer confirmation before applying actions or storing new lessons.',
    icon: ShieldCheck,
  },
]

export function LandingPage() {
  const [heroApproved, setHeroApproved] = useState(false)
  const [comparisonMode, setComparisonMode] = useState<'without' | 'with'>('with')

  return (
    <div className="min-h-screen bg-[#F6F8F7] text-[#182824]">
      {/* Minimal Header — no duplicate nav links */}
      <header className="sticky top-0 z-30 border-b border-[#DDE5E0] bg-white/95 backdrop-blur-xs">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 sm:px-6">
          <Link to="/">
            <Logo />
          </Link>
          <nav className="hidden md:flex items-center gap-7 text-sm font-medium text-[#566760]">
            <a href="#problem" className="hover:text-[#182824] transition-colors">
              Why Memory
            </a>
            <a href="#workflow" className="hover:text-[#182824] transition-colors">
              Workflow
            </a>
            <a href="#governance" className="hover:text-[#182824] transition-colors">
              Human Control
            </a>
          </nav>
          <div className="flex items-center gap-3">
            <Link
              to="/login"
              className="text-xs sm:text-sm font-medium text-[#566760] hover:text-[#182824] transition-colors"
            >
              Sign In
            </Link>
            <Button size="sm" asChild>
              <Link to="/demo">
                Launch Interactive Demo <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </Button>
          </div>
        </div>
      </header>

      {/* Hero Section */}
      <section className="border-b border-[#DDE5E0] bg-white">
        <div className="mx-auto max-w-6xl px-4 py-14 sm:px-6 lg:py-20">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
            <div className="lg:col-span-5 space-y-5">
              <h1 className="font-display text-4xl sm:text-[44px] font-extrabold tracking-tight text-[#182824] leading-[1.1]">
                Resolve faster. Remember everything.
              </h1>
              <p className="text-base text-[#566760] leading-relaxed">
                Teams repeatedly lose hours re-investigating outages they already solved months
                earlier. IncidentIQ pairs evidence-first investigation with persistent operational
                memory—so every verified resolution sharpens the next response.
              </p>
              <div className="flex flex-wrap items-center gap-4 pt-1">
                <Button size="lg" asChild>
                  <Link to="/demo">
                    Launch Interactive Demo <ArrowRight className="h-4 w-4" />
                  </Link>
                </Button>
                <Link
                  to="/app/dashboard"
                  className="text-sm font-medium text-[#356859] hover:text-[#285346] hover:underline"
                >
                  Open Command Center →
                </Link>
              </div>
              <p className="text-xs text-[#566760]">
                Frontend interactive sandbox using deterministic simulated telemetry.
              </p>
            </div>

            {/* Realistic Interactive Investigation Preview */}
            <div className="lg:col-span-7">
              <Card className="border-[#DDE5E0] shadow-[0_8px_24px_rgba(24,40,36,0.06)] overflow-hidden">
                <div className="flex items-center justify-between border-b border-[#DDE5E0] bg-[#F6F8F7] px-4 py-2.5 text-xs">
                  <div className="flex items-center gap-2 min-w-0">
                    <span className="h-2 w-2 rounded-full bg-[#B91C1C] shrink-0" />
                    <span className="font-mono font-semibold text-[#182824]">payments-gateway</span>
                    <span className="text-[#566760] truncate">· INC-1042 Investigation Preview</span>
                  </div>
                  <Badge variant="critical">P1 — Critical</Badge>
                </div>

                <CardContent className="p-4 sm:p-5 space-y-4">
                  <div>
                    <div className="flex items-center justify-between text-xs mb-1.5">
                      <span className="font-medium text-[#182824]">
                        Upstream PSP Response Latency (Simulated)
                      </span>
                      <span className="font-mono text-[#B91C1C] font-semibold">1,290 ms p95</span>
                    </div>
                    <div className="h-32 w-full rounded-[8px] border border-[#EEF2EF] bg-[#F6F8F7] p-2">
                      <ResponsiveContainer width="100%" height="100%">
                        <AreaChart data={HERO_LATENCY_DATA}>
                          <CartesianGrid strokeDasharray="3 3" stroke="#DDE5E0" />
                          <XAxis dataKey="time" tick={{ fontSize: 10, fill: '#566760' }} />
                          <YAxis tick={{ fontSize: 10, fill: '#566760' }} width={34} />
                          <Tooltip />
                          <Area
                            type="monotone"
                            dataKey="latencyMs"
                            name="Latency (ms)"
                            stroke="#B91C1C"
                            fill="#FEE2E2"
                            strokeWidth={2}
                          />
                        </AreaChart>
                      </ResponsiveContainer>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                    <div className="rounded-[8px] border border-[#C6DDD1] bg-[#E3EFE9]/65 p-3 space-y-1">
                      <div className="flex items-center justify-between">
                        <span className="font-semibold text-[#356859] flex items-center gap-1">
                          <Database className="h-3.5 w-3.5" /> Historical Match
                        </span>
                        <span className="font-mono text-[11px] text-[#356859]">INC-0994</span>
                      </div>
                      <p className="text-[#182824] leading-snug">
                        Primary PSP EU-West TLS handshake stall matched prior verified outage.
                      </p>
                    </div>

                    <div className="rounded-[8px] border border-[#FECACA] bg-[#FEF2F2]/75 p-3 space-y-1">
                      <div className="font-semibold text-[#B91C1C] flex items-center gap-1">
                        <XCircle className="h-3.5 w-3.5" /> Previously Failed Attempt
                      </div>
                      <p className="text-[#7F1D1D] leading-snug">
                        Restarting payment pods only cleared local threads for ~90s before
                        re-saturation.
                      </p>
                    </div>
                  </div>

                  <div className="rounded-[8px] border border-[#DDE5E0] bg-[#F6F8F7] p-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div className="space-y-0.5 text-xs">
                      <div className="flex items-center gap-1.5">
                        <BrainCircuit className="h-3.5 w-3.5 text-[#356859]" />
                        <span className="font-semibold text-[#182824]">
                          Recommended Action (Human Verification Required)
                        </span>
                      </div>
                      <p className="text-[#566760]">
                        Failover EU-West card route to secondary PSP with strict idempotency keys.
                      </p>
                    </div>
                    <Button
                      size="sm"
                      variant={heroApproved ? 'secondary' : 'default'}
                      onClick={() => setHeroApproved((prev) => !prev)}
                      className="shrink-0"
                    >
                      {heroApproved ? (
                        <>
                          <CheckCircle2 className="h-3.5 w-3.5" /> Verified by Engineer
                        </>
                      ) : (
                        'Verify Step'
                      )}
                    </Button>
                  </div>
                </CardContent>
              </Card>
            </div>
          </div>
        </div>
      </section>

      {/* Section 1: Problem & Traditional vs Memory-Powered Response */}
      <section id="problem" className="mx-auto max-w-6xl px-4 py-14 sm:px-6 space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div className="max-w-2xl">
            <h2 className="font-display text-2xl font-bold tracking-tight text-[#182824]">
              Traditional triage vs. memory-powered response
            </h2>
            <p className="mt-2 text-sm text-[#566760]">
              Dashboards show what is broken right now, but forget what failed during the last
              outage. Toggle below to compare how persistent memory changes the first five minutes.
            </p>
          </div>
          <div
            role="group"
            aria-label="Comparison preview toggle"
            className="inline-flex rounded-[8px] border border-[#DDE5E0] bg-white p-1 shrink-0"
          >
            <button
              type="button"
              onClick={() => setComparisonMode('without')}
              className={`rounded-[6px] px-3 py-1.5 text-xs font-medium transition-colors cursor-pointer ${
                comparisonMode === 'without'
                  ? 'bg-[#F6F8F7] text-[#182824] font-semibold'
                  : 'text-[#566760] hover:text-[#182824]'
              }`}
            >
              Traditional (Stateless)
            </button>
            <button
              type="button"
              onClick={() => setComparisonMode('with')}
              className={`rounded-[6px] px-3 py-1.5 text-xs font-medium transition-colors cursor-pointer ${
                comparisonMode === 'with'
                  ? 'bg-[#356859] text-white'
                  : 'text-[#566760] hover:text-[#182824]'
              }`}
            >
              IncidentIQ (With Memory)
            </button>
          </div>
        </div>

        <Card className={comparisonMode === 'with' ? 'border-[#C6DDD1]' : ''}>
          <CardContent className="p-6 grid grid-cols-1 md:grid-cols-3 gap-6 text-xs">
            <div>
              <div className="font-semibold text-[#566760] uppercase tracking-wider mb-1.5">
                Historical Context Surfaced
              </div>
              {comparisonMode === 'with' ? (
                <p className="text-sm font-medium text-[#356859]">
                  Recalls INC-0994 (MEM-202): identical upstream TLS handshake stall and thread
                  exhaustion pattern.
                </p>
              ) : (
                <p className="text-sm text-[#566760]">
                  0 historical incidents retrieved. Responders start from raw 5xx metrics and chat
                  archaeology.
                </p>
              )}
            </div>
            <div>
              <div className="font-semibold text-[#566760] uppercase tracking-wider mb-1.5">
                Diagnostic &amp; Mitigation Path
              </div>
              {comparisonMode === 'with' ? (
                <p className="text-sm text-[#182824]">
                  Warns against blind pod restarts and highlights secondary PSP failover checks
                  immediately.
                </p>
              ) : (
                <p className="text-sm text-[#182824]">
                  Engineers often retry pod restarts or pool tweaks that previously failed under
                  identical symptoms.
                </p>
              )}
            </div>
            <div>
              <div className="font-semibold text-[#566760] uppercase tracking-wider mb-1.5">
                Operational Learning Loop
              </div>
              {comparisonMode === 'with' ? (
                <p className="text-sm text-[#182824]">
                  Verified root cause, successful fix, and failed attempts are retained only after
                  human sign-off.
                </p>
              ) : (
                <p className="text-sm text-[#566760]">
                  Lessons remain isolated in closed tickets and rarely surface during the next
                  on-call shift.
                </p>
              )}
            </div>
          </CardContent>
        </Card>
      </section>

      {/* Section 2: Detect, Investigate, Remember, Resolve + Human Control */}
      <section id="workflow" className="border-y border-[#DDE5E0] bg-white">
        <div className="mx-auto max-w-6xl px-4 py-14 sm:px-6 space-y-10">
          <div className="max-w-2xl">
            <h2 className="font-display text-2xl font-bold tracking-tight text-[#182824]">
              Detect, Investigate, Remember, Resolve
            </h2>
            <p className="mt-2 text-sm text-[#566760]">
              Structured around clear operational stages where engineers stay in command of every
              decision.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {WORKFLOW_STEPS.map((item) => {
              const Icon = item.icon
              return (
                <Card key={item.num}>
                  <CardContent className="pt-5 space-y-2.5">
                    <div className="flex items-center justify-between">
                      <span className="font-mono text-xs font-semibold text-[#356859]">
                        {item.num}
                      </span>
                      <Icon className="h-4 w-4 text-[#0369A1]" />
                    </div>
                    <h3 className="font-display text-sm font-semibold text-[#182824]">
                      {item.title}
                    </h3>
                    <p className="text-xs leading-relaxed text-[#566760]">{item.desc}</p>
                  </CardContent>
                </Card>
              )
            })}
          </div>

          <div
            id="governance"
            className="rounded-[10px] border border-[#C6DDD1] bg-[#E3EFE9]/45 p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
          >
            <div className="flex items-start gap-3">
              <Lock className="h-5 w-5 text-[#356859] shrink-0 mt-0.5" />
              <div className="space-y-1 text-xs">
                <div className="font-display text-sm font-semibold text-[#182824]">
                  Human-Controlled Decision-Making
                </div>
                <p className="text-[#566760] max-w-2xl">
                  IncidentIQ separates observed logs, recalled memories, and unverified AI
                  hypotheses. It never executes automated infrastructure changes and never retains
                  unverified guesses as confirmed knowledge.
                </p>
              </div>
            </div>
            <Button size="sm" asChild className="shrink-0">
              <Link to="/demo">
                Launch Interactive Demo <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </Button>
          </div>
        </div>
      </section>

      {/* Minimal Footer */}
      <footer className="bg-[#F6F8F7]">
        <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 text-xs text-[#566760]">
          <div>
            <span className="font-semibold text-[#182824]">IncidentIQ</span> — Resolve faster.
            Remember everything. Built for Hack With Hyderabad 4.0.
          </div>
          <div className="flex items-center gap-5">
            <Link to="/app/dashboard" className="hover:text-[#182824]">
              Command Center
            </Link>
            <Link to="/app/memory" className="hover:text-[#182824]">
              Memory
            </Link>
            <Link to="/demo" className="hover:text-[#182824]">
              Demo Lab
            </Link>
          </div>
        </div>
      </footer>
    </div>
  )
}
