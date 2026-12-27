export type EmailKind =
  | 'welcome'
  | 'privacy_update'
  | 'terms_update'
  | 'announcement'
  | 'support_notification'
  | 'support_acknowledgement'
  | 'password_reset'
  | 'email_verification'
  | 'test'

export type TransportName = 'noreply' | 'support' | 'team'

export type EmailConfig = {
  appUrl: string
  noreplyEmail: string
  supportEmail: string
  teamEmail: string
  noreplyConfigured: boolean
  supportConfigured: boolean
  teamConfigured: boolean
}

export type RenderedEmail = {
  subject: string
  html: string
  text: string
}

export type EmailData = Record<string, unknown>

export type EmailLogStatus = 'pending' | 'sent' | 'failed' | 'skipped'

export type EmailLogRow = {
  id: string
  dedupe_key: string
  user_id: string | null
  kind: EmailKind
  transport: TransportName
  to_email: string
  reply_to: string | null
  subject: string
  status: EmailLogStatus
  attempts: number
  last_error: string | null
  provider_message_id: string | null
  metadata: EmailData | null
  created_at: string
  updated_at: string
  sent_at: string | null
}

export type NotificationDocumentType = 'privacy_policy' | 'terms_of_service' | 'announcement'

export type SupportCategory = 'general' | 'bug' | 'feedback' | 'account'

export const SUPPORT_CATEGORY_LABELS: Record<SupportCategory, string> = {
  general: 'General question',
  bug: 'Bug report',
  feedback: 'Feedback',
  account: 'Account & data',
}
