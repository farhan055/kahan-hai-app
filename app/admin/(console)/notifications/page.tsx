import type { Metadata } from 'next'
import { redirect } from 'next/navigation'
import { AdminNotificationsView } from '@/components/admin/admin-notifications-view'
import { getAdminSession } from '@/lib/admin/auth'
import type { AdminVersionRow } from '@/lib/admin/types'
import { getEmailConfig } from '@/lib/email/config'
import { createAdminClient } from '@/lib/email/send'

export const metadata: Metadata = {
  title: 'Email notifications · Admin',
  description: 'Preview, test and publish Kahan Hai? email notifications.',
  robots: { index: false, follow: false },
}

export const dynamic = 'force-dynamic'

export default async function AdminNotificationsPage() {
  const admin = await getAdminSession()
  if (!admin) redirect('/admin/login')

  const client = createAdminClient()

  const versionsResult = await client
    .from('notification_versions')
    .select('id, document_type, version, title, summary, change_level, effective_date, published_at')
    .order('published_at', { ascending: false })
    .limit(10)

  return (
    <AdminNotificationsView
      adminEmail={admin.email}
      config={getEmailConfig()}
      versions={(versionsResult.data ?? []) as AdminVersionRow[]}
    />
  )
}
