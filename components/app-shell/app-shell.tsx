
'use client'

import type { ReactNode } from 'react'
import { Capacitor } from '@capacitor/core'
import { BottomTabBar } from '@/components/app-shell/bottom-tab-bar'
import { Sidebar } from '@/components/app-shell/sidebar'
import { TopBar } from '@/components/app-shell/top-bar'
import { SiteFooter } from '@/components/brand/site-footer'

export function AppShell({ children }: { children: ReactNode }) {
  const isNativeAndroid =
    Capacitor.isNativePlatform() && Capacitor.getPlatform() === 'android'

  return (
    <div
      className={`flex min-h-dvh bg-background ${
        isNativeAndroid ? 'overflow-x-hidden' : ''
      }`}
    >
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-4 focus:z-50 focus:rounded-xl focus:bg-primary focus:px-4 focus:py-2 focus:text-sm focus:font-bold focus:text-primary-foreground"
      >
        Skip to content
      </a>

      <Sidebar />

      <div className="flex min-w-0 flex-1 flex-col">
        <TopBar />

        <main
          id="main-content"
          className={`mx-auto w-full max-w-6xl flex-1 px-4 pb-[calc(7rem_+_var(--native-banner-height,0px))] pt-5 sm:px-6 sm:pt-6 md:pb-12 lg:px-10 lg:pt-8 ${
            isNativeAndroid
              ? 'max-w-none px-4 pb-[calc(6.5rem_+_var(--native-banner-height,0px))] pt-4 sm:px-5'
              : ''
          }`}
        >
          {children}
        </main>

        <SiteFooter variant="app" />
      </div>

      <BottomTabBar />
    </div>
  )
}
