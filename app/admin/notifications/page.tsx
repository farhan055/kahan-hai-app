import type { Metadata } from 'next'
import { notFound, redirect } from 'next/navigation'
import {
  AdminNotificationsView,
  type AdminLogRow,
  type AdminVersionRow,
} from '@/components/admin/admin-notifications-view'
import { getCurrentUser, isAdminUser } from '@/lib/admin/auth'
import { getEmailConfig } from '@/lib/email/config'
import { createAdminClient } from '@/lib/email/send'

export const metadata: Metadata = {
  title: 'Email notifications · Admin',
  description: 'Preview, test and publish Kahan Hai? email notifications.',
  robots: { index: false, follow: false },
}

export const dynamic = 'force-dynamic'

export default async function AdminNotificationsPage() {
  const user = await getCurrentUser()
  if (!user) redirect('/auth/login?next=/admin/notifications')
  if (!user.email || !isAdminUser(user)) notFound()

  const admin = createAdminClient()

  const [versionsResult, logsResult, pendingResult, sentResult, failedResult] = await Promise.all([
    admin
      .from('notification_versions')
      .select('id, document_type, version, title, summary, change_level, effective_date, published_at')
      .order('published_at', { ascending: false })
      .limit(10),
    admin
      .from('email_logs')
      .select('id, kind, transport, to_email, subject, status, attempts, last_error, created_at, sent_at')
      .order('created_at', { ascending: false })
      .limit(50),
    admin.from('email_logs').select('id', { count: 'exact', head: true }).eq('status', 'pending'),
    admin.from('email_logs').select('id', { count: 'exact', head: true }).eq('status', 'sent'),
    admin.from('email_logs').select('id', { count: 'exact', head: true }).eq('status', 'failed'),
  ])

  return (
    <AdminNotificationsView
      adminEmail={user.email}
      config={getEmailConfig()}
      versions={(versionsResult.data ?? []) as AdminVersionRow[]}
      logs={(logsResult.data ?? []) as AdminLogRow[]}
      stats={{
        pending: pendingResult.count ?? 0,
        sent: sentResult.count ?? 0,
        failed: failedResult.count ?? 0,
      }}
    />
  )
}
