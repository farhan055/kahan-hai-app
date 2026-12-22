import type { ReactNode } from 'react'
import type { LucideIcon } from 'lucide-react'

type SettingsCardProps = {
  id: string
  icon: LucideIcon
  title: string
  description?: string
  children: ReactNode
}

export function SettingsCard({ id, icon: Icon, title, description, children }: SettingsCardProps) {
  return (
    <section
      aria-labelledby={`${id}-title`}
      className="rounded-3xl border border-border bg-card p-5 shadow-soft sm:p-6"
    >
      <div className="flex items-start gap-3">
        <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-secondary text-primary">
          <Icon className="size-5" aria-hidden />
        </span>
        <div className="min-w-0">
          <h2 id={`${id}-title`} className="text-lg font-extrabold tracking-tight text-foreground">
            {title}
          </h2>
          {description ? <p className="mt-0.5 text-sm leading-relaxed text-muted-foreground">{description}</p> : null}
        </div>
      </div>
      <div className="mt-4">{children}</div>
    </section>
  )
}
