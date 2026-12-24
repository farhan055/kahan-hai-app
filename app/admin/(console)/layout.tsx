import type { ReactNode } from 'react'
import { cookies } from 'next/headers'
import { redirect } from 'next/navigation'
import { AdminShell } from '@/components/admin/admin-shell'
import { ADMIN_COOKIE_NAME, getAdminSession } from '@/lib/admin/auth'

export default async function AdminConsoleLayout({ children }: { children: ReactNode }) {
  const admin = await getAdminSession()
  if (!admin) {
    const cookieStore = await cookies()
    redirect(cookieStore.get(ADMIN_COOKIE_NAME)?.value ? '/admin/login?expired=1' : '/admin/login')
  }

  return <AdminShell adminEmail={admin.email}>{children}</AdminShell>
}
