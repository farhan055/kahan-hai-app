'use client'

import { useEffect, useMemo, useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import useSWR from 'swr'
import {
  AlertTriangle,
  BellRing,
  CheckCircle2,
  ExternalLink,
  FileText,
  Loader2,
  MailCheck,
  Search,
  ScrollText,
  Send,
  ShieldAlert,
} from 'lucide-react'
import { AdminPageHeader } from '@/components/admin/admin-page-header'
import { Button, buttonVariants } from '@/components/ui/button'
import { FormMessage } from '@/components/ui/field'
import { Input } from '@/components/ui/input'
import { Select } from '@/components/ui/select'
import { Textarea } from '@/components/ui/textarea'
import { DOC_TYPE_LABELS, formatDate, formatDateTime } from '@/lib/admin/present'
import { processQueueBatches } from '@/lib/admin/queue-client'
import type { AdminEmailConfig, AdminUserOption, AdminVersionRow } from '@/lib/admin/types'
import { emailKindForDocument } from '@/lib/email/draft-preview'
import { PRIVACY_POLICY_UPDATE } from '@/lib/email/privacy-update'
import type { TransportName } from '@/lib/email/types'
import { cn } from '@/lib/utils'

type AdminNotificationsViewProps = {
  adminEmail: string
  config: AdminEmailConfig
  versions: AdminVersionRow[]
}

type ToneMessage = { tone: 'success' | 'error' | 'info'; text: string } | null

type DocumentType = 'privacy_policy' | 'terms_of_service' | 'announcement'

const DOC_OPTIONS: Array<{ value: DocumentType; label: string }> = [
  { value: 'privacy_policy', label: 'Privacy Policy update' },
  { value: 'terms_of_service', label: 'Terms of Service update' },
  { value: 'announcement', label: 'Product announcement' },
]

const PREVIEW_OPTIONS = [
  { value: 'welcome', label: 'Welcome email' },
  { value: 'privacy_update', label: 'Privacy Policy update (prepared 24 Dec 2026)' },
  { value: 'terms_update', label: 'Terms of Service update' },
  { value: 'announcement', label: 'Product announcement' },
  { value: 'support_acknowledgement', label: 'Support auto-acknowledgement' },
  { value: 'support_notification', label: 'Support inbox notification' },
  { value: 'email_verification', label: 'Sign-up confirmation link' },
  { value: 'password_reset', label: 'Password reset verification code' },
  { value: 'test', label: 'SMTP test email' },
]

const MAX_CHANGES = 12

type SenderMeta = {
  value: TransportName
  label: string
  fromName: string
  envVar: string
  note: string
}

const SENDERS: SenderMeta[] = [
  {
    value: 'team',
    label: 'Team Kahan Hai?',
    fromName: 'Team Kahan Hai?',
    envVar: 'TEAM_APP_PASSWORD',
    note: 'Product announcements, product launches, feature announcements and important product updates.',
  },
  {
    value: 'noreply',
    label: 'No-reply',
    fromName: 'Kahan Hai? Team',
    envVar: 'NOREPLY_APP_PASSWORD',
    note: 'Welcome emails, account emails, automated notifications and password reset codes.',
  },
  {
    value: 'support',
    label: 'Support',
    fromName: 'Kahan Hai? Support',
    envVar: 'SUPPORT_APP_PASSWORD',
    note: 'Support replies, contact notifications, security notices and Privacy Policy / Terms updates.',
  },
]

function defaultSenderFor(docType: DocumentType): TransportName {
  return docType === 'announcement' ? 'team' : 'support'
}

function todayIso(): string {
  return new Date().toISOString().slice(0, 10)
}

async function fetchPreviewHtml(payload: string): Promise<string> {
  const response = await fetch('/api/admin/notifications/preview', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: payload,
  })
  if (!response.ok) throw new Error('Preview could not be rendered.')
  return response.text()
}

async function fetchRegisteredUsers(url: string): Promise<AdminUserOption[]> {
  const response = await fetch(url, { headers: { Accept: 'application/json' }, cache: 'no-store' })
  const payload = (await response.json().catch(() => null)) as
    | { ok?: boolean; users?: AdminUserOption[]; error?: string }
    | null
  if (!response.ok || !payload?.ok) throw new Error(payload?.error ?? 'Could not search registered users.')
  return payload.users ?? []
}

function useDebouncedValue<T>(value: T, delayMs: number): T {
  const [debounced, setDebounced] = useState(value)
  useEffect(() => {
    const timer = setTimeout(() => setDebounced(value), delayMs)
    return () => clearTimeout(timer)
  }, [value, delayMs])
  return debounced
}

export function AdminNotificationsView({ adminEmail, config, versions }: AdminNotificationsViewProps) {
  const router = useRouter()

  const [docType, setDocType] = useState<DocumentType>('privacy_policy')
  const [sender, setSender] = useState<TransportName>(() => defaultSenderFor('privacy_policy'))
  const [audience, setAudience] = useState<'all' | 'single'>('all')
  const [userQuery, setUserQuery] = useState('')
  const [selectedUser, setSelectedUser] = useState<AdminUserOption | null>(null)
  const [version, setVersion] = useState('')
  const [title, setTitle] = useState('')
  const [summary, setSummary] = useState('')
  const [changesText, setChangesText] = useState('')
  const [changeLevel, setChangeLevel] = useState<'routine' | 'material'>('routine')
  const [effectiveDate, setEffectiveDate] = useState(() => todayIso())
  const [body, setBody] = useState('')
  const [ctaLabel, setCtaLabel] = useState('')
  const [ctaUrl, setCtaUrl] = useState('')

  const [confirmOpen, setConfirmOpen] = useState(false)
  const [publishing, setPublishing] = useState(false)
  const [sendingTest, setSendingTest] = useState(false)
  const [publishMessage, setPublishMessage] = useState<ToneMessage>(null)

  const [previewKind, setPreviewKind] = useState<string>(() => emailKindForDocument('privacy_policy'))
  const [previewTabBusy, setPreviewTabBusy] = useState(false)
  const [previewTabError, setPreviewTabError] = useState<string | null>(null)

  const [testPending, setTestPending] = useState<TransportName | null>(null)
  const [testMessage, setTestMessage] = useState<ToneMessage>(null)

  const isAnnouncement = docType === 'announcement'
  const draftPreviewKind = emailKindForDocument(docType)
  const showsDraft = previewKind === draftPreviewKind

  const previewDraftPayload = useMemo(
    () => ({
      documentType: docType,
      sender,
      version: version.trim(),
      title: title.trim(),
      summary: summary.trim(),
      changes: changesText
        .split('\n')
        .map((line) => line.trim())
        .filter(Boolean),
      changeLevel: isAnnouncement ? ('routine' as const) : changeLevel,
      effectiveDate: isAnnouncement ? todayIso() : effectiveDate,
      body: isAnnouncement ? body.trim() : '',
      ctaLabel: ctaLabel.trim(),
      ctaUrl: ctaUrl.trim(),
    }),
    [docType, sender, version, title, summary, changesText, isAnnouncement, changeLevel, effectiveDate, body, ctaLabel, ctaUrl],
  )

  const previewPayloadKey = useMemo(
    () =>
      JSON.stringify({
        kind: previewKind,
        ...(showsDraft ? { draft: previewDraftPayload } : {}),
      }),
    [previewKind, showsDraft, previewDraftPayload],
  )
  const debouncedPreviewKey = useDebouncedValue(previewPayloadKey, 350)

  const {
    data: previewHtml,
    error: previewError,
    isLoading: previewLoading,
    isValidating: previewRefreshing,
  } = useSWR(debouncedPreviewKey, fetchPreviewHtml, {
    keepPreviousData: true,
    revalidateOnFocus: false,
    revalidateOnReconnect: false,
    shouldRetryOnError: false,
  })

  const debouncedUserQuery = useDebouncedValue(userQuery.trim(), 300)
  const userSearchKey =
    audience === 'single' && !selectedUser && debouncedUserQuery.length >= 2
      ? `/api/admin/users?search=${encodeURIComponent(debouncedUserQuery)}`
      : null
  const {
    data: userResults,
    error: userSearchError,
    isLoading: usersLoading,
  } = useSWR(userSearchKey, fetchRegisteredUsers, {
    keepPreviousData: false,
    revalidateOnFocus: false,
    revalidateOnReconnect: false,
    shouldRetryOnError: false,
  })

  function senderDetails(value: TransportName) {
    const meta = SENDERS.find((entry) => entry.value === value) ?? SENDERS[0]
    if (value === 'noreply') {
      return { ...meta, email: config.noreplyEmail, configured: config.noreplyConfigured }
    }
    if (value === 'team') {
      return { ...meta, email: config.teamEmail, configured: config.teamConfigured }
    }
    return { ...meta, email: config.supportEmail, configured: config.supportConfigured }
  }

  const selectedSender = senderDetails(sender)

  function closeConfirmOnEdit() {
    if (confirmOpen) setConfirmOpen(false)
  }

  function parsedChanges(): string[] {
    return changesText
      .split('\n')
      .map((line) => line.trim())
      .filter(Boolean)
  }

  function validateForm(): string | null {
    if (!selectedSender.configured) {
      return `${selectedSender.label} (${selectedSender.email}) is not configured yet. Add ${selectedSender.envVar} to the project environment first.`
    }
    if (audience === 'single') {
      if (!selectedUser) return 'Search for and choose the registered user who should receive this email.'
      if (!selectedUser.confirmed) return 'That account has not confirmed its email yet. Choose a confirmed registered user.'
    }
    const cleanVersion = version.trim()
    if (!cleanVersion) return 'Version is required — for example 2.0 or 2026.12.'
    if (!/^[A-Za-z0-9._-]+$/.test(cleanVersion)) return 'Version can use letters, numbers, dots, dashes and underscores.'
    if (title.trim().length < 3) return 'Add a title with at least 3 characters.'
    if (summary.trim().length < 10) return 'Add a summary with at least 10 characters.'
    const changes = parsedChanges()
    if (changes.length > MAX_CHANGES) return `Keep it to ${MAX_CHANGES} lines or fewer.`
    if (changes.some((line) => line.length < 3 || line.length > 300)) {
      return 'Each change line must be between 3 and 300 characters.'
    }
    if (ctaLabel.trim().length > 40) return 'Button label must be 40 characters or fewer.'
    const url = ctaUrl.trim()
    if (url && !url.startsWith('/') && !/^https?:\/\//i.test(url)) {
      return 'Button link must start with / or http(s)://.'
    }
    if (!isAnnouncement) {
      if (changes.length === 0) return 'Add at least one line describing what changed.'
      if (!/^\d{4}-\d{2}-\d{2}$/.test(effectiveDate)) return 'Choose an effective date.'
    } else if (body.trim().length > 4000) {
      return 'Body must be 4000 characters or fewer.'
    }
    return null
  }

  function buildBaseDraftPayload() {
    return {
      documentType: docType,
      sender,
      version: version.trim(),
      title: title.trim(),
      summary: summary.trim(),
      changes: parsedChanges(),
      changeLevel: isAnnouncement ? 'routine' : changeLevel,
      effectiveDate: isAnnouncement ? todayIso() : effectiveDate,
      body: isAnnouncement ? body.trim() : '',
      ctaLabel: ctaLabel.trim(),
      ctaUrl: ctaUrl.trim(),
    }
  }

  function buildDraftPayload() {
    return {
      ...buildBaseDraftPayload(),
      audience,
      recipientUserId: audience === 'single' ? (selectedUser?.id ?? '') : '',
    }
  }

  function loadPreparedPrivacyUpdate() {
    const prepared = PRIVACY_POLICY_UPDATE
    setDocType(prepared.documentType)
    setSender(defaultSenderFor(prepared.documentType))
    setVersion(prepared.version)
    setTitle(prepared.title)
    setSummary(prepared.summary)
    setChangesText(prepared.changes.join('\n'))
    setChangeLevel(prepared.changeLevel)
    setEffectiveDate(prepared.effectiveDate)
    setBody('')
    setCtaLabel(prepared.ctaLabel)
    setCtaUrl(prepared.ctaUrl)
    setPreviewKind('privacy_update')
    setConfirmOpen(false)
    setPublishMessage({
      tone: 'info',
      text: 'Prepared Privacy Policy update loaded for 24 December 2026. Preview it, send yourself a test copy, then review and publish when you are ready.',
    })
  }

  function handleReview(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (publishing || sendingTest) return
    setPublishMessage(null)
    const problem = validateForm()
    if (problem) {
      setConfirmOpen(false)
      setPublishMessage({ tone: 'error', text: problem })
      return
    }
    setConfirmOpen(true)
  }

  async function handleSendTestCopy() {
    if (sendingTest || publishing) return
    setPublishMessage(null)
    const problem = validateForm()
    if (problem) {
      setPublishMessage({ tone: 'error', text: problem })
      return
    }

    setSendingTest(true)
    try {
      const response = await fetch('/api/admin/notifications/test-update', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(buildBaseDraftPayload()),
      })
      const data = (await response.json().catch(() => null)) as
        | { ok?: boolean; error?: string; recipient?: string }
        | null

      if (!response.ok || !data?.ok) {
        setPublishMessage({ tone: 'error', text: data?.error ?? 'The test copy could not be sent.' })
      } else {
        setPublishMessage({
          tone: 'success',
          text: `Test copy sent to ${data.recipient ?? adminEmail}. No users were emailed. Check that inbox (and Spam) before publishing.`,
        })
      }
      router.refresh()
    } catch {
      setPublishMessage({ tone: 'error', text: 'Could not reach the server to send the test copy.' })
    }
    setSendingTest(false)
  }

  async function handleConfirmPublish() {
    if (publishing) return
    setPublishing(true)
    setPublishMessage(null)

    try {
      const response = await fetch('/api/admin/notifications/publish', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(buildDraftPayload()),
      })
      const data = (await response.json().catch(() => null)) as
        | {
            ok?: boolean
            error?: string
            queued?: number
            sent?: number
            failed?: number
            remaining?: number
            skipped?: number
            unconfirmed?: number
            totalUsers?: number
            mode?: 'broadcast' | 'single'
            recipientEmail?: string
          }
        | null

      if (!response.ok || !data?.ok) {
        setPublishMessage({ tone: 'error', text: data?.error ?? 'The update could not be published. Please try again.' })
        setConfirmOpen(false)
        setPublishing(false)
        return
      }

      const skipped = data.skipped ?? 0
      const unconfirmed = data.unconfirmed ?? 0
      let sent = data.sent ?? 0
      let failed = data.failed ?? 0
      let remaining = data.remaining ?? 0

      if (remaining > 0) {
        try {
          const rest = await processQueueBatches(remaining)
          sent += rest.sent
          failed += rest.failed
          remaining = rest.remaining
        } catch {
          // Publishing already succeeded; any unsent rows stay queued for a retry.
        }
      }

      const single = data.mode === 'single'
      const parts = single
        ? [
            `Version ${version.trim()} sent to ${data.recipientEmail ?? selectedUser?.email ?? 'the selected user'} from ${selectedSender.email}.`,
          ]
        : [
            `Version ${version.trim()} published. ${sent} email${sent === 1 ? '' : 's'} sent automatically from ${selectedSender.email}.`,
          ]

      if (single && failed > 0) parts.push('The email could not be delivered — open Delivery log to retry.')
      if (!single) {
        if (failed > 0) parts.push(`${failed} could not be delivered — open Delivery log to retry.`)
        if (remaining > 0) parts.push(`${remaining} still queued — continue from Delivery log.`)
        if (skipped > 0) parts.push(`${skipped} user${skipped === 1 ? '' : 's'} skipped because notifications are off.`)
        if (unconfirmed > 0) parts.push(`${unconfirmed} unconfirmed account${unconfirmed === 1 ? '' : 's'} not emailed.`)
      }
      setPublishMessage({ tone: failed > 0 || remaining > 0 ? 'error' : 'success', text: parts.join(' ') })

      setVersion('')
      setTitle('')
      setSummary('')
      setChangesText('')
      setChangeLevel('routine')
      setBody('')
      setCtaLabel('')
      setCtaUrl('')
      setAudience('all')
      setSelectedUser(null)
      setUserQuery('')
      setConfirmOpen(false)
      router.refresh()
    } catch {
      setPublishMessage({ tone: 'error', text: 'Could not reach the server. Check your connection and try again.' })
      setConfirmOpen(false)
    }

    setPublishing(false)
  }

  async function handleOpenPreview() {
    if (previewTabBusy) return
    setPreviewTabError(null)
    setPreviewTabBusy(true)

    // Opened synchronously on the click so pop-up blockers allow the new tab.
    const tab = window.open('about:blank', '_blank')
    if (tab) {
      tab.document.title = 'Email preview'
      tab.document.body.textContent = 'Rendering preview…'
    }

    try {
      const html = await fetchPreviewHtml(previewPayloadKey)
      if (!tab) {
        setPreviewTabError('Allow pop-ups for this site to open the preview in a new tab.')
        return
      }
      const blobUrl = URL.createObjectURL(new Blob([html], { type: 'text/html;charset=utf-8' }))
      tab.location.replace(blobUrl)
      window.setTimeout(() => URL.revokeObjectURL(blobUrl), 60_000)
    } catch {
      tab?.close()
      setPreviewTabError('The preview could not be opened. Please try again.')
    } finally {
      setPreviewTabBusy(false)
    }
  }

  async function handleTestEmail(transport: TransportName) {
    if (testPending) return
    setTestPending(transport)
    setTestMessage(null)

    try {
      const response = await fetch('/api/admin/notifications/test', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ transport }),
      })
      const data = (await response.json().catch(() => null)) as
        | { ok?: boolean; error?: string; recipient?: string }
        | null

      if (!response.ok || !data?.ok) {
        setTestMessage({ tone: 'error', text: data?.error ?? 'The test email could not be sent.' })
      } else {
        setTestMessage({
          tone: 'success',
          text: `Test email sent to ${data.recipient ?? adminEmail}. Check that inbox (and Spam) to confirm delivery.`,
        })
      }
      router.refresh()
    } catch {
      setTestMessage({ tone: 'error', text: 'Could not reach the server to send the test email.' })
    }

    setTestPending(null)
  }

  return (
    <div className="fade-up flex flex-col gap-6">
      <AdminPageHeader
        eyebrow="Email notifications"
        icon={<BellRing className="size-3.5" aria-hidden />}
        title="Publish an email update"
        description={
          <>
            Write an update, check the real template, send yourself a test copy, then publish to every eligible user.
            Signed in as <span className="font-bold text-foreground">{adminEmail}</span>.
          </>
        }
        actions={
          <Link
            href="/admin/delivery-log"
            className={cn(
              buttonVariants({ variant: 'outline' }),
              'h-11 rounded-xl border-border bg-card px-4 font-bold text-foreground hover:bg-muted',
            )}
          >
            <ScrollText className="size-4" aria-hidden />
            Delivery log
          </Link>
        }
      />

      <div className="grid items-start gap-5 xl:grid-cols-[minmax(0,1fr)_minmax(0,420px)]">
        <section aria-labelledby="publish-heading" className="rounded-3xl border border-border bg-card p-5 shadow-card sm:p-6">
          <h2 id="publish-heading" className="text-lg font-extrabold tracking-tight text-foreground">
            Update details
          </h2>
          <p className="mt-1 text-sm leading-relaxed text-muted-foreground">
            Publishing records a new version and emails eligible users from the sender account you pick below. Users
            with the matching notification type switched off are skipped. You can also send the update to one
            registered user only.
          </p>

          {docType === 'privacy_policy' ? (
            <div className="mt-4 flex flex-col gap-3 rounded-2xl border border-primary/20 bg-secondary/70 p-4 sm:flex-row sm:items-center sm:justify-between">
              <div className="min-w-0">
                <p className="flex items-center gap-2 text-sm font-bold text-foreground">
                  <FileText className="size-4 shrink-0 text-primary" aria-hidden />
                  Prepared update · 24 December 2026
                </p>
                <p className="mt-1 text-[13px] leading-relaxed text-muted-foreground">
                  Loads the Privacy Policy update email with the “View Updated Privacy Policy” button. A test copy goes
                  to you only.
                </p>
              </div>
              <Button
                type="button"
                variant="outline"
                onClick={loadPreparedPrivacyUpdate}
                disabled={publishing || sendingTest}
                className="h-10 shrink-0 rounded-xl border-border bg-card px-4 text-sm font-bold text-foreground hover:bg-muted"
              >
                Load prepared update
              </Button>
            </div>
          ) : null}

          <form onSubmit={handleReview} noValidate className="mt-5 flex flex-col gap-4">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="flex flex-col gap-1.5">
                <label htmlFor="publish-doc" className="text-sm font-bold text-foreground">
                  Document
                </label>
                <Select
                  id="publish-doc"
                  value={docType}
                  onChange={(event) => {
                    const nextDocType = event.target.value as DocumentType
                    setDocType(nextDocType)
                    setSender(defaultSenderFor(nextDocType))
                    setPreviewKind(emailKindForDocument(nextDocType))
                    setConfirmOpen(false)
                    setPublishMessage(null)
                  }}
                >
                  {DOC_OPTIONS.map((option) => (
                    <option key={option.value} value={option.value}>
                      {option.label}
                    </option>
                  ))}
                </Select>
              </div>

              <div className="flex flex-col gap-1.5">
                <label htmlFor="publish-version" className="text-sm font-bold text-foreground">
                  Version <span className="text-destructive">*</span>
                </label>
                <Input
                  id="publish-version"
                  placeholder="2.0"
                  value={version}
                  maxLength={30}
                  onChange={(event) => {
                    setVersion(event.target.value)
                    closeConfirmOnEdit()
                    setPublishMessage(null)
                  }}
                />
              </div>
            </div>

            <div className="flex flex-col gap-1.5">
              <label htmlFor="publish-sender" className="text-sm font-bold text-foreground">
                Send from
              </label>
              <Select
                id="publish-sender"
                value={sender}
                onChange={(event) => {
                  setSender(event.target.value as TransportName)
                  closeConfirmOnEdit()
                  setPublishMessage(null)
                }}
              >
                {SENDERS.map((option) => {
                  const details = senderDetails(option.value)
                  return (
                    <option key={option.value} value={option.value}>
                      {option.label} — {details.email}
                      {details.configured ? '' : ' (not configured)'}
                    </option>
                  )
                })}
              </Select>
              <p className="text-[13px] leading-snug text-muted-foreground">
                {selectedSender.note}{' '}
                {selectedSender.configured ? (
                  <span className="font-semibold text-primary-deep">
                    Sends as &ldquo;{selectedSender.fromName}&rdquo; &lt;{selectedSender.email}&gt;.
                  </span>
                ) : (
                  <span className="font-semibold text-destructive">
                    Add {selectedSender.envVar} to the project environment to enable this sender.
                  </span>
                )}
              </p>
            </div>

            <fieldset className="flex flex-col gap-3 rounded-2xl border border-border bg-background p-4">
              <legend className="px-1 text-sm font-bold text-foreground">Send to</legend>
              <div role="radiogroup" aria-label="Recipients" className="flex flex-col gap-2 sm:flex-row">
                <label
                  className={cn(
                    'flex flex-1 cursor-pointer items-start gap-2.5 rounded-xl border px-3.5 py-3 text-sm transition-colors',
                    audience === 'all'
                      ? 'border-primary/40 bg-secondary/60'
                      : 'border-border bg-card hover:bg-muted',
                  )}
                >
                  <input
                    type="radio"
                    name="publish-audience"
                    value="all"
                    checked={audience === 'all'}
                    onChange={() => {
                      setAudience('all')
                      closeConfirmOnEdit()
                      setPublishMessage(null)
                    }}
                    className="mt-0.5 size-4 shrink-0 accent-primary"
                  />
                  <span className="min-w-0">
                    <span className="block font-bold text-foreground">All eligible users</span>
                    <span className="mt-0.5 block text-[13px] leading-snug text-muted-foreground">
                      Broadcast to every confirmed user with this notification turned on.
                    </span>
                  </span>
                </label>

                <label
                  className={cn(
                    'flex flex-1 cursor-pointer items-start gap-2.5 rounded-xl border px-3.5 py-3 text-sm transition-colors',
                    audience === 'single'
                      ? 'border-primary/40 bg-secondary/60'
                      : 'border-border bg-card hover:bg-muted',
                  )}
                >
                  <input
                    type="radio"
                    name="publish-audience"
                    value="single"
                    checked={audience === 'single'}
                    onChange={() => {
                      setAudience('single')
                      closeConfirmOnEdit()
                      setPublishMessage(null)
                    }}
                    className="mt-0.5 size-4 shrink-0 accent-primary"
                  />
                  <span className="min-w-0">
                    <span className="block font-bold text-foreground">One registered user</span>
                    <span className="mt-0.5 block text-[13px] leading-snug text-muted-foreground">
                      Send this email only to the registered user you pick.
                    </span>
                  </span>
                </label>
              </div>

              {audience === 'single' ? (
                selectedUser ? (
                  <div className="flex flex-col gap-2 rounded-xl border border-primary/25 bg-secondary/60 px-3.5 py-3 sm:flex-row sm:items-center sm:justify-between">
                    <div className="min-w-0">
                      <p className="text-sm font-bold text-foreground">
                        {`${selectedUser.firstName} ${selectedUser.lastName}`.trim() || selectedUser.email}
                      </p>
                      <p className="mt-0.5 break-all text-[13px] text-muted-foreground">
                        {selectedUser.email}
                        {selectedUser.confirmed ? '' : ' · Email not confirmed'}
                      </p>
                    </div>
                    <Button
                      type="button"
                      variant="outline"
                      onClick={() => {
                        setSelectedUser(null)
                        setUserQuery('')
                        closeConfirmOnEdit()
                      }}
                      className="h-9 shrink-0 rounded-xl border-border bg-card px-3 text-xs font-bold text-foreground hover:bg-muted"
                    >
                      Choose someone else
                    </Button>
                  </div>
                ) : (
                  <div className="flex flex-col gap-2">
                    <label htmlFor="publish-user-search" className="text-[13px] font-bold text-foreground">
                      Find a registered user
                    </label>
                    <div className="relative">
                      <Search
                        className="pointer-events-none absolute start-3.5 top-1/2 size-4 -translate-y-1/2 text-muted-foreground"
                        aria-hidden
                      />
                      <Input
                        id="publish-user-search"
                        type="search"
                        value={userQuery}
                        onChange={(event) => {
                          setUserQuery(event.target.value)
                          closeConfirmOnEdit()
                        }}
                        placeholder="Search by name or email…"
                        autoComplete="off"
                        spellCheck={false}
                        className="h-11 rounded-xl ps-10 text-sm [&::-webkit-search-cancel-button]:appearance-none"
                      />
                    </div>

                    {debouncedUserQuery.length >= 2 ? (
                      usersLoading ? (
                        <p className="flex items-center gap-2 text-[13px] text-muted-foreground">
                          <Loader2 className="size-3.5 animate-spin" aria-hidden />
                          Searching registered users…
                        </p>
                      ) : userSearchError ? (
                        <FormMessage tone="error">
                          {userSearchError instanceof Error
                            ? userSearchError.message
                            : 'Could not search registered users. Try again.'}
                        </FormMessage>
                      ) : userResults && userResults.length > 0 ? (
                        <ul className="flex flex-col gap-1.5">
                          {userResults.map((user) => (
                            <li key={user.id}>
                              <button
                                type="button"
                                onClick={() => {
                                  setSelectedUser(user)
                                  closeConfirmOnEdit()
                                  setPublishMessage(null)
                                }}
                                className="flex w-full items-center justify-between gap-3 rounded-xl border border-border bg-card px-3.5 py-2.5 text-left transition-colors hover:border-primary/40 hover:bg-secondary/50 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-primary/20"
                              >
                                <span className="min-w-0">
                                  <span className="block truncate text-sm font-bold text-foreground">
                                    {`${user.firstName} ${user.lastName}`.trim() || user.email}
                                  </span>
                                  <span className="block truncate text-[13px] text-muted-foreground">{user.email}</span>
                                </span>
                                <span
                                  className={cn(
                                    'shrink-0 rounded-full px-2 py-0.5 text-[11px] font-bold',
                                    user.confirmed
                                      ? 'bg-secondary text-primary-deep'
                                      : 'bg-destructive/10 text-destructive',
                                  )}
                                >
                                  {user.confirmed ? 'Confirmed' : 'Unconfirmed'}
                                </span>
                              </button>
                            </li>
                          ))}
                        </ul>
                      ) : (
                        <p className="text-[13px] text-muted-foreground">
                          No registered users match &ldquo;{debouncedUserQuery}&rdquo;.
                        </p>
                      )
                    ) : (
                      <p className="text-[13px] text-muted-foreground">
                        Type at least 2 characters to search by name or email.
                      </p>
                    )}
                  </div>
                )
              ) : null}
            </fieldset>

            {!isAnnouncement ? (
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div className="flex flex-col gap-1.5">
                  <label htmlFor="publish-level" className="text-sm font-bold text-foreground">
                    Change level
                  </label>
                  <Select
                    id="publish-level"
                    value={changeLevel}
                    onChange={(event) => {
                      setChangeLevel(event.target.value as 'routine' | 'material')
                      closeConfirmOnEdit()
                    }}
                  >
                    <option value="routine">Routine update</option>
                    <option value="material">Material change (highlighted)</option>
                  </Select>
                </div>
                <div className="flex flex-col gap-1.5">
                  <label htmlFor="publish-effective" className="text-sm font-bold text-foreground">
                    Effective date <span className="text-destructive">*</span>
                  </label>
                  <Input
                    id="publish-effective"
                    type="date"
                    value={effectiveDate}
                    onChange={(event) => {
                      setEffectiveDate(event.target.value)
                      closeConfirmOnEdit()
                    }}
                  />
                </div>
              </div>
            ) : null}

            <div className="flex flex-col gap-1.5">
              <label htmlFor="publish-email-title" className="text-sm font-bold text-foreground">
                {isAnnouncement ? 'Announcement title' : 'Email subject title'} <span className="text-destructive">*</span>
              </label>
              <Input
                id="publish-email-title"
                placeholder={isAnnouncement ? 'Faster search and smarter room labels' : 'Privacy Policy update — version 2.0'}
                value={title}
                maxLength={140}
                onChange={(event) => {
                  setTitle(event.target.value)
                  closeConfirmOnEdit()
                  setPublishMessage(null)
                }}
              />
            </div>

            <div className="flex flex-col gap-1.5">
              <label htmlFor="publish-summary" className="text-sm font-bold text-foreground">
                Summary <span className="text-destructive">*</span>
              </label>
              <Textarea
                id="publish-summary"
                rows={3}
                placeholder="A short plain-language summary shown near the top of the email."
                value={summary}
                maxLength={1200}
                onChange={(event) => {
                  setSummary(event.target.value)
                  closeConfirmOnEdit()
                  setPublishMessage(null)
                }}
              />
            </div>

            {isAnnouncement ? (
              <div className="flex flex-col gap-1.5">
                <label htmlFor="publish-body" className="text-sm font-bold text-foreground">
                  Body <span className="font-medium text-muted-foreground">(optional)</span>
                </label>
                <Textarea
                  id="publish-body"
                  rows={4}
                  placeholder="Extra paragraphs for the email. Leave a blank line between paragraphs."
                  value={body}
                  maxLength={4000}
                  onChange={(event) => {
                    setBody(event.target.value)
                    closeConfirmOnEdit()
                  }}
                />
              </div>
            ) : null}

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="flex flex-col gap-1.5">
                <label htmlFor="publish-cta-label" className="text-sm font-bold text-foreground">
                  Email button label <span className="font-medium text-muted-foreground">(optional)</span>
                </label>
                <Input
                  id="publish-cta-label"
                  placeholder={isAnnouncement ? 'Open Kahan Hai?' : 'View Updated Privacy Policy'}
                  value={ctaLabel}
                  maxLength={40}
                  onChange={(event) => {
                    setCtaLabel(event.target.value)
                    closeConfirmOnEdit()
                  }}
                />
              </div>
              <div className="flex flex-col gap-1.5">
                <label htmlFor="publish-cta-url" className="text-sm font-bold text-foreground">
                  Email button link <span className="font-medium text-muted-foreground">(optional)</span>
                </label>
                <Input
                  id="publish-cta-url"
                  placeholder={isAnnouncement ? '/home or https://…' : '/privacy-policy or https://…'}
                  value={ctaUrl}
                  maxLength={500}
                  onChange={(event) => {
                    setCtaUrl(event.target.value)
                    closeConfirmOnEdit()
                  }}
                />
              </div>
            </div>
            <p className="-mt-2 text-[13px] leading-snug text-muted-foreground">
              Leave blank to use the default button for this email type. A link starting with / opens on the app&apos;s
              own domain.
            </p>

            <div className="flex flex-col gap-1.5">
              <label htmlFor="publish-changes" className="text-sm font-bold text-foreground">
                {isAnnouncement ? 'Highlights (one per line)' : 'What changed (one per line)'}{' '}
                <span className="text-destructive">*</span>
              </label>
              <Textarea
                id="publish-changes"
                rows={4}
                placeholder={'Added a clear breakdown of guest mode versus cloud sync data.\nDocumented the new email notification types.'}
                value={changesText}
                onChange={(event) => {
                  setChangesText(event.target.value)
                  closeConfirmOnEdit()
                  setPublishMessage(null)
                }}
              />
              <p className="text-[13px] leading-snug text-muted-foreground">
                Up to {MAX_CHANGES} lines, each 3–300 characters.
              </p>
            </div>

            {!isAnnouncement ? (
              <p className="flex items-start gap-2 rounded-2xl bg-muted/70 px-4 py-3 text-[13px] leading-relaxed text-muted-foreground">
                <AlertTriangle className="mt-0.5 size-4 shrink-0 text-primary" aria-hidden />
                <span>
                  Publishing sends the email notification automatically from{' '}
                  <span className="font-bold text-foreground">{selectedSender.email}</span>. Update the public{' '}
                  {docType === 'privacy_policy' ? 'Privacy Policy' : 'Terms of Service'} page content before publishing.
                </span>
              </p>
            ) : null}

            {publishMessage ? <FormMessage tone={publishMessage.tone}>{publishMessage.text}</FormMessage> : null}

            {confirmOpen ? (
              <div className="flex flex-col gap-3 rounded-2xl border border-primary/25 bg-secondary p-4">
                <p className="text-sm font-bold text-foreground">Confirm publish</p>
                <p className="text-sm leading-relaxed text-muted-foreground">
                  {audience === 'single' && selectedUser ? (
                    <>
                      {isAnnouncement ? 'Announcement' : DOC_TYPE_LABELS[docType]} version{' '}
                      <span className="font-bold text-foreground">{version.trim()}</span> will be recorded and emailed
                      automatically from <span className="font-bold text-foreground">{selectedSender.email}</span> to{' '}
                      <span className="break-all font-bold text-foreground">{selectedUser.email}</span> using the &ldquo;
                      {selectedSender.fromName}&rdquo; sender name.
                    </>
                  ) : (
                    <>
                      {isAnnouncement ? 'Announcement' : DOC_TYPE_LABELS[docType]} version{' '}
                      <span className="font-bold text-foreground">{version.trim()}</span> will be recorded and emailed
                      automatically from <span className="font-bold text-foreground">{selectedSender.email}</span> to
                      every eligible registered user using the &ldquo;{selectedSender.fromName}&rdquo; sender name.
                    </>
                  )}
                </p>
                <div className="flex flex-col gap-2 sm:flex-row">
                  <Button
                    type="button"
                    onClick={() => void handleConfirmPublish()}
                    disabled={publishing}
                    className="h-11 rounded-2xl px-5 font-bold"
                  >
                    {publishing ? (
                      <>
                        <Loader2 className="size-4 animate-spin" aria-hidden />
                        {audience === 'single' ? 'Sending…' : 'Publishing & sending…'}
                      </>
                    ) : (
                      <>
                        <Send className="size-4" aria-hidden />
                        {audience === 'single' ? 'Send to this user' : 'Publish & send emails'}
                      </>
                    )}
                  </Button>
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => setConfirmOpen(false)}
                    disabled={publishing}
                    className="h-11 rounded-2xl border-border bg-card px-5 font-bold text-foreground hover:bg-muted"
                  >
                    Cancel
                  </Button>
                </div>
              </div>
            ) : (
              <div className="flex flex-col gap-2 sm:flex-row">
                <Button type="submit" disabled={publishing || sendingTest} className="h-12 flex-1 rounded-2xl text-[15px] font-bold">
                  <Send className="size-4" aria-hidden />
                  {audience === 'single' ? 'Review & send' : 'Review & publish'}
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => void handleSendTestCopy()}
                  disabled={sendingTest || publishing}
                  className="h-12 flex-1 rounded-2xl border-border bg-card px-5 text-[15px] font-bold text-foreground hover:bg-muted"
                >
                  {sendingTest ? (
                    <Loader2 className="size-4 animate-spin" aria-hidden />
                  ) : (
                    <MailCheck className="size-4" aria-hidden />
                  )}
                  {sendingTest ? 'Sending test…' : 'Send test copy to me'}
                </Button>
              </div>
            )}
          </form>
        </section>

        <div className="flex flex-col gap-5 xl:sticky xl:top-6">
          <section aria-labelledby="preview-title" className="rounded-3xl border border-border bg-card p-5 shadow-card sm:p-6">
            <div className="flex items-start justify-between gap-3">
              <div>
                <h2 id="preview-title" className="text-lg font-extrabold tracking-tight text-foreground">
                  Template preview
                </h2>
                <p className="mt-1 text-sm leading-relaxed text-muted-foreground">
                  Updates live as you edit the draft. Other templates show sample data.
                </p>
              </div>
              <Button
                type="button"
                variant="outline"
                onClick={() => void handleOpenPreview()}
                disabled={previewTabBusy}
                className="h-9 shrink-0 rounded-xl border-border bg-card px-3 text-xs font-bold text-foreground hover:bg-muted"
              >
                {previewTabBusy ? (
                  <Loader2 className="size-3.5 animate-spin" aria-hidden />
                ) : (
                  <ExternalLink className="size-3.5" aria-hidden />
                )}
                Open preview
              </Button>
            </div>

            <div className="mt-4 flex flex-col gap-1.5">
              <label htmlFor="preview-kind" className="text-sm font-bold text-foreground">
                Template
              </label>
              <Select
                id="preview-kind"
                value={previewKind}
                onChange={(event) => {
                  setPreviewKind(event.target.value)
                  setPreviewTabError(null)
                }}
              >
                {PREVIEW_OPTIONS.map((option) => (
                  <option key={option.value} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </Select>
              {!showsDraft ? (
                <p className="text-[13px] leading-snug text-muted-foreground">
                  This template uses sample data. Choose{' '}
                  <span className="font-semibold text-foreground">
                    {PREVIEW_OPTIONS.find((option) => option.value === draftPreviewKind)?.label}
                  </span>{' '}
                  to preview your current draft.
                </p>
              ) : null}
            </div>

            <div className="relative mt-4">
              <iframe
                srcDoc={previewHtml ?? ''}
                title={`Email preview: ${PREVIEW_OPTIONS.find((option) => option.value === previewKind)?.label ?? previewKind}`}
                className="h-[420px] w-full rounded-2xl border border-border bg-muted sm:h-[520px]"
              />
              {previewLoading || previewRefreshing ? (
                <span className="pointer-events-none absolute right-3 top-3 inline-flex items-center gap-1.5 rounded-full border border-border bg-card px-2.5 py-1 text-[11px] font-bold text-muted-foreground shadow-sm">
                  <Loader2 className="size-3 animate-spin" aria-hidden />
                  Updating preview
                </span>
              ) : null}
            </div>

            {previewError ? (
              <FormMessage tone="error" className="mt-3">
                The live preview could not be rendered. Try switching the template or refreshing the page.
              </FormMessage>
            ) : null}
            {previewTabError ? (
              <FormMessage tone="error" className="mt-3">
                {previewTabError}
              </FormMessage>
            ) : null}
          </section>

          <section aria-labelledby="accounts-title" className="rounded-3xl border border-border bg-card p-5 shadow-card sm:p-6">
            <h2 id="accounts-title" className="text-lg font-extrabold tracking-tight text-foreground">
              Sender accounts
            </h2>
            <p className="mt-1 text-sm leading-relaxed text-muted-foreground">
              Send a test email to yourself to confirm each inbox works.
            </p>

            <div className="mt-4 flex flex-col gap-3">
              {(
                [
                  {
                    key: 'team' as const,
                    label: 'Team Kahan Hai?',
                    email: config.teamEmail,
                    configured: config.teamConfigured,
                    note: 'Product announcements and launch updates.',
                  },
                  {
                    key: 'noreply' as const,
                    label: 'No-reply',
                    email: config.noreplyEmail,
                    configured: config.noreplyConfigured,
                    note: 'Welcome emails, announcements and tests.',
                  },
                  {
                    key: 'support' as const,
                    label: 'Support',
                    email: config.supportEmail,
                    configured: config.supportConfigured,
                    note: 'Contact alerts, auth emails and policy updates.',
                  },
                ]
              ).map((account) => (
                <div key={account.key} className="rounded-2xl border border-border bg-background p-3.5">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <p className="text-[11px] font-extrabold uppercase tracking-[0.1em] text-muted-foreground">
                        {account.label}
                      </p>
                      <p className="mt-0.5 truncate text-sm font-bold text-foreground">{account.email}</p>
                      <p className="mt-0.5 text-[13px] leading-snug text-muted-foreground">{account.note}</p>
                    </div>
                    <span
                      className={cn(
                        'inline-flex shrink-0 items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-bold',
                        account.configured ? 'bg-secondary text-primary-deep' : 'bg-destructive/10 text-destructive',
                      )}
                    >
                      {account.configured ? (
                        <CheckCircle2 className="size-3.5" aria-hidden />
                      ) : (
                        <ShieldAlert className="size-3.5" aria-hidden />
                      )}
                      {account.configured ? 'Ready' : 'No password'}
                    </span>
                  </div>
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => void handleTestEmail(account.key)}
                    disabled={!account.configured || testPending !== null}
                    className="mt-3 h-10 w-full rounded-xl border-border bg-card px-4 text-sm font-bold text-foreground hover:bg-muted"
                  >
                    {testPending === account.key ? (
                      <Loader2 className="size-4 animate-spin" aria-hidden />
                    ) : (
                      <MailCheck className="size-4" aria-hidden />
                    )}
                    Send test email to me
                  </Button>
                </div>
              ))}
            </div>

            {testMessage ? (
              <FormMessage tone={testMessage.tone} className="mt-3">
                {testMessage.text}
              </FormMessage>
            ) : null}
          </section>
        </div>
      </div>

      <section aria-labelledby="recently-published" className="rounded-3xl border border-border bg-card shadow-card">
        <div className="border-b border-border px-5 py-4 sm:px-6">
          <h2 id="recently-published" className="text-lg font-extrabold tracking-tight text-foreground">
            Recently published
          </h2>
          <p className="mt-0.5 text-sm text-muted-foreground">The last versions recorded for policies and announcements.</p>
        </div>

        {versions.length === 0 ? (
          <p className="m-5 rounded-2xl border border-dashed border-border bg-muted/50 px-4 py-8 text-center text-sm text-muted-foreground sm:m-6">
            Nothing published yet.
          </p>
        ) : (
          <ul className="divide-y divide-border/70">
            {versions.map((item) => (
              <li key={item.id} className="flex flex-col gap-1 px-5 py-3.5 sm:flex-row sm:items-center sm:justify-between sm:gap-4 sm:px-6">
                <div className="min-w-0">
                  <p className="text-sm font-bold text-foreground">
                    {DOC_TYPE_LABELS[item.document_type] ?? item.document_type}{' '}
                    <span className="font-semibold text-muted-foreground">v{item.version}</span>
                    {item.change_level === 'material' ? (
                      <span className="ml-2 rounded-full bg-secondary px-2 py-0.5 text-[11px] font-bold text-primary-deep">
                        Material
                      </span>
                    ) : null}
                  </p>
                  <p className="mt-0.5 text-[13px] text-muted-foreground">{item.title}</p>
                </div>
                <p className="shrink-0 text-xs text-muted-foreground">
                  Effective {formatDate(item.effective_date)} · published {formatDateTime(item.published_at)}
                </p>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  )
}
