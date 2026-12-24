import type { Metadata } from 'next'
import { redirect } from 'next/navigation'
import { AdminDeliveryLog } from '@/components/admin/admin-delivery-log'
import { getAdminSession } from '@/lib/admin/auth'
import { listDeliveryLogs } from '@/lib/admin/delivery-log'
import { DEFAULT_DELIVERY_FILTERS, DEFAULT_DELIVERY_PAGE_SIZE } from '@/lib/admin/types'

export const metadata: Metadata = {
  title: 'Delivery log · Admin',
  description: 'Search, filter and manage the Kahan Hai? email delivery log, retry failed emails and review every send.',
  robots: { index: false, follow: false },
}

export const dynamic = 'force-dynamic'

export default async function AdminDeliveryLogPage() {
  const admin = await getAdminSession()
  if (!admin) redirect('/admin/login')

  const initialData = await listDeliveryLogs({
    filters: DEFAULT_DELIVERY_FILTERS,
    page: 1,
    pageSize: DEFAULT_DELIVERY_PAGE_SIZE,
  })

  return <AdminDeliveryLog initialData={initialData} />
}
