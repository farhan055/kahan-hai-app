import type { ReactNode } from 'react'
import type { LucideIcon } from 'lucide-react'
import { cn } from '@/lib/utils'

type EmptyStateProps = {
  icon: LucideIcon
  title: string
  description: string
  action?: ReactNode
  className?: string
}

export function EmptyState({ icon: Icon, title, description, action, className }: EmptyStateProps) {
  return (
    <div
      className={cn(
        'flex flex-col items-center rounded-3xl border border-dashed border-border bg-muted/60 px-6 py-10 text-center',
        className,
      )}
    >
      <span className="grid size-14 place-items-center rounded-2xl bg-secondary text-primary">
        <Icon className="size-7" aria-hidden />
      </span>
      <h3 className="mt-4 text-lg font-extrabold tracking-tight text-foreground text-balance">{title}</h3>
      <p className="mt-1 max-w-sm text-sm leading-relaxed text-muted-foreground">{description}</p>
      {action ? <div className="mt-5">{action}</div> : null}
    </div>
  )
}
