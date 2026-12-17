import { Loader2, ShieldAlert } from 'lucide-react'
import { Link, Navigate, Outlet, useLocation } from 'react-router-dom'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { useAuth } from '@/contexts/useAuth'
import type { UserRole } from '@/types/incident'

interface ProtectedRouteProps {
  allowedRoles?: UserRole[]
}

export function ProtectedRoute({ allowedRoles }: ProtectedRouteProps) {
  const { user, isAuthenticated, isLoading } = useAuth()
  const location = useLocation()

  if (isLoading) {
    return (
      <div className="min-h-screen bg-[#F6F8F7] flex items-center justify-center p-4">
        <div className="flex items-center gap-2.5 rounded-[10px] border border-[#DDE5E0] bg-white px-5 py-3.5 text-sm text-[#182824] shadow-xs">
          <Loader2 className="h-4 w-4 animate-spin text-[#356859]" />
          <span>Verifying IncidentIQ session...</span>
        </div>
      </div>
    )
  }

  if (!isAuthenticated || !user) {
    return <Navigate to="/login" state={{ from: location }} replace />
  }

  if (allowedRoles && !allowedRoles.includes(user.role)) {
    return (
      <div className="min-h-screen bg-[#F6F8F7] flex items-center justify-center p-4">
        <Card className="max-w-md w-full border-[#FECACA]">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-[#B91C1C]">
              <ShieldAlert className="h-5 w-5" /> 403 — Access Restricted
            </CardTitle>
            <CardDescription>
              Your current role (<span className="font-semibold text-[#182824]">{user.role}</span>)
              does not have permission to access this route.
            </CardDescription>
          </CardHeader>
          <CardContent className="flex items-center gap-3">
            <Button asChild size="sm">
              <Link to="/app/dashboard">Return to Overview</Link>
            </Button>
          </CardContent>
        </Card>
      </div>
    )
  }

  return <Outlet />
}
