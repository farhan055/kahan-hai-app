'use client'

import { WifiOff } from 'lucide-react'
import { ProfileMenu } from '@/components/app-shell/profile-menu'
import { BrandLockup } from '@/components/brand/brand-lockup'
import { useAppData } from '@/components/providers/app-data-provider'

export function TopBar() {
  const { mode, online } = useAppData()
  const showOffline = mode === 'cloud' && !online

  return (
    <header className="sticky top-0 z-30 border-b border-border/70 bg-background/85 backdrop-blur">
      <div className="mx-auto flex h-16 w-full max-w-6xl items-center justify-between gap-3 px-4 sm:px-6 lg:px-10">
        <BrandLockup
          href="/home"
          size="sm"
          className="min-w-0 lg:hidden"
          taglineClassName="hidden sm:line-clamp-2 sm:max-w-[17rem]"
        />

        <div className="flex shrink-0 items-center gap-2">
          {showOffline ? (
            <span className="inline-flex items-center gap-1.5 rounded-full bg-muted px-3 py-1.5 text-xs font-bold text-foreground">
              <WifiOff className="size-3.5 text-primary" aria-hidden />
              Offline
            </span>
          ) : null}
          <ProfileMenu />
        </div>
      </div>
    </header>
  )
}
