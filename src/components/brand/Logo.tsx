import { cn } from '@/lib/utils'

interface LogoProps {
  className?: string
  showTagline?: boolean
  size?: 'sm' | 'md' | 'lg'
  collapsed?: boolean
}

export function Logo({
  className,
  showTagline = false,
  size = 'md',
  collapsed = false,
}: LogoProps) {
  const iconSize = size === 'sm' ? 'h-7 w-7' : size === 'lg' ? 'h-9 w-9' : 'h-8 w-8'
  const textSize = size === 'sm' ? 'text-sm' : size === 'lg' ? 'text-lg' : 'text-[15px]'

  return (
    <div className={cn('inline-flex items-center gap-2.5 select-none', className)}>
      <svg
        viewBox="0 0 36 36"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className={cn(iconSize, 'shrink-0')}
        aria-hidden="true"
      >
        <rect width="36" height="36" rx="9" fill="#356859" />
        {/* Minimalist IncidentIQ signal & memory anchor mark */}
        <path
          d="M8.5 18.5H13L15.8 11.5L19.6 24.5L22.6 18.5H27.5"
          stroke="#FFFFFF"
          strokeWidth="2.1"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <circle cx="8.5" cy="18.5" r="2" fill="#FFFFFF" />
        <circle cx="27.5" cy="18.5" r="2" fill="#FFFFFF" />
        <circle cx="18" cy="8.5" r="1.75" fill="#E3EFE9" />
      </svg>
      {!collapsed && (
        <div className="flex flex-col leading-none">
          <span className={cn('font-display font-bold tracking-tight text-[#182824]', textSize)}>
            Incident<span className="text-[#356859]">IQ</span>
          </span>
          {showTagline && (
            <span className="mt-1 text-[11px] font-normal text-[#566760]">
              Resolve faster. Remember everything.
            </span>
          )}
        </div>
      )}
    </div>
  )
}
