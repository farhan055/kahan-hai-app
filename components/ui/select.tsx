import type { ComponentProps } from 'react'
import { ChevronDown } from 'lucide-react'
import { cn } from '@/lib/utils'

export function Select({ className, children, ...props }: ComponentProps<'select'>) {
  return (
    <div className="relative">
      <select
        className={cn(
          'h-12 w-full appearance-none rounded-2xl border border-border bg-card pl-4 pr-10 text-[15px] text-foreground shadow-soft outline-none transition-colors focus:border-primary/50 focus-visible:ring-4 focus-visible:ring-primary/15 aria-invalid:border-destructive/70 aria-invalid:bg-destructive/5 aria-invalid:focus:border-destructive aria-invalid:focus-visible:ring-destructive/15',
          className,
        )}
        {...props}
      >
        {children}
      </select>
      <ChevronDown
        className="pointer-events-none absolute right-3.5 top-1/2 size-4 -translate-y-1/2 text-muted-foreground"
        aria-hidden
      />
    </div>
  )
}
