import { Link } from 'react-router-dom'
import { ArrowLeft, SearchX } from 'lucide-react'
import { Logo } from '@/components/brand/Logo'
import { Button } from '@/components/ui/button'

export function NotFoundPage() {
  return (
    <div className="min-h-screen bg-[#F6F8F7] flex flex-col">
      <header className="border-b border-[#DDE5E0] bg-white px-6 h-14 flex items-center">
        <Link to="/">
          <Logo size="sm" />
        </Link>
      </header>
      <main className="flex-1 flex items-center justify-center p-6">
        <div className="max-w-md w-full rounded-[12px] border border-[#DDE5E0] bg-white p-8 text-center space-y-4">
          <div className="mx-auto flex h-11 w-11 items-center justify-center rounded-[10px] bg-[#E3EFE9] text-[#356859]">
            <SearchX className="h-5 w-5" />
          </div>
          <div className="space-y-1">
            <p className="font-mono text-xs font-semibold text-[#356859]">404 — ROUTE NOT FOUND</p>
            <h1 className="font-display text-xl font-bold text-[#182824]">
              Workspace resource unavailable
            </h1>
            <p className="text-sm text-[#566760]">
              The requested IncidentIQ route or incident record does not exist in this demo
              session.
            </p>
          </div>
          <div className="flex items-center justify-center gap-2 pt-2">
            <Button variant="outline" size="sm" asChild>
              <Link to="/">
                <ArrowLeft className="h-3.5 w-3.5" /> Landing Page
              </Link>
            </Button>
            <Button size="sm" asChild>
              <Link to="/app/dashboard">Go to Overview</Link>
            </Button>
          </div>
        </div>
      </main>
    </div>
  )
}
