export const DOC_TYPE_LABELS: Record<string, string> = {
  privacy_policy: 'Privacy Policy',
  terms_of_service: 'Terms of Service',
  announcement: 'Announcement',
}

export const KIND_LABELS: Record<string, string> = {
  welcome: 'Welcome',
  privacy_update: 'Privacy update',
  terms_update: 'Terms update',
  announcement: 'Announcement',
  support_notification: 'Support alert',
  support_acknowledgement: 'Support auto-ack',
  email_verification: 'Email confirmation',
  password_reset: 'Password reset',
  test: 'Test email',
}

export function formatDateTime(value: string | null | undefined): string {
  if (!value) return '—'
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return '—'
  return (
    new Intl.DateTimeFormat('en-GB', {
      day: 'numeric',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
      hour12: false,
      timeZone: 'UTC',
    }).format(date) + ' UTC'
  )
}

export function formatDate(value: string | null | undefined): string {
  if (!value) return '—'
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return '—'
  return new Intl.DateTimeFormat('en-GB', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    timeZone: 'UTC',
  }).format(date)
}

export function statusPillClasses(status: string): string {
  if (status === 'sent') return 'bg-secondary text-primary-deep'
  if (status === 'failed') return 'bg-destructive/10 text-destructive'
  if (status === 'pending') return 'bg-muted text-foreground/80'
  return 'bg-muted text-muted-foreground'
}
