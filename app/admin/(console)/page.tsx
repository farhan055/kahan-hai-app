import type { Metadata } from 'next'
import { redirect } from 'next/navigation'
import { AdminOverview } from '@/components/admin/admin-overview'
import { getAdminSession } from '@/lib/admin/auth'
import type { AdminLogRow, AdminSupportRow, AdminVersionRow } from '@/lib/admin/types'
import { createAdminClient } from '@/lib/email/send'

export const metadata: Metadata = {
  title: 'Overview · Admin',
  description: 'Snapshot of Kahan Hai? accounts, saved items, email delivery and support.',
  robots: { index: false, follow: false },
}

export const dynamic = 'force-dynamic'

export default async function AdminOverviewPage() {
  const admin = await getAdminSession()
  if (!admin) redirect('/admin/login')

  const client = createAdminClient()

  const [
    usersResult,
    itemsResult,
    pendingResult,
    sentResult,
    failedResult,
    supportCountResult,
    versionsResult,
    logsResult,
    supportResult,
  ] = await Promise.all([
    client.from('profiles').select('id', { count: 'exact', head: true }),
    client.from('items').select('id', { count: 'exact', head: true }),
    client.from('email_logs').select('id', { count: 'exact', head: true }).eq('status', 'pending'),
    client.from('email_logs').select('id', { count: 'exact', head: true }).eq('status', 'sent'),
    client.from('email_logs').select('id', { count: 'exact', head: true }).eq('status', 'failed'),
    client.from('support_messages').select('id', { count: 'exact', head: true }),
    client
      .from('notification_versions')
      .select('id, document_type, version, title, summary, change_level, effective_date, published_at')
      .order('published_at', { ascending: false })
      .limit(5),
    client
      .from('email_logs')
      .select('id, kind, transport, to_email, subject, status, attempts, last_error, created_at, sent_at')
      .order('created_at', { ascending: false })
      .limit(7),
    client
      .from('support_messages')
      .select('id, name, email, subject, category, status, created_at')
      .order('created_at', { ascending: false })
      .limit(5),
  ])

  return (
    <AdminOverview
      adminEmail={admin.email}
      stats={{
        users: usersResult.count ?? 0,
        items: itemsResult.count ?? 0,
        pending: pendingResult.count ?? 0,
        sent: sentResult.count ?? 0,
        failed: failedResult.count ?? 0,
        support: supportCountResult.count ?? 0,
      }}
      versions={(versionsResult.data ?? []) as AdminVersionRow[]}
      logs={(logsResult.data ?? []) as AdminLogRow[]}
      supportMessages={(supportResult.data ?? []) as AdminSupportRow[]}
    />
  )
}
