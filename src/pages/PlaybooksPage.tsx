import { useMemo, useState } from 'react'
import {
  BookOpen,
  CheckSquare,
  ChevronDown,
  ChevronUp,
  Plus,
  Search,
  ShieldAlert,
} from 'lucide-react'
import { toast } from 'sonner'
import { PageHeader } from '@/components/shared/PageHeader'
import { SeverityBadge } from '@/components/shared/StatusBadges'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Input, Textarea } from '@/components/ui/input'
import { EmptyState, PageLoadingSkeleton } from '@/components/ui/states'
import { useAuth } from '@/contexts/useAuth'
import { useIncidentIQMutations, useIncidentIQState } from '@/hooks/useIncidentIQData'

export function PlaybooksPage() {
  const { canOperate } = useAuth()
  const { data: state, isLoading } = useIncidentIQState()
  const { createPlaybook, recordPlaybookOutcome } = useIncidentIQMutations()
  const [search, setSearch] = useState('')
  const [selectedId, setSelectedId] = useState<string | null>(null)
  const [expandedCommands, setExpandedCommands] = useState(false)
  const [createOpen, setCreateOpen] = useState(false)

  const [name, setName] = useState('')
  const [category, setCategory] = useState('Application Runtime')
  const [triggers, setTriggers] = useState('')
  const [diagnostics, setDiagnostics] = useState('')
  const [mitigations, setMitigations] = useState('')
  const [verification, setVerification] = useState('')
  const [safety, setSafety] = useState('')

  const filteredPlaybooks = useMemo(() => {
    const q = search.trim().toLowerCase()
    return (state?.playbooks ?? []).filter(
      (p) =>
        !q ||
        p.name.toLowerCase().includes(q) ||
        p.serviceCategory.toLowerCase().includes(q) ||
        p.triggerConditions.some((t) => t.toLowerCase().includes(q)),
    )
  }, [state, search])

  const selectedPlaybook = useMemo(() => {
    if (!state || state.playbooks.length === 0) return undefined
    return (
      state.playbooks.find((p) => p.id === selectedId) ??
      filteredPlaybooks[0] ??
      state.playbooks[0]
    )
  }, [state, selectedId, filteredPlaybooks])

  const handleCreate = async () => {
    if (!name.trim() || !triggers.trim() || !mitigations.trim()) {
      toast.error('Playbook name, trigger conditions, and mitigation steps are required.')
      return
    }
    const splitLines = (v: string) =>
      v
        .split('\n')
        .map((s) => s.trim())
        .filter(Boolean)

    const pb = await createPlaybook.mutateAsync({
      name: name.trim(),
      serviceCategory: category.trim(),
      severityScope: ['P1', 'P2'],
      triggerConditions: splitLines(triggers),
      diagnosticChecklist: splitLines(diagnostics),
      mitigationSteps: splitLines(mitigations),
      recoveryVerification: splitLines(verification),
      safetyConsiderations: splitLines(safety),
    })
    setCreateOpen(false)
    setSelectedId(pb.id)
    setName('')
    setTriggers('')
    setDiagnostics('')
    setMitigations('')
    setVerification('')
    setSafety('')
    toast.success(`Created playbook ${pb.id}`)
  }

  if (isLoading || !state) {
    return <PageLoadingSkeleton />
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="Playbooks"
        description="Searchable troubleshooting workflows with interactive step outcome recording and safety guardrails."
        actions={
          <Button size="sm" disabled={!canOperate} onClick={() => setCreateOpen(true)}>
            <Plus className="h-3.5 w-3.5" /> New Playbook
          </Button>
        }
      />

      <div className="relative max-w-md">
        <Search className="pointer-events-none absolute left-2.5 top-1/2 -translate-y-1/2 h-4 w-4 text-[#8A9A93]" />
        <Input
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search playbooks by name, category, or trigger..."
          className="pl-8"
        />
      </div>

      {filteredPlaybooks.length === 0 ? (
        <EmptyState
          title="No playbooks match your search"
          description="Clear your search query or create a new troubleshooting runbook."
        />
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          <div className="lg:col-span-4 space-y-2.5">
            {filteredPlaybooks.map((pb) => {
              const active = selectedPlaybook?.id === pb.id
              return (
                <button
                  key={pb.id}
                  type="button"
                  onClick={() => setSelectedId(pb.id)}
                  className={`w-full text-left rounded-[10px] border p-4 transition-colors cursor-pointer ${
                    active
                      ? 'border-[#356859] bg-[#E3EFE9]/65'
                      : 'border-[#DDE5E0] bg-white hover:bg-[#F6F8F7]'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono text-xs font-semibold text-[#356859]">{pb.id}</span>
                    <Badge variant="neutral">{pb.serviceCategory}</Badge>
                  </div>
                  <div className="mt-1.5 text-sm font-semibold text-[#182824]">{pb.name}</div>
                  <div className="mt-2 flex items-center gap-1.5 flex-wrap">
                    {pb.severityScope.map((sev) => (
                      <SeverityBadge key={sev} severity={sev} compact />
                    ))}
                  </div>
                </button>
              )
            })}
          </div>

          <div className="lg:col-span-8">
            {selectedPlaybook && (
              <Card>
                <CardHeader>
                  <div className="flex items-center justify-between flex-wrap gap-2">
                    <div className="flex items-center gap-2">
                      <BookOpen className="h-4 w-4 text-[#356859]" />
                      <span className="font-mono text-xs font-semibold text-[#356859]">
                        {selectedPlaybook.id}
                      </span>
                      <Badge variant="neutral">{selectedPlaybook.serviceCategory}</Badge>
                    </div>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => setExpandedCommands((p) => !p)}
                    >
                      {expandedCommands ? (
                        <>
                          <ChevronUp className="h-3.5 w-3.5" /> Hide Technical Detail
                        </>
                      ) : (
                        <>
                          <ChevronDown className="h-3.5 w-3.5" /> Expand Technical Detail
                        </>
                      )}
                    </Button>
                  </div>
                  <CardTitle className="text-lg mt-1">{selectedPlaybook.name}</CardTitle>
                </CardHeader>
                <CardContent className="space-y-5 text-xs">
                  <div>
                    <h4 className="font-semibold uppercase tracking-wider text-[#566760] mb-1.5">
                      Trigger Conditions
                    </h4>
                    <ul className="space-y-1 text-[#182824]">
                      {selectedPlaybook.triggerConditions.map((t, i) => (
                        <li key={i}>• {t}</li>
                      ))}
                    </ul>
                  </div>

                  <div>
                    <h4 className="font-semibold uppercase tracking-wider text-[#566760] mb-2 flex items-center gap-1.5">
                      <CheckSquare className="h-3.5 w-3.5 text-[#356859]" /> Checklist Workflow
                      (Record Outcomes)
                    </h4>
                    <div className="space-y-2">
                      {selectedPlaybook.diagnosticChecklist.map((d, i) => {
                        const key = `diag-${i}`
                        const currentOutcome =
                          state.playbookStepOutcomes[`${selectedPlaybook.id}:${key}`]
                        return (
                          <div
                            key={i}
                            className="rounded-[8px] border border-[#DDE5E0] bg-[#F6F8F7] px-3 py-2.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2"
                          >
                            <span className="text-[#182824]">
                              {i + 1}. {d}
                            </span>
                            <div className="flex items-center gap-1.5 shrink-0">
                              {currentOutcome && (
                                <Badge
                                  variant={currentOutcome === 'Passed' ? 'success' : 'warning'}
                                >
                                  {currentOutcome}
                                </Badge>
                              )}
                              <Button
                                size="sm"
                                variant="outline"
                                onClick={() => {
                                  recordPlaybookOutcome.mutate({
                                    playbookId: selectedPlaybook.id,
                                    stepKey: key,
                                    outcome: 'Passed',
                                  })
                                  toast.success('Recorded step outcome: Passed')
                                }}
                              >
                                Pass
                              </Button>
                              <Button
                                size="sm"
                                variant="ghost"
                                onClick={() => {
                                  recordPlaybookOutcome.mutate({
                                    playbookId: selectedPlaybook.id,
                                    stepKey: key,
                                    outcome: 'Flagged',
                                  })
                                  toast.info('Recorded step outcome: Flagged')
                                }}
                              >
                                Flag
                              </Button>
                            </div>
                          </div>
                        )
                      })}
                    </div>
                  </div>

                  <div>
                    <h4 className="font-semibold uppercase tracking-wider text-[#566760] mb-1.5">
                      Mitigation Steps (Manual Operator Execution)
                    </h4>
                    <ol className="space-y-1.5 text-[#182824]">
                      {selectedPlaybook.mitigationSteps.map((m, i) => (
                        <li key={i} className="rounded-[8px] border border-[#DDE5E0] px-3 py-2">
                          <span className="font-mono font-semibold text-[#356859] mr-2">
                            Step {i + 1}
                          </span>
                          {m}
                          {expandedCommands && (
                            <div className="mt-1 font-mono text-[11px] text-[#566760]">
                              Advisory guardrail: verify service telemetry before &amp; after step{' '}
                              {i + 1}.
                            </div>
                          )}
                        </li>
                      ))}
                    </ol>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div className="rounded-[8px] border border-[#BBF7D0] bg-[#F0FDF4] p-3 space-y-1.5">
                      <div className="font-semibold text-[#15803D]">Recovery Verification</div>
                      <ul className="space-y-1 text-[#15803D]">
                        {selectedPlaybook.recoveryVerification.map((r, i) => (
                          <li key={i}>• {r}</li>
                        ))}
                      </ul>
                    </div>
                    <div className="rounded-[8px] border border-[#FDE68A] bg-[#FFFBEB] p-3 space-y-1.5">
                      <div className="font-semibold text-[#B45309] flex items-center gap-1.5">
                        <ShieldAlert className="h-3.5 w-3.5" /> Safety Considerations
                      </div>
                      <ul className="space-y-1 text-[#B45309]">
                        {selectedPlaybook.safetyConsiderations.map((s, i) => (
                          <li key={i}>• {s}</li>
                        ))}
                      </ul>
                    </div>
                  </div>
                </CardContent>
              </Card>
            )}
          </div>
        </div>
      )}

      <Dialog open={createOpen} onOpenChange={setCreateOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Create Troubleshooting Playbook</DialogTitle>
            <DialogDescription>
              Enter one item per line for checklist, mitigation, and safety fields.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-3">
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="text-xs font-medium">Playbook Name *</label>
                <Input value={name} onChange={(e) => setName(e.target.value)} className="mt-1" />
              </div>
              <div>
                <label className="text-xs font-medium">Service Category</label>
                <Input
                  value={category}
                  onChange={(e) => setCategory(e.target.value)}
                  className="mt-1"
                />
              </div>
            </div>
            <div>
              <label className="text-xs font-medium">Trigger Conditions *</label>
              <Textarea
                value={triggers}
                onChange={(e) => setTriggers(e.target.value)}
                className="mt-1 min-h-[60px]"
              />
            </div>
            <div>
              <label className="text-xs font-medium">Diagnostic Checklist</label>
              <Textarea
                value={diagnostics}
                onChange={(e) => setDiagnostics(e.target.value)}
                className="mt-1 min-h-[60px]"
              />
            </div>
            <div>
              <label className="text-xs font-medium">Mitigation Steps *</label>
              <Textarea
                value={mitigations}
                onChange={(e) => setMitigations(e.target.value)}
                className="mt-1 min-h-[60px]"
              />
            </div>
            <div>
              <label className="text-xs font-medium">Recovery Verification</label>
              <Textarea
                value={verification}
                onChange={(e) => setVerification(e.target.value)}
                className="mt-1 min-h-[54px]"
              />
            </div>
            <div>
              <label className="text-xs font-medium">Safety Considerations</label>
              <Textarea
                value={safety}
                onChange={(e) => setSafety(e.target.value)}
                className="mt-1 min-h-[54px]"
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setCreateOpen(false)}>
              Cancel
            </Button>
            <Button onClick={handleCreate}>Save Playbook</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}
