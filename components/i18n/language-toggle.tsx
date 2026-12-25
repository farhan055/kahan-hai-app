'use client'

import { useLanguage } from '@/components/i18n/language-provider'
import { cn } from '@/lib/utils'

const OPTIONS = [
  { value: 'en', label: 'EN', ariaLabel: 'Switch to English', lang: 'en' },
  { value: 'ur', label: 'اردو', ariaLabel: 'Switch to Urdu', lang: 'ur' },
] as const

export function LanguageToggle({ className }: { className?: string }) {
  const { locale, setLocale } = useLanguage()

  return (
    <div
      role="group"
      aria-label="Language"
      className={cn(
        'inline-flex shrink-0 items-center gap-0.5 rounded-full border border-border bg-card p-0.5 shadow-soft',
        className,
      )}
    >
      {OPTIONS.map((option) => {
        const active = locale === option.value
        return (
          <button
            key={option.value}
            type="button"
            lang={option.lang}
            onClick={() => setLocale(option.value)}
            aria-pressed={active}
            aria-label={option.ariaLabel}
            className={cn(
              'rounded-full px-2.5 py-1 text-xs font-bold leading-none transition-colors focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-primary/20',
              option.value === 'ur' ? 'font-urdu' : 'font-english',
              active ? 'bg-primary text-primary-foreground' : 'text-muted-foreground hover:bg-muted hover:text-foreground',
            )}
          >
            {option.label}
          </button>
        )
      })}
    </div>
  )
}
