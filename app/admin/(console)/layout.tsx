import type { ReactNode } from 'react'
import { redirect } from 'next/navigation'
import { AdminShell } from '@/components/admin/admin-shell'
import { getAdminSession } from '@/lib/admin/auth'

export default async function AdminConsoleLayout({ children }: { children: ReactNode }) {
  const admin = await getAdminSession()
  if (!admin) redirect('/admin/login')

  return <AdminShell adminEmail={admin.email}>{children}</AdminShell>
}
