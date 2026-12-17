import * as React from 'react'
import { cva, type VariantProps } from 'class-variance-authority'
import { cn } from '@/lib/utils'

const badgeVariants = cva(
  'inline-flex items-center gap-1 rounded-[6px] px-2 py-0.5 text-[11px] font-medium border whitespace-nowrap transition-colors duration-150',
  {
    variants: {
      variant: {
        default: 'bg-[#E3EFE9] text-[#356859] border-[#C6DDD1]',
        info: 'bg-[#E0F2FE] text-[#0369A1] border-[#BAE6FD]',
        neutral: 'bg-[#F6F8F7] text-[#566760] border-[#DDE5E0]',
        success: 'bg-[#F0FDF4] text-[#15803D] border-[#BBF7D0]',
        warning: 'bg-[#FFFBEB] text-[#B45309] border-[#FDE68A]',
        critical: 'bg-[#FEF2F2] text-[#B91C1C] border-[#FECACA]',
        simulated: 'bg-[#F2F5F3] text-[#566760] border-[#DDE5E0]',
      },
    },
    defaultVariants: {
      variant: 'neutral',
    },
  },
)

export interface BadgeProps
  extends React.HTMLAttributes<HTMLSpanElement>,
    VariantProps<typeof badgeVariants> {}

export function Badge({ className, variant, ...props }: BadgeProps) {
  return <span className={cn(badgeVariants({ variant }), className)} {...props} />
}
