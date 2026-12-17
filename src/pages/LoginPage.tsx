import { useState } from 'react'
import { zodResolver } from '@hookform/resolvers/zod'
import { AlertTriangle, ArrowLeft, Loader2, Lock, Mail } from 'lucide-react'
import { useForm } from 'react-hook-form'
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom'
import { toast } from 'sonner'
import { z } from 'zod'
import { Logo } from '@/components/brand/Logo'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { API_CONFIG } from '@/config/env'
import { useAuth } from '@/contexts/useAuth'

const loginSchema = z.object({
  email: z.string().trim().email('Enter a valid email address.'),
  password: z.string().min(1, 'Password is required.'),
})

type LoginFormValues = z.infer<typeof loginSchema>

export function LoginPage() {
  const { isAuthenticated, isLoading, login, sessionNotice, clearSessionNotice } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()
  const [submitError, setSubmitError] = useState<string | null>(null)

  const redirectTo =
    (location.state as { from?: { pathname?: string; search?: string } } | null)?.from
      ?.pathname || '/app/dashboard'

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<LoginFormValues>({
    resolver: zodResolver(loginSchema),
    defaultValues: { email: '', password: '' },
  })

  if (!isLoading && isAuthenticated) {
    return <Navigate to={redirectTo} replace />
  }

  async function onSubmit(values: LoginFormValues) {
    setSubmitError(null)
    clearSessionNotice()
    try {
      const signedIn = await login(values)
      toast.success(`Signed in as ${signedIn.fullName} (${signedIn.role})`)
      navigate(redirectTo, { replace: true })
    } catch (err) {
      setSubmitError(
        err instanceof Error ? err.message : 'Sign-in failed. Verify your credentials and retry.',
      )
    }
  }

  return (
    <div className="min-h-screen bg-[#F6F8F7] text-[#182824] flex flex-col">
      <header className="border-b border-[#DDE5E0] bg-white">
        <div className="mx-auto flex h-14 max-w-5xl items-center justify-between px-4 sm:px-6">
          <Link to="/">
            <Logo />
          </Link>
          <div className="flex items-center gap-3">
            <Badge variant={API_CONFIG.useLiveBackend ? 'success' : 'neutral'}>
              {API_CONFIG.useLiveBackend ? 'Live FastAPI Auth' : 'Offline Demo Mode'}
            </Badge>
            <Link
              to="/"
              className="inline-flex items-center gap-1 text-xs font-medium text-[#566760] hover:text-[#182824]"
            >
              <ArrowLeft className="h-3.5 w-3.5" /> Back to Home
            </Link>
          </div>
        </div>
      </header>

      <main className="flex-1 flex items-center justify-center p-4">
        <Card className="w-full max-w-md border-[#DDE5E0] shadow-[0_8px_24px_rgba(24,40,36,0.06)]">
          <CardHeader className="space-y-1">
            <CardTitle className="text-xl font-display">Sign in to IncidentIQ</CardTitle>
            <CardDescription>
              Access incident investigations, Hindsight operational memory, and role-protected SRE
              workflows.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            {(sessionNotice || submitError) && (
              <div
                role="alert"
                className="rounded-[8px] border border-[#FECACA] bg-[#FEF2F2] p-3 text-xs text-[#B91C1C] flex items-start gap-2"
              >
                <AlertTriangle className="h-4 w-4 shrink-0 mt-0.5" />
                <span>{submitError ?? sessionNotice}</span>
              </div>
            )}

            <form onSubmit={handleSubmit(onSubmit)} className="space-y-4" noValidate>
              <div>
                <label htmlFor="login-email" className="block text-xs font-medium text-[#182824] mb-1">
                  Work Email
                </label>
                <div className="relative">
                  <Mail className="h-3.5 w-3.5 text-[#566760] absolute left-3 top-1/2 -translate-y-1/2" />
                  <Input
                    id="login-email"
                    type="email"
                    autoComplete="email"
                    placeholder="sre@company.com"
                    className="pl-8"
                    {...register('email')}
                  />
                </div>
                {errors.email && (
                  <p className="mt-1 text-[11px] text-[#B91C1C]">{errors.email.message}</p>
                )}
              </div>

              <div>
                <label
                  htmlFor="login-password"
                  className="block text-xs font-medium text-[#182824] mb-1"
                >
                  Password
                </label>
                <div className="relative">
                  <Lock className="h-3.5 w-3.5 text-[#566760] absolute left-3 top-1/2 -translate-y-1/2" />
                  <Input
                    id="login-password"
                    type="password"
                    autoComplete="current-password"
                    placeholder="Enter your password"
                    className="pl-8"
                    {...register('password')}
                  />
                </div>
                {errors.password && (
                  <p className="mt-1 text-[11px] text-[#B91C1C]">{errors.password.message}</p>
                )}
              </div>

              <Button type="submit" className="w-full" disabled={isSubmitting}>
                {isSubmitting ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" /> Signing in...
                  </>
                ) : (
                  'Sign In'
                )}
              </Button>
            </form>

            <div className="border-t border-[#EEF2EF] pt-3 flex items-center justify-between text-xs text-[#566760]">
              <span>Need an account?</span>
              <Link to="/register" className="font-semibold text-[#356859] hover:underline">
                Register Viewer Account
              </Link>
            </div>
          </CardContent>
        </Card>
      </main>
    </div>
  )
}
