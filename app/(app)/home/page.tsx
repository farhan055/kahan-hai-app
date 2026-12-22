import type { Metadata } from 'next'
import { HomeDashboard } from '@/components/home/home-dashboard'

export const metadata: Metadata = {
  title: 'Home',
  description: 'Your saved belongings at a glance — categories, recently added and favourite items.',
}

export default function HomePage() {
  return <HomeDashboard />
}
