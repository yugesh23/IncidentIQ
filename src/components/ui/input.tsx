import * as React from 'react'
import { cn } from '@/lib/utils'

export const Input = React.forwardRef<HTMLInputElement, React.InputHTMLAttributes<HTMLInputElement>>(
  ({ className, type, ...props }, ref) => {
    return (
      <input
        type={type}
        className={cn(
          'flex h-9 w-full rounded-[8px] border border-[#DDE5E0] bg-white px-3 py-1.5 text-sm text-[#182824] placeholder:text-[#8A9A93] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#356859] focus-visible:border-[#356859] disabled:cursor-not-allowed disabled:bg-[#F6F8F7] disabled:opacity-60 transition-colors duration-150',
          className,
        )}
        ref={ref}
        {...props}
      />
    )
  },
)
Input.displayName = 'Input'

export const Textarea = React.forwardRef<
  HTMLTextAreaElement,
  React.TextareaHTMLAttributes<HTMLTextAreaElement>
>(({ className, ...props }, ref) => {
  return (
    <textarea
      className={cn(
        'flex min-h-[84px] w-full rounded-[8px] border border-[#DDE5E0] bg-white px-3 py-2 text-sm text-[#182824] placeholder:text-[#8A9A93] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#356859] focus-visible:border-[#356859] disabled:cursor-not-allowed disabled:bg-[#F6F8F7] disabled:opacity-60 transition-colors duration-150',
        className,
      )}
      ref={ref}
      {...props}
    />
  )
})
Textarea.displayName = 'Textarea'

export const Select = React.forwardRef<
  HTMLSelectElement,
  React.SelectHTMLAttributes<HTMLSelectElement>
>(({ className, children, ...props }, ref) => {
  return (
    <select
      ref={ref}
      className={cn(
        'flex h-9 w-full rounded-[8px] border border-[#DDE5E0] bg-white px-3 py-1.5 text-sm text-[#182824] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#356859] focus-visible:border-[#356859] disabled:cursor-not-allowed disabled:bg-[#F6F8F7] transition-colors duration-150',
        className,
      )}
      {...props}
    >
      {children}
    </select>
  )
})
Select.displayName = 'Select'
