import type { ReactNode } from 'react'

type AdminPageHeaderProps = {
  eyebrow: string
  title: string
  description: ReactNode
  icon?: ReactNode
  actions?: ReactNode
}

export function AdminPageHeader({ eyebrow, title, description, icon, actions }: AdminPageHeaderProps) {
  return (
    <header className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
      <div className="min-w-0">
        <p className="inline-flex items-center gap-2 rounded-full border border-primary/15 bg-secondary px-3 py-1 text-[11px] font-extrabold uppercase tracking-[0.14em] text-primary">
          {icon}
          {eyebrow}
        </p>
        <h1 className="mt-3 text-2xl font-extrabold tracking-tight text-foreground text-balance sm:text-3xl">{title}</h1>
        <div className="mt-1.5 max-w-2xl text-sm leading-relaxed text-muted-foreground sm:text-[15px]">{description}</div>
      </div>

      {actions ? <div className="flex shrink-0 flex-wrap items-center gap-2">{actions}</div> : null}
    </header>
  )
}
