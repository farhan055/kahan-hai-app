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

export type AdminLogDetail = AdminLogRow & {
  reply_to: string | null
  provider_message_id: string | null
  updated_at: string | null
  dedupe_key: string | null
  user_id: string | null
  metadata: Record<string, unknown> | null
  html: string
  text: string
}

export type AdminUserOption = {
  id: string
  email: string
  firstName: string
  lastName: string
  confirmed: boolean
}

export type AdminInsightKind = 'users' | 'items' | 'support' | 'emails'
export type AdminInsightStatus = 'pending' | 'sent' | 'failed'

export type AdminInsightUserRow = {
  id: string
  email: string
  firstName: string
  lastName: string
  joinedAt: string | null
  confirmed: boolean
  lastSignInAt: string | null
  itemsCount: number
}

export type AdminInsightItemRow = {
  id: string
  name: string
  notes: string | null
  exactLocation: string | null
  room: string | null
  location: string | null
  category: string | null
  isFavourite: boolean
  createdAt: string
  ownerEmail: string | null
  ownerName: string | null
}

export type AdminInsightSupportRow = {
  id: string
  referenceId: string | null
  name: string
  email: string
  subject: string
  category: string
  status: string
  message: string
  createdAt: string
  userId: string | null
}

export type AdminInsightSuccess =
  | { ok: true; type: 'users'; rows: AdminInsightUserRow[] }
  | { ok: true; type: 'items'; rows: AdminInsightItemRow[] }
  | { ok: true; type: 'support'; rows: AdminInsightSupportRow[] }
  | { ok: true; type: 'emails'; rows: AdminLogRow[] }

export type AdminInsightResponse = AdminInsightSuccess | { ok: false; error: string }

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
