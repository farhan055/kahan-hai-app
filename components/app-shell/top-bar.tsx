
'use client'

import { WifiOff } from 'lucide-react'
import { Capacitor } from '@capacitor/core'
import { ProfileMenu } from '@/components/app-shell/profile-menu'
import { BrandLockup } from '@/components/brand/brand-lockup'
import { LanguageToggle } from '@/components/i18n/language-toggle'
import { useAppData } from '@/components/providers/app-data-provider'

export function TopBar() {
  const { mode, online } = useAppData()
  const showOffline = mode === 'cloud' && !online

  const isNativeAndroid =
    Capacitor.isNativePlatform() && Capacitor.getPlatform() === 'android'

  return (
    <header
      className={`sticky top-0 z-30 border-b border-border/70 bg-background/85 backdrop-blur ${
        isNativeAndroid ? 'z-40 bg-background/95' : ''
      }`}
    >
      <div
        className={`flex h-16 w-full items-center justify-between gap-3 px-4 sm:px-6 lg:px-8 ${
          isNativeAndroid ? 'h-[60px] gap-2 px-4' : ''
        }`}
      >
        <BrandLockup
          href="/home"
          size="sm"
          className="min-w-0 lg:hidden"
          taglineClassName="hidden sm:line-clamp-2 sm:max-w-[17rem]"
        />

        <div
          className={`ml-auto flex shrink-0 items-center gap-2 ${
            isNativeAndroid ? 'gap-2' : ''
          }`}
        >
          {showOffline ? (
            <span
              className={`inline-flex items-center gap-1.5 rounded-full bg-muted px-3 py-1.5 text-xs font-bold text-foreground ${
                isNativeAndroid ? 'px-2.5 py-1.5' : ''
              }`}
            >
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
