import type { Metadata } from 'next'
import { SettingsView } from '@/components/settings/settings-view'

export const metadata: Metadata = {
  title: 'Settings',
  description: 'Manage your profile, backups, sync and preferences.',
}

export default function SettingsPage() {
  return <SettingsView />
}
