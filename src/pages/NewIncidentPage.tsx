import { useState, type ChangeEvent } from 'react'
import { useNavigate } from 'react-router-dom'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { FileText, Upload } from 'lucide-react'
import { z } from 'zod'
import { toast } from 'sonner'
import { PageHeader } from '@/components/shared/PageHeader'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Input, Select, Textarea } from '@/components/ui/input'
import { useAuth } from '@/contexts/useAuth'
import { useIncidentIQMutations, useIncidentIQState } from '@/hooks/useIncidentIQData'

const MAX_LOG_FILE_BYTES = 256 * 1024
const ALLOWED_EXTENSIONS = ['.log', '.txt', '.json']

const createIncidentSchema = z.object({
  title: z.string().min(6, 'Provide a concise incident title (min 6 characters).'),
  serviceName: z.string().min(1, 'Select an affected service.'),
  severity: z.enum(['P1', 'P2', 'P3', 'P4']),
  assignedResponder: z.string().min(2, 'Assign an initial responder.'),
  businessImpact: z.string().min(6, 'Describe customer or system business impact.'),
  summary: z.string().min(10, 'Provide a brief operational summary.'),
  initialLogMessage: z.string().optional(),
})

type CreateIncidentFormValues = z.infer<typeof createIncidentSchema>

export function NewIncidentPage() {
  const { canOperate } = useAuth()
  const { data: state } = useIncidentIQState()
  const { createIncident } = useIncidentIQMutations()
  const navigate = useNavigate()

  const [uploadedFilename, setUploadedFilename] = useState<string | null>(null)
  const [fileError, setFileError] = useState<string | null>(null)

  const {
    register,
    handleSubmit,
    setValue,
    formState: { errors, isSubmitting },
  } = useForm<CreateIncidentFormValues>({
    resolver: zodResolver(createIncidentSchema),
    defaultValues: {
      severity: 'P2',
      serviceName: state?.services[0]?.name ?? 'checkout-service',
      assignedResponder: (state?.settings.defaultResponder ?? 'Ananya Rao').split(' (')[0],
    },
  })

  const handleLogFileUpload = async (e: ChangeEvent<HTMLInputElement>) => {
    setFileError(null)
    const file = e.target.files?.[0]
    if (!file) return

    const lower = file.name.toLowerCase()
    const validExt = ALLOWED_EXTENSIONS.some((ext) => lower.endsWith(ext))
    if (!validExt) {
      setFileError('Only plain-text .log, .txt, or .json files are accepted.')
      return
    }
    if (file.size > MAX_LOG_FILE_BYTES) {
      setFileError('Log file must be under 256 KB.')
      return
    }

    try {
      const rawText = await file.text()
      // Strip non-printable control chars except tab/LF/CR for safe display
      const sanitized = Array.from(rawText)
        .filter((ch) => {
          const code = ch.charCodeAt(0)
          return code === 9 || code === 10 || code === 13 || (code >= 32 && code !== 127)
        })
        .join('')
        .slice(0, 6000)
      if (!sanitized.trim()) {
        setFileError('Uploaded file appears empty.')
        return
      }
      setValue('initialLogMessage', sanitized, { shouldValidate: true })
      setUploadedFilename(file.name)
      toast.success(`Loaded log excerpt from ${file.name}`)
    } catch {
      setFileError('Unable to read the selected text file.')
    }
  }

  const onSubmit = async (values: CreateIncidentFormValues) => {
    const created = await createIncident.mutateAsync({
      ...values,
      uploadedLogFilename: uploadedFilename ?? undefined,
    })
    toast.success(`Created incident ${created.id}`)
    navigate(`/app/incidents/${created.id}`)
  }

  return (
    <div className="space-y-5 max-w-3xl">
      <PageHeader
        title="Create Incident"
        description="Log an operational incident with structured metadata, raw log input, or a safe text-file upload."
      />

      <Card>
        <CardHeader>
          <CardTitle>Incident Metadata &amp; Initial Signal</CardTitle>
          <CardDescription>
            Records persist locally in browser storage and immediately update Command Center
            metrics.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
            <div>
              <label className="text-xs font-medium text-[#182824]">Incident Title *</label>
              <Input
                {...register('title')}
                placeholder="e.g. Checkout service HikariPool timeout during promo spike"
                className="mt-1"
              />
              {errors.title && (
                <p className="mt-1 text-xs text-[#B91C1C]">{errors.title.message}</p>
              )}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div>
                <label className="text-xs font-medium text-[#182824]">Affected Service *</label>
                <Select {...register('serviceName')} className="mt-1">
                  {(state?.services ?? []).map((svc) => (
                    <option key={svc.id} value={svc.name}>
                      {svc.name}
                    </option>
                  ))}
                </Select>
                {errors.serviceName && (
                  <p className="mt-1 text-xs text-[#B91C1C]">{errors.serviceName.message}</p>
                )}
              </div>

              <div>
                <label className="text-xs font-medium text-[#182824]">Severity *</label>
                <Select {...register('severity')} className="mt-1">
                  <option value="P1">P1 — Critical</option>
                  <option value="P2">P2 — High</option>
                  <option value="P3">P3 — Medium</option>
                  <option value="P4">P4 — Low</option>
                </Select>
              </div>

              <div>
                <label className="text-xs font-medium text-[#182824]">Assigned Responder *</label>
                <Input {...register('assignedResponder')} className="mt-1" />
                {errors.assignedResponder && (
                  <p className="mt-1 text-xs text-[#B91C1C]">
                    {errors.assignedResponder.message}
                  </p>
                )}
              </div>
            </div>

            <div>
              <label className="text-xs font-medium text-[#182824]">Business Impact *</label>
              <Input
                {...register('businessImpact')}
                placeholder="e.g. ~4% checkout requests returning HTTP 503"
                className="mt-1"
              />
              {errors.businessImpact && (
                <p className="mt-1 text-xs text-[#B91C1C]">{errors.businessImpact.message}</p>
              )}
            </div>

            <div>
              <label className="text-xs font-medium text-[#182824]">Operational Summary *</label>
              <Textarea
                {...register('summary')}
                placeholder="Summarize observed symptoms, onset time, and affected regions..."
                className="mt-1"
              />
              {errors.summary && (
                <p className="mt-1 text-xs text-[#B91C1C]">{errors.summary.message}</p>
              )}
            </div>

            {/* Safe Text-File Log Upload + Manual Log Input */}
            <div className="space-y-2 rounded-[10px] border border-[#DDE5E0] bg-[#F6F8F7] p-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <div>
                  <label className="text-xs font-semibold text-[#182824]">
                    Error Logs (Paste or Upload Text File)
                  </label>
                  <p className="text-[11px] text-[#566760]">
                    Accepts `.log`, `.txt`, or `.json` up to 256 KB. Processed safely inside your
                    browser.
                  </p>
                </div>
                <label className="inline-flex items-center gap-1.5 rounded-[8px] border border-[#DDE5E0] bg-white px-3 py-1.5 text-xs font-medium text-[#182824] hover:border-[#356859] cursor-pointer shrink-0">
                  <Upload className="h-3.5 w-3.5 text-[#356859]" />
                  <span>Upload Log File</span>
                  <input
                    type="file"
                    accept=".log,.txt,.json,text/plain,application/json"
                    onChange={handleLogFileUpload}
                    className="sr-only"
                  />
                </label>
              </div>

              {uploadedFilename && (
                <div className="inline-flex items-center gap-1.5 rounded-[6px] bg-[#E3EFE9] px-2.5 py-1 text-[11px] font-medium text-[#356859]">
                  <FileText className="h-3.5 w-3.5" /> Attached: {uploadedFilename}
                </div>
              )}
              {fileError && <p className="text-xs text-[#B91C1C]">{fileError}</p>}

              <Textarea
                {...register('initialLogMessage')}
                placeholder="e.g. SQLTransientConnectionException: HikariPool-1 - Connection is not available"
                className="font-mono text-xs bg-white"
              />
            </div>

            <div className="flex items-center justify-end gap-2 pt-2">
              <Button type="button" variant="outline" onClick={() => navigate('/app/incidents')}>
                Cancel
              </Button>
              <Button type="submit" disabled={isSubmitting || !canOperate}>
                Create Incident
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>
    </div>
  )
}
