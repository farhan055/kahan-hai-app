export type AdminVersionRow = {
  id: string
  document_type: string
  version: string
  title: string
  summary: string
  change_level: string
  effective_date: string
  published_at: string | null
}

export type AdminLogRow = {
  id: string
  kind: string
  transport: string
  to_email: string
  subject: string
  status: string
  attempts: number
  last_error: string | null
  created_at: string
  sent_at: string | null
}

export type AdminSupportRow = {
  id: string
  name: string
  email: string
  subject: string
  category: string
  status: string
  created_at: string
}

export type AdminEmailConfig = {
  appUrl: string
  noreplyEmail: string
  supportEmail: string
  teamEmail: string
  noreplyConfigured: boolean
  supportConfigured: boolean
  teamConfigured: boolean
}

export type AdminStats = {
  pending: number
  sent: number
  failed: number
}

export const DELIVERY_PAGE_SIZES = [20, 50, 100] as const

export type DeliveryPageSize = (typeof DELIVERY_PAGE_SIZES)[number]

export const DEFAULT_DELIVERY_PAGE_SIZE: DeliveryPageSize = 20

export type DeliveryStatusFilter = 'all' | 'pending' | 'sent' | 'failed'

export type DeliveryLogFilters = {
  search: string
  status: DeliveryStatusFilter
  kind: string
  from: string
  to: string
}

export const DEFAULT_DELIVERY_FILTERS: DeliveryLogFilters = {
  search: '',
  status: 'all',
  kind: 'all',
  from: '',
  to: '',
}

export type DeliveryLogCounts = {
  all: number
  pending: number
  sent: number
  failed: number
}

export type DeliveryLogDateRange = {
  oldest: string | null
  newest: string | null
}

export type DeliveryLogListResponse = {
  rows: AdminLogRow[]
  total: number
  page: number
  pageSize: number
  totalPages: number
  counts: DeliveryLogCounts
  stats: AdminStats
  kinds: string[]
  range: DeliveryLogDateRange
}
