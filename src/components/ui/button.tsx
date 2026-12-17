import * as React from 'react'
import { Slot } from '@radix-ui/react-slot'
import { cva, type VariantProps } from 'class-variance-authority'
import { cn } from '@/lib/utils'

const buttonVariants = cva(
  'inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-[8px] text-sm font-medium transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#356859] focus-visible:ring-offset-1 disabled:pointer-events-none disabled:opacity-50 cursor-pointer',
  {
    variants: {
      variant: {
        default: 'bg-[#356859] text-white hover:bg-[#285346] shadow-[0_1px_2px_rgba(24,40,36,0.12)]',
        secondary:
          'bg-[#E3EFE9] text-[#356859] hover:bg-[#D4E6DD] border border-[#C6DDD1]',
        destructive: 'bg-[#B91C1C] text-white hover:bg-[#991B1B] shadow-xs',
        outline:
          'border border-[#DDE5E0] bg-white text-[#182824] hover:bg-[#F6F8F7] hover:border-[#C2D0C8]',
        ghost: 'text-[#566760] hover:bg-[#E3EFE9]/60 hover:text-[#182824]',
        link: 'text-[#356859] underline-offset-4 hover:underline',
      },
      size: {
        default: 'h-9 px-3.5 py-2',
        sm: 'h-8 rounded-[8px] px-3 text-xs',
        lg: 'h-10 rounded-[10px] px-5 text-sm',
        icon: 'h-9 w-9',
      },
    },
    defaultVariants: {
      variant: 'default',
      size: 'default',
    },
  },
)

export interface ButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement>,
    VariantProps<typeof buttonVariants> {
  asChild?: boolean
}

export const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant, size, asChild = false, ...props }, ref) => {
    const Comp = asChild ? Slot : 'button'
    return (
      <Comp
        className={cn(buttonVariants({ variant, size, className }))}
        ref={ref}
        {...props}
      />
    )
  },
)
Button.displayName = 'Button'
