import type { Metadata } from 'next'
import { AppShell } from '@/components/app-shell/app-shell'
import { HomeDashboard } from '@/components/home/home-dashboard'

export const metadata: Metadata = {
  title: 'Home',
  description: 'Your saved belongings at a glance — categories and recently added items.',
}

export default function HomePage() {
  return (
    <AppShell>
      <HomeDashboard />
    </AppShell>
  )
}
