import { useState } from 'react'
import { zodResolver } from '@hookform/resolvers/zod'
import { AlertTriangle, ArrowLeft, Loader2, Lock, Mail, ShieldCheck, User } from 'lucide-react'
import { useForm } from 'react-hook-form'
import { Link, Navigate, useNavigate } from 'react-router-dom'
import { toast } from 'sonner'
import { z } from 'zod'
import { Logo } from '@/components/brand/Logo'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { API_CONFIG } from '@/config/env'
import { useAuth } from '@/contexts/useAuth'

const registerSchema = z
  .object({
    fullName: z.string().trim().min(2, 'Full name must be at least 2 characters.'),
    email: z.string().trim().email('Enter a valid email address.'),
    password: z.string().min(8, 'Password must be at least 8 characters.'),
    confirmPassword: z.string().min(1, 'Please confirm your password.'),
  })
  .refine((data) => data.password === data.confirmPassword, {
    path: ['confirmPassword'],
    message: 'Passwords do not match.',
  })

type RegisterFormValues = z.infer<typeof registerSchema>

export function RegisterPage() {
  const { isAuthenticated, isLoading, register: registerUser } = useAuth()
  const navigate = useNavigate()
  const [submitError, setSubmitError] = useState<string | null>(null)

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<RegisterFormValues>({
    resolver: zodResolver(registerSchema),
    defaultValues: { fullName: '', email: '', password: '', confirmPassword: '' },
  })

  if (!isLoading && isAuthenticated) {
    return <Navigate to="/app/dashboard" replace />
  }

  async function onSubmit(values: RegisterFormValues) {
    setSubmitError(null)
    try {
      const created = await registerUser({
        fullName: values.fullName,
        email: values.email,
        password: values.password,
      })
      toast.success(`Registered ${created.fullName} with ${created.role} access`)
      navigate('/app/dashboard', { replace: true })
    } catch (err) {
      setSubmitError(
        err instanceof Error ? err.message : 'Registration failed. Please try again.',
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
            <CardTitle className="text-xl font-display">Create IncidentIQ Account</CardTitle>
            <CardDescription>
              Register to inspect live incidents, telemetry, analytics, and operational memory.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="rounded-[8px] border border-[#C6DDD1] bg-[#E3EFE9]/55 p-3 text-xs text-[#182824] flex items-start gap-2">
              <ShieldCheck className="h-4 w-4 text-[#356859] shrink-0 mt-0.5" />
              <span>
                Public registration assigns read-only <strong>Viewer</strong> permissions. An
                Administrator can promote accounts to Responder or Admin when needed.
              </span>
            </div>

            {submitError && (
              <div
                role="alert"
                className="rounded-[8px] border border-[#FECACA] bg-[#FEF2F2] p-3 text-xs text-[#B91C1C] flex items-start gap-2"
              >
                <AlertTriangle className="h-4 w-4 shrink-0 mt-0.5" />
                <span>{submitError}</span>
              </div>
            )}

            <form onSubmit={handleSubmit(onSubmit)} className="space-y-3.5" noValidate>
              <div>
                <label htmlFor="reg-name" className="block text-xs font-medium text-[#182824] mb-1">
                  Full Name
                </label>
                <div className="relative">
                  <User className="h-3.5 w-3.5 text-[#566760] absolute left-3 top-1/2 -translate-y-1/2" />
                  <Input
                    id="reg-name"
                    type="text"
                    autoComplete="name"
                    placeholder="Priya Nair"
                    className="pl-8"
                    {...register('fullName')}
                  />
                </div>
                {errors.fullName && (
                  <p className="mt-1 text-[11px] text-[#B91C1C]">{errors.fullName.message}</p>
                )}
              </div>

              <div>
                <label htmlFor="reg-email" className="block text-xs font-medium text-[#182824] mb-1">
                  Work Email
                </label>
                <div className="relative">
                  <Mail className="h-3.5 w-3.5 text-[#566760] absolute left-3 top-1/2 -translate-y-1/2" />
                  <Input
                    id="reg-email"
                    type="email"
                    autoComplete="email"
                    placeholder="priya@company.com"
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
                  htmlFor="reg-password"
                  className="block text-xs font-medium text-[#182824] mb-1"
                >
                  Password (minimum 8 characters)
                </label>
                <div className="relative">
                  <Lock className="h-3.5 w-3.5 text-[#566760] absolute left-3 top-1/2 -translate-y-1/2" />
                  <Input
                    id="reg-password"
                    type="password"
                    autoComplete="new-password"
                    placeholder="Create a strong password"
                    className="pl-8"
                    {...register('password')}
                  />
                </div>
                {errors.password && (
                  <p className="mt-1 text-[11px] text-[#B91C1C]">{errors.password.message}</p>
                )}
              </div>

              <div>
                <label
                  htmlFor="reg-confirm"
                  className="block text-xs font-medium text-[#182824] mb-1"
                >
                  Confirm Password
                </label>
                <div className="relative">
                  <Lock className="h-3.5 w-3.5 text-[#566760] absolute left-3 top-1/2 -translate-y-1/2" />
                  <Input
                    id="reg-confirm"
                    type="password"
                    autoComplete="new-password"
                    placeholder="Repeat password"
                    className="pl-8"
                    {...register('confirmPassword')}
                  />
                </div>
                {errors.confirmPassword && (
                  <p className="mt-1 text-[11px] text-[#B91C1C]">
                    {errors.confirmPassword.message}
                  </p>
                )}
              </div>

              <Button type="submit" className="w-full" disabled={isSubmitting}>
                {isSubmitting ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" /> Creating Account...
                  </>
                ) : (
                  'Create Viewer Account'
                )}
              </Button>
            </form>

            <div className="border-t border-[#EEF2EF] pt-3 flex items-center justify-between text-xs text-[#566760]">
              <span>Already have an account?</span>
              <Link to="/login" className="font-semibold text-[#356859] hover:underline">
                Sign In
              </Link>
            </div>
          </CardContent>
        </Card>
      </main>
    </div>
  )
}
