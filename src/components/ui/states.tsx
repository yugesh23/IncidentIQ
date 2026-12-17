import type { ReactNode } from 'react'
import { AlertTriangle, Inbox } from 'lucide-react'
import { Card, CardContent } from '@/components/ui/card'
import { cn } from '@/lib/utils'

export function Skeleton({ className }: { className?: string }) {
  return <div className={cn('animate-pulse rounded-[8px] bg-[#E3EBE6]', className)} />
}

export function PageLoadingSkeleton() {
  return (
    <div className="space-y-5" aria-busy="true" aria-label="Loading workspace content">
      <div className="space-y-2 border-b border-[#DDE5E0] pb-4">
        <Skeleton className="h-7 w-64" />
        <Skeleton className="h-4 w-96 max-w-full" />
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {[1, 2, 3, 4].map((i) => (
          <Skeleton key={i} className="h-24 w-full" />
        ))}
      </div>
      <Skeleton className="h-72 w-full" />
    </div>
  )
}

export function EmptyState({
  title,
  description,
  action,
  icon,
}: {
  title: string
  description: string
  action?: ReactNode
  icon?: ReactNode
}) {
  return (
    <Card>
      <CardContent className="py-10 px-6 text-center flex flex-col items-center gap-3">
        <div className="flex h-10 w-10 items-center justify-center rounded-[10px] bg-[#E3EFE9] text-[#356859]">
          {icon ?? <Inbox className="h-5 w-5" />}
        </div>
        <div className="space-y-1 max-w-md">
          <h3 className="font-display text-sm font-semibold text-[#182824]">{title}</h3>
          <p className="text-xs text-[#566760]">{description}</p>
        </div>
        {action && <div className="pt-1">{action}</div>}
      </CardContent>
    </Card>
  )
}

export function ErrorState({
  title = 'Unable to load workspace data',
  description,
  action,
}: {
  title?: string
  description: string
  action?: ReactNode
}) {
  return (
    <Card className="border-[#FECACA] bg-[#FEF2F2]/50">
      <CardContent className="py-8 px-6 text-center flex flex-col items-center gap-3">
        <div className="flex h-10 w-10 items-center justify-center rounded-[10px] bg-[#FEF2F2] text-[#B91C1C]">
          <AlertTriangle className="h-5 w-5" />
        </div>
        <div className="space-y-1 max-w-md">
          <h3 className="font-display text-sm font-semibold text-[#B91C1C]">{title}</h3>
          <p className="text-xs text-[#991B1B]">{description}</p>
        </div>
        {action}
      </CardContent>
    </Card>
  )
}
