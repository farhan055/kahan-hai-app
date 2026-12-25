import type { EmailData, EmailKind, NotificationDocumentType, TransportName } from './types'

export type NotificationDraftPreview = {
  documentType: NotificationDocumentType
  sender?: TransportName
  version?: string
  title?: string
  summary?: string
  changes?: string[]
  changeLevel?: 'routine' | 'material'
  effectiveDate?: string
  body?: string
  ctaLabel?: string
  ctaUrl?: string
}

export function emailKindForDocument(documentType: NotificationDocumentType): EmailKind {
  if (documentType === 'privacy_policy') return 'privacy_update'
  if (documentType === 'terms_of_service') return 'terms_update'
  return 'announcement'
}

export function defaultSenderForDocument(documentType: NotificationDocumentType): TransportName {
  return documentType === 'announcement' ? 'noreply' : 'support'
}

function cleanText(value?: string): string {
  return typeof value === 'string' ? value.trim() : ''
}

function cleanChanges(changes?: string[]): string[] {
  return (changes ?? []).map((line) => cleanText(line)).filter(Boolean)
}

/** Full draft → email data mapping used when a draft is actually rendered for sending. */
export function buildNotificationDraftEmailData(draft: NotificationDraftPreview, firstName = ''): EmailData {
  const changes = cleanChanges(draft.changes)
  return {
    documentType: draft.documentType,
    senderTransport: draft.sender ?? defaultSenderForDocument(draft.documentType),
    version: cleanText(draft.version),
    title: cleanText(draft.title),
    summary: cleanText(draft.summary),
    changes,
    changeLevel: draft.changeLevel ?? 'routine',
    effectiveDate: cleanText(draft.effectiveDate),
    ctaLabel: cleanText(draft.ctaLabel),
    ctaUrl: cleanText(draft.ctaUrl),
    ...(draft.documentType === 'announcement' ? { highlights: changes, body: cleanText(draft.body) } : {}),
    firstName,
  }
}

/**
 * Overlays in-progress draft fields on the sample email data. Empty fields keep the
 * sample content so the preview stays complete while the admin is still typing.
 */
export function buildNotificationDraftPreviewData(base: EmailData, draft: NotificationDraftPreview): EmailData {
  const changes = cleanChanges(draft.changes)
  const version = cleanText(draft.version)
  const title = cleanText(draft.title)
  const summary = cleanText(draft.summary)
  const body = cleanText(draft.body)
  const ctaLabel = cleanText(draft.ctaLabel)
  const ctaUrl = cleanText(draft.ctaUrl)
  const effectiveDate = cleanText(draft.effectiveDate)

  const overlay: EmailData = {
    senderTransport: draft.sender ?? defaultSenderForDocument(draft.documentType),
    changeLevel: draft.changeLevel ?? 'routine',
    ...(version ? { version } : {}),
    ...(title ? { title } : {}),
    ...(summary ? { summary } : {}),
    ...(body ? { body } : {}),
    ...(ctaLabel ? { ctaLabel } : {}),
    ...(ctaUrl ? { ctaUrl } : {}),
    ...(/^\d{4}-\d{2}-\d{2}$/.test(effectiveDate) ? { effectiveDate } : {}),
    ...(changes.length > 0 ? { changes, highlights: changes } : {}),
  }

  return { ...base, ...overlay }
}
