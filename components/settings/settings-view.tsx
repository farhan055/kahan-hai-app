'use client'

import { ExitSection, GuestMigrationSection, SyncSection } from '@/components/settings/account-section'
import { BackupSection } from '@/components/settings/backup-section'
import { PreferencesSection } from '@/components/settings/preferences-section'
import { ProfileSection } from '@/components/settings/profile-section'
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
      <BackupSection />
      <GuestMigrationSection />
      <SyncSection />
      <PreferencesSection />
      <ExitSection />
    </div>
  )
}
