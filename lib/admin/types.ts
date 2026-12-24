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
  noreplyConfigured: boolean
  supportConfigured: boolean
}

export type AdminStats = {
  pending: number
  sent: number
  failed: number
}
