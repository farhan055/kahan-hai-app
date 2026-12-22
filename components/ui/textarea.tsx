import type { ComponentProps } from 'react'
import { cn } from '@/lib/utils'

export function Textarea({ className, ...props }: ComponentProps<'textarea'>) {
  return (
    <textarea
      className={cn(
        'min-h-28 w-full resize-y rounded-2xl border border-border bg-card px-4 py-3 text-[15px] leading-relaxed text-foreground shadow-soft outline-none transition-colors placeholder:text-muted-foreground/80 focus:border-primary/50 focus-visible:ring-4 focus-visible:ring-primary/15 aria-invalid:border-destructive/70 aria-invalid:bg-destructive/5 aria-invalid:focus:border-destructive aria-invalid:focus-visible:ring-destructive/15',
        className,
      )}
      {...props}
    />
  )
}
