'use client'

import { WifiOff } from 'lucide-react'
import { ProfileMenu } from '@/components/app-shell/profile-menu'
import { BrandLockup } from '@/components/brand/brand-lockup'
import { LanguageToggle } from '@/components/i18n/language-toggle'
import { useAppData } from '@/components/providers/app-data-provider'

export function TopBar() {
  const { mode, online } = useAppData()
  const showOffline = mode === 'cloud' && !online

  return (
    <header className="sticky top-0 z-30 border-b border-border/70 bg-background/85 backdrop-blur">
      <div className="flex h-16 w-full items-center justify-between gap-3 px-4 sm:px-6 lg:px-8">
        <BrandLockup
          href="/home"
          size="sm"
          className="min-w-0 lg:hidden"
          taglineClassName="hidden sm:line-clamp-2 sm:max-w-[17rem]"
        />

        <div className="ml-auto flex shrink-0 items-center gap-2">
          {showOffline ? (
            <span className="inline-flex items-center gap-1.5 rounded-full bg-muted px-3 py-1.5 text-xs font-bold text-foreground">
              <WifiOff className="size-3.5 text-primary" aria-hidden />
              Offline
            </span>
          ) : null}
          <LanguageToggle />
          <ProfileMenu />
        </div>
      </div>
    </header>
  )
}
