import type { Metadata } from 'next'
import { redirect } from 'next/navigation'
import { AdminUsersView } from '@/components/admin/admin-users-view'
import { getAdminSession } from '@/lib/admin/auth'

export const metadata: Metadata = {
  title: 'Registered users · Admin',
  description: 'Registered user accounts and saved item details for Kahan Hai?.',
  robots: { index: false, follow: false },
}

export const dynamic = 'force-dynamic'

export default async function AdminUsersPage() {
  const admin = await getAdminSession()
  if (!admin) redirect('/admin/login')
  return <AdminUsersView />
}
