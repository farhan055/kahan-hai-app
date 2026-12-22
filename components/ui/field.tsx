import type { ReactNode } from 'react'
import { AlertCircle, CircleCheck } from 'lucide-react'
import { cn } from '@/lib/utils'

type FieldProps = {
  id: string
  label: string
  error?: string | null
  hint?: string
  required?: boolean
  children: ReactNode
  className?: string
}

export function Field({ id, label, error, hint, required = false, children, className }: FieldProps) {
  return (
    <div className={cn('flex flex-col gap-1.5', className)}>
      <label htmlFor={id} className="text-sm font-bold text-foreground">
        {label}
        {required ? (
          <>
            <span aria-hidden className="ml-0.5 text-destructive">
              *
            </span>
            <span className="sr-only"> (required)</span>
          </>
        ) : null}
      </label>
      {children}
      {error ? (
        <p id={`${id}-error`} className="flex items-start gap-1.5 text-[13px] leading-snug text-destructive">
          <AlertCircle className="mt-0.5 size-3.5 shrink-0" aria-hidden />
          {error}
        </p>
      ) : hint ? (
        <p id={`${id}-hint`} className="text-[13px] leading-snug text-muted-foreground">
          {hint}
        </p>
      ) : null}
    </div>
  )
}

type FormMessageProps = {
  tone: 'error' | 'success' | 'info'
  children: ReactNode
  className?: string
}

export function FormMessage({ tone, children, className }: FormMessageProps) {
  return (
    <div
      role={tone === 'error' ? 'alert' : 'status'}
      className={cn(
        'flex items-start gap-2 rounded-2xl px-4 py-3 text-sm leading-relaxed',
        tone === 'error' && 'bg-destructive/10 text-destructive',
        tone === 'success' && 'bg-secondary text-primary-deep',
        tone === 'info' && 'bg-muted text-foreground/80',
        className,
      )}
    >
      {tone === 'success' ? (
        <CircleCheck className="mt-0.5 size-4 shrink-0" aria-hidden />
      ) : tone === 'error' ? (
        <AlertCircle className="mt-0.5 size-4 shrink-0" aria-hidden />
      ) : null}
      <span>{children}</span>
    </div>
  )
}
