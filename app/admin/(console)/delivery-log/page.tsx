import type { Metadata } from 'next'
import { redirect } from 'next/navigation'
import { AdminDeliveryLog } from '@/components/admin/admin-delivery-log'
import { getAdminSession } from '@/lib/admin/auth'
import type { AdminLogRow } from '@/lib/admin/types'
import { createAdminClient } from '@/lib/email/send'

export const metadata: Metadata = {
  title: 'Delivery log · Admin',
  description: 'Process the email queue and retry failed Kahan Hai? notifications.',
  robots: { index: false, follow: false },
}

export const dynamic = 'force-dynamic'

export default async function AdminDeliveryLogPage() {
  const admin = await getAdminSession()
  if (!admin) redirect('/admin/login')

  const client = createAdminClient()

  const [logsResult, pendingResult, sentResult, failedResult] = await Promise.all([
    client
      .from('email_logs')
      .select('id, kind, transport, to_email, subject, status, attempts, last_error, created_at, sent_at')
      .order('created_at', { ascending: false })
      .limit(100),
    client.from('email_logs').select('id', { count: 'exact', head: true }).eq('status', 'pending'),
    client.from('email_logs').select('id', { count: 'exact', head: true }).eq('status', 'sent'),
    client.from('email_logs').select('id', { count: 'exact', head: true }).eq('status', 'failed'),
  ])

  return (
    <AdminDeliveryLog
      logs={(logsResult.data ?? []) as AdminLogRow[]}
      stats={{
        pending: pendingResult.count ?? 0,
        sent: sentResult.count ?? 0,
        failed: failedResult.count ?? 0,
      }}
    />
  )
}
