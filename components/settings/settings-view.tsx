'use client'

import { BrandLockup } from '@/components/brand/brand-lockup'
import { ExitSection, GuestMigrationSection, SyncSection } from '@/components/settings/account-section'
import { BackupSection } from '@/components/settings/backup-section'
import { PasswordSection } from '@/components/settings/password-section'
import { PreferencesSection } from '@/components/settings/preferences-section'
import { ProfileSection } from '@/components/settings/profile-section'
import { NativeAdPrivacyControls } from '@/components/native/native-ad-privacy-controls'
import { useAppData } from '@/components/providers/app-data-provider'
import { PageLoading } from '@/components/ui/page-loading'

export function SettingsView() {
  const { status } = useAppData()

  if (status === 'loading') return <PageLoading label="Loading settings…" />

  return (
    <div className="fade-up mx-auto flex w-full max-w-3xl flex-col gap-5">
      <header>
        <h1 className="text-2xl font-extrabold tracking-tight text-foreground sm:text-3xl">Settings</h1>
        <p className="mt-1 text-sm leading-relaxed text-muted-foreground sm:text-[15px]">
          Profile, backups, sync and preferences — sab kuch ek jagah.
        </p>
      </header>

      <ProfileSection />
      <PasswordSection />
      <BackupSection />
      <GuestMigrationSection />
      <SyncSection />
      <PreferencesSection />
      <NativeAdPrivacyControls />
      <ExitSection />

      <footer className="mt-1 flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-border bg-card px-4 py-4">
        <BrandLockup href="/home" size="sm" tagline={false} />
        <p className="text-xs font-semibold leading-relaxed text-muted-foreground">
          Ghar ki har cheez, ek jagah.
        </p>
      </footer>
    </div>
  )
}
