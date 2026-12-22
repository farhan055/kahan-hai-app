'use client'

import { Check, Minus } from 'lucide-react'
import { passwordRules, passwordStrength } from '@/lib/auth/messages'
import { cn } from '@/lib/utils'

const LEVELS = [1, 2, 3, 4] as const

export function PasswordRequirements({ password, id }: { password: string; id?: string }) {
  const rules = passwordRules(password)
  const strength = passwordStrength(password)

  return (
    <div id={id} className="rounded-2xl border border-border bg-muted/60 p-3.5">
      <div className="flex items-center justify-between gap-3">
        <p className="text-[11px] font-extrabold uppercase tracking-[0.1em] text-muted-foreground">
          Password strength
        </p>
        <p
          aria-live="polite"
          className={cn(
            'text-xs font-bold',
            strength.score === 1 && 'text-destructive',
            strength.score > 1 && 'text-primary',
            strength.score === 0 && 'text-muted-foreground',
          )}
        >
          {strength.label}
        </p>
      </div>

      <div className="mt-2 grid grid-cols-4 gap-1.5" aria-hidden>
        {LEVELS.map((level) => (
          <span
            key={level}
            className={cn(
              'h-1.5 rounded-full transition-colors',
              level <= strength.score
                ? strength.score === 1
                  ? 'bg-destructive'
                  : 'bg-primary'
                : 'bg-border',
            )}
          />
        ))}
      </div>

      <p className="mt-3 text-[11px] font-extrabold uppercase tracking-[0.1em] text-muted-foreground">
        Your password must have
      </p>
      <ul className="mt-2 grid gap-1.5 sm:grid-cols-2">
        {rules.map((rule) => (
          <li
            key={rule.id}
            className={cn(
              'flex items-center gap-2 text-[13px] leading-snug',
              rule.met ? 'font-semibold text-primary-strong' : 'text-muted-foreground',
            )}
          >
            <span
              className={cn(
                'grid size-4 shrink-0 place-items-center rounded-full',
                rule.met ? 'bg-primary text-primary-foreground' : 'bg-card text-muted-foreground ring-1 ring-border',
              )}
            >
              {rule.met ? (
                <Check className="size-2.5" strokeWidth={3} aria-hidden />
              ) : (
                <Minus className="size-2.5" aria-hidden />
              )}
            </span>
            <span>
              {rule.label}
              <span className="sr-only">{rule.met ? ' — met' : ' — not met yet'}</span>
            </span>
          </li>
        ))}
      </ul>
    </div>
  )
}
