'use client'

import { useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import {
  AlertTriangle,
  BellRing,
  CheckCircle2,
  ExternalLink,
  FileText,
  Loader2,
  MailCheck,
  RefreshCw,
  Send,
  ShieldAlert,
} from 'lucide-react'
import { PRIVACY_POLICY_UPDATE } from '@/lib/email/privacy-update'
import { Button } from '@/components/ui/button'
import { FormMessage } from '@/components/ui/field'
import { Input } from '@/components/ui/input'
import { Select } from '@/components/ui/select'
import { Textarea } from '@/components/ui/textarea'
import { cn } from '@/lib/utils'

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

type AdminEmailConfig = {
  appUrl: string
  noreplyEmail: string
  supportEmail: string
  noreplyConfigured: boolean
  supportConfigured: boolean
}

type AdminNotificationsViewProps = {
  adminEmail: string
  config: AdminEmailConfig
  versions: AdminVersionRow[]
  logs: AdminLogRow[]
  stats: { pending: number; sent: number; failed: number }
}

type ToneMessage = { tone: 'success' | 'error' | 'info'; text: string } | null

type DocumentType = 'privacy_policy' | 'terms_of_service' | 'announcement'

const DOC_OPTIONS: Array<{ value: DocumentType; label: string }> = [
  { value: 'privacy_policy', label: 'Privacy Policy update' },
  { value: 'terms_of_service', label: 'Terms of Service update' },
  { value: 'announcement', label: 'Product announcement' },
]

const DOC_TYPE_LABELS: Record<string, string> = {
  privacy_policy: 'Privacy Policy',
  terms_of_service: 'Terms of Service',
  announcement: 'Announcement',
}

const PREVIEW_OPTIONS = [
  { value: 'welcome', label: 'Welcome email' },
  { value: 'privacy_update', label: 'Privacy Policy update (prepared 24 Dec 2026)' },
  { value: 'terms_update', label: 'Terms of Service update' },
  { value: 'announcement', label: 'Product announcement' },
  { value: 'support_acknowledgement', label: 'Support auto-acknowledgement' },
  { value: 'support_notification', label: 'Support inbox notification' },
  { value: 'email_verification', label: 'Sign-up confirmation link' },
  { value: 'password_reset', label: 'Password reset link' },
  { value: 'test', label: 'SMTP test email' },
]

const KIND_LABELS: Record<string, string> = {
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

const MAX_CHANGES = 12

function todayIso(): string {
  return new Date().toISOString().slice(0, 10)
}

function formatDateTime(value: string | null): string {
  if (!value) return '—'
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return '—'
  return (
    new Intl.DateTimeFormat('en-GB', {
      day: 'numeric',
      month: 'short',
      hour: '2-digit',
      minute: '2-digit',
      hour12: false,
      timeZone: 'UTC',
    }).format(date) + ' UTC'
  )
}

function statusPillClasses(status: string): string {
  if (status === 'sent') return 'bg-secondary text-primary-deep'
  if (status === 'failed') return 'bg-destructive/10 text-destructive'
  return 'bg-muted text-foreground/80'
}

export function AdminNotificationsView({ adminEmail, config, versions, logs, stats }: AdminNotificationsViewProps) {
  const router = useRouter()

  const [docType, setDocType] = useState<DocumentType>('privacy_policy')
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

  const [previewKind, setPreviewKind] = useState('welcome')

  const [processing, setProcessing] = useState(false)
  const [processMessage, setProcessMessage] = useState<ToneMessage>(null)
  const [retryingId, setRetryingId] = useState<string | null>(null)
  const [logMessage, setLogMessage] = useState<ToneMessage>(null)

  const [testPending, setTestPending] = useState<'noreply' | 'support' | null>(null)
  const [testMessage, setTestMessage] = useState<ToneMessage>(null)

  const isAnnouncement = docType === 'announcement'
  const previewUrl = `/api/admin/notifications/preview?kind=${previewKind}`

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

  function buildDraftPayload() {
    return {
      documentType: docType,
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

  function loadPreparedPrivacyUpdate() {
    const prepared = PRIVACY_POLICY_UPDATE
    setDocType(prepared.documentType)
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
        body: JSON.stringify(buildDraftPayload()),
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
        setProcessing(true)
        try {
          const rest = await processQueueBatches(remaining)
          sent += rest.sent
          failed += rest.failed
          remaining = rest.remaining
        } catch {
          // Publishing already succeeded; any unsent rows stay queued for a retry.
        } finally {
          setProcessing(false)
        }
      }

      const parts = [
        `Version ${version.trim()} published. ${sent} email${sent === 1 ? '' : 's'} sent automatically from ${config.supportEmail}.`,
      ]
      if (failed > 0) parts.push(`${failed} could not be delivered — check the delivery log below to retry.`)
      if (remaining > 0) parts.push(`${remaining} still queued — use “Process pending queue” below to continue.`)
      if (skipped > 0) parts.push(`${skipped} user${skipped === 1 ? '' : 's'} skipped because notifications are off.`)
      if (unconfirmed > 0) parts.push(`${unconfirmed} unconfirmed account${unconfirmed === 1 ? '' : 's'} not emailed.`)
      setPublishMessage({ tone: failed > 0 || remaining > 0 ? 'error' : 'success', text: parts.join(' ') })

      setVersion('')
      setTitle('')
      setSummary('')
      setChangesText('')
      setChangeLevel('routine')
      setBody('')
      setCtaLabel('')
      setCtaUrl('')
      setConfirmOpen(false)
      router.refresh()
    } catch {
      setPublishMessage({ tone: 'error', text: 'Could not reach the server. Check your connection and try again.' })
      setConfirmOpen(false)
    }

    setPublishing(false)
  }

  async function processQueueBatches(initialRemaining: number): Promise<{
    sent: number
    failed: number
    remaining: number
    failure: string | null
  }> {
    let totalSent = 0
    let totalFailed = 0
    let remaining = initialRemaining
    let failure: string | null = null

    for (let batch = 0; batch < 12 && remaining > 0; batch += 1) {
      const response = await fetch('/api/admin/notifications/process', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ limit: 10 }),
      })
      const data = (await response.json().catch(() => null)) as
        | { ok?: boolean; error?: string; processed?: number; sent?: number; failed?: number; remaining?: number }
        | null

      if (!response.ok || !data?.ok) {
        failure = data?.error ?? 'The queue could not be processed.'
        break
      }

      totalSent += data.sent ?? 0
      totalFailed += data.failed ?? 0
      remaining = data.remaining ?? 0

      if ((data.processed ?? 0) === 0) break
    }

    return { sent: totalSent, failed: totalFailed, remaining, failure }
  }

  async function handleProcessQueue() {
    if (processing) return
    setProcessing(true)
    setProcessMessage(null)

    try {
      const result = await processQueueBatches(stats.pending)

      if (result.failure && result.sent === 0 && result.failed === 0) {
        setProcessMessage({ tone: 'error', text: result.failure })
      } else {
        const summary = `Queue processed: ${result.sent} sent, ${result.failed} failed.`
        const extra = result.failure
          ? ` ${result.failure}`
          : result.failed > 0
            ? ' Failed emails stay listed below so you can retry them.'
            : ''
        setProcessMessage({ tone: result.failure || result.failed > 0 ? 'error' : 'success', text: summary + extra })
      }
      router.refresh()
    } catch {
      setProcessMessage({ tone: 'error', text: 'Could not reach the server while processing the queue.' })
    }

    setProcessing(false)
  }

  async function handleRetry(id: string) {
    if (retryingId) return
    setRetryingId(id)
    setLogMessage(null)

    try {
      const response = await fetch('/api/admin/notifications/retry', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id }),
      })
      const data = (await response.json().catch(() => null)) as
        | { ok?: boolean; error?: string; status?: string }
        | null

      if (!response.ok || !data?.ok) {
        setLogMessage({ tone: 'error', text: data?.error ?? 'The retry failed. Check the error column for details.' })
      } else {
        setLogMessage({
          tone: 'success',
          text: data.status === 'already_sent' ? 'That email had already been sent.' : 'Retry sent successfully.',
        })
      }
      router.refresh()
    } catch {
      setLogMessage({ tone: 'error', text: 'Could not reach the server while retrying.' })
    }

    setRetryingId(null)
  }

  async function handleTestEmail(transport: 'noreply' | 'support') {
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
    <div className="fade-up mx-auto flex w-full max-w-6xl flex-col gap-5">
      <header className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="inline-flex items-center gap-2 rounded-full border border-primary/15 bg-secondary px-3 py-1 text-[11px] font-extrabold uppercase tracking-[0.14em] text-primary">
            <BellRing className="size-3.5" aria-hidden />
            Admin console
          </p>
          <h1 className="mt-3 text-2xl font-extrabold tracking-tight text-foreground sm:text-3xl">
            Email notifications
          </h1>
          <p className="mt-1 max-w-2xl text-sm leading-relaxed text-muted-foreground sm:text-[15px]">
            Preview templates, test both Gmail accounts, publish Privacy, Terms and product updates, and manage the
            delivery queue. Signed in as <span className="font-bold text-foreground">{adminEmail}</span>.
          </p>
        </div>

        <dl className="grid shrink-0 grid-cols-3 gap-2">
          <div className="rounded-2xl border border-border bg-card px-3.5 py-2.5 text-center shadow-soft">
            <dt className="text-[11px] font-extrabold uppercase tracking-[0.1em] text-muted-foreground">Pending</dt>
            <dd className="mt-0.5 text-xl font-extrabold tabular-nums text-foreground">{stats.pending}</dd>
          </div>
          <div className="rounded-2xl border border-border bg-card px-3.5 py-2.5 text-center shadow-soft">
            <dt className="text-[11px] font-extrabold uppercase tracking-[0.1em] text-muted-foreground">Sent</dt>
            <dd className="mt-0.5 text-xl font-extrabold tabular-nums text-primary">{stats.sent}</dd>
          </div>
          <div className="rounded-2xl border border-border bg-card px-3.5 py-2.5 text-center shadow-soft">
            <dt className="text-[11px] font-extrabold uppercase tracking-[0.1em] text-muted-foreground">Failed</dt>
            <dd className={cn('mt-0.5 text-xl font-extrabold tabular-nums', stats.failed > 0 ? 'text-destructive' : 'text-foreground')}>
              {stats.failed}
            </dd>
          </div>
        </dl>
      </header>

      {testMessage ? <FormMessage tone={testMessage.tone}>{testMessage.text}</FormMessage> : null}

      <section aria-label="Email accounts" className="grid gap-4 md:grid-cols-2">
        <div className="rounded-3xl border border-border bg-card p-5 shadow-soft">
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0">
              <p className="text-[11px] font-extrabold uppercase tracking-[0.12em] text-muted-foreground">
                Account A · No-reply
              </p>
              <h2 className="mt-1 truncate text-base font-extrabold text-foreground">{config.noreplyEmail}</h2>
              <p className="mt-0.5 text-sm leading-relaxed text-muted-foreground">
                Sends welcome emails, product announcements, acknowledgements and tests.
              </p>
            </div>
            <span
              className={cn(
                'inline-flex shrink-0 items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-bold',
                config.noreplyConfigured ? 'bg-secondary text-primary-deep' : 'bg-destructive/10 text-destructive',
              )}
            >
              {config.noreplyConfigured ? <CheckCircle2 className="size-3.5" aria-hidden /> : <ShieldAlert className="size-3.5" aria-hidden />}
              {config.noreplyConfigured ? 'Configured' : 'Missing password'}
            </span>
          </div>
          <Button
            type="button"
            variant="outline"
            onClick={() => void handleTestEmail('noreply')}
            disabled={!config.noreplyConfigured || testPending !== null}
            className="mt-4 h-10 rounded-xl border-border bg-card px-4 text-sm font-bold text-foreground hover:bg-muted"
          >
            {testPending === 'noreply' ? (
              <Loader2 className="size-4 animate-spin" aria-hidden />
            ) : (
              <MailCheck className="size-4" aria-hidden />
            )}
            Send test email to me
          </Button>
        </div>

        <div className="rounded-3xl border border-border bg-card p-5 shadow-soft">
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0">
              <p className="text-[11px] font-extrabold uppercase tracking-[0.12em] text-muted-foreground">
                Account B · Support
              </p>
              <h2 className="mt-1 truncate text-base font-extrabold text-foreground">{config.supportEmail}</h2>
              <p className="mt-0.5 text-sm leading-relaxed text-muted-foreground">
                Receives contact form submissions, sends auth links, and sends Privacy Policy and Terms update emails.
              </p>
            </div>
            <span
              className={cn(
                'inline-flex shrink-0 items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-bold',
                config.supportConfigured ? 'bg-secondary text-primary-deep' : 'bg-destructive/10 text-destructive',
              )}
            >
              {config.supportConfigured ? <CheckCircle2 className="size-3.5" aria-hidden /> : <ShieldAlert className="size-3.5" aria-hidden />}
              {config.supportConfigured ? 'Configured' : 'Missing password'}
            </span>
          </div>
          <Button
            type="button"
            variant="outline"
            onClick={() => void handleTestEmail('support')}
            disabled={!config.supportConfigured || testPending !== null}
            className="mt-4 h-10 rounded-xl border-border bg-card px-4 text-sm font-bold text-foreground hover:bg-muted"
          >
            {testPending === 'support' ? (
              <Loader2 className="size-4 animate-spin" aria-hidden />
            ) : (
              <MailCheck className="size-4" aria-hidden />
            )}
            Send test email to me
          </Button>
        </div>
      </section>

      <div className="grid items-start gap-5 lg:grid-cols-[minmax(0,1fr)_minmax(0,420px)]">
        <section aria-labelledby="publish-heading" className="rounded-3xl border border-border bg-card p-5 shadow-card sm:p-6">
          <h2 id="publish-heading" className="text-lg font-extrabold tracking-tight text-foreground">
            Publish an update
          </h2>
          <p className="mt-1 text-sm leading-relaxed text-muted-foreground">
            Records a new version and emails every eligible user from the support inbox right away. Users with the
            matching notification type switched off are skipped. Use the test copy to check the design before you
            publish.
          </p>

          {docType === 'privacy_policy' ? (
            <div className="mt-4 flex flex-col gap-3 rounded-2xl border border-primary/20 bg-secondary/70 p-4 sm:flex-row sm:items-center sm:justify-between">
              <div className="min-w-0">
                <p className="flex items-center gap-2 text-sm font-bold text-foreground">
                  <FileText className="size-4 shrink-0 text-primary" aria-hidden />
                  Prepared update · 24 December 2026
                </p>
                <p className="mt-1 text-[13px] leading-relaxed text-muted-foreground">
                  Loads the Privacy Policy update email with the “View Updated Privacy Policy” button. Publishing sends
                  it automatically from the support inbox; a test copy goes to you only.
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
                    setDocType(event.target.value as DocumentType)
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
              <>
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
              </>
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
              Leave blank to use the default button for this email type. A link starting with / opens on the
              app&apos;s own domain.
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
                  <span className="font-bold text-foreground">{config.supportEmail}</span>. Update the public{' '}
                  {docType === 'privacy_policy' ? 'Privacy Policy' : 'Terms of Service'} page content before publishing.
                </span>
              </p>
            ) : null}

            {publishMessage ? <FormMessage tone={publishMessage.tone}>{publishMessage.text}</FormMessage> : null}

            {confirmOpen ? (
              <div className="flex flex-col gap-3 rounded-2xl border border-primary/25 bg-secondary p-4">
                <p className="text-sm font-bold text-foreground">Confirm publish</p>
                <p className="text-sm leading-relaxed text-muted-foreground">
                  {isAnnouncement ? 'Announcement' : DOC_TYPE_LABELS[docType]} version{' '}
                  <span className="font-bold text-foreground">{version.trim()}</span> will be recorded and emailed
                  automatically from <span className="font-bold text-foreground">{config.supportEmail}</span> to every
                  eligible registered user.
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
                        Publishing &amp; sending…
                      </>
                    ) : (
                      <>
                        <Send className="size-4" aria-hidden />
                        Publish &amp; send emails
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
                <Button
                  type="submit"
                  disabled={publishing || sendingTest}
                  className="h-12 flex-1 rounded-2xl text-[15px] font-bold"
                >
                  <Send className="size-4" aria-hidden />
                  Review &amp; publish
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

          {versions.length > 0 ? (
            <div className="mt-6 border-t border-border pt-4">
              <h3 className="text-[11px] font-extrabold uppercase tracking-[0.12em] text-muted-foreground">
                Recently published
              </h3>
              <ul className="mt-2 flex flex-col gap-2">
                {versions.slice(0, 5).map((item) => (
                  <li key={item.id} className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1 text-sm">
                    <span className="font-semibold text-foreground">
                      {DOC_TYPE_LABELS[item.document_type] ?? item.document_type}{' '}
                      <span className="text-muted-foreground">v{item.version}</span>
                      {item.change_level === 'material' ? (
                        <span className="ml-2 rounded-full bg-secondary px-2 py-0.5 text-[11px] font-bold text-primary-deep">
                          Material
                        </span>
                      ) : null}
                    </span>
                    <span className="text-xs text-muted-foreground">
                      Effective {item.effective_date} · published {formatDateTime(item.published_at)}
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          ) : null}
        </section>

        <section aria-labelledby="preview-title" className="rounded-3xl border border-border bg-card p-5 shadow-card sm:p-6">
          <div className="flex items-start justify-between gap-3">
            <div>
              <h2 id="preview-title" className="text-lg font-extrabold tracking-tight text-foreground">
                Template preview
              </h2>
              <p className="mt-1 text-sm leading-relaxed text-muted-foreground">
                Sample data rendered with the real email template.
              </p>
            </div>
            <Link
              href={previewUrl}
              target="_blank"
              rel="noreferrer"
              className="inline-flex h-9 shrink-0 items-center gap-1.5 rounded-xl border border-border bg-card px-3 text-xs font-bold text-foreground hover:bg-muted"
            >
              <ExternalLink className="size-3.5" aria-hidden />
              New tab
            </Link>
          </div>

          <div className="mt-4 flex flex-col gap-1.5">
            <label htmlFor="preview-kind" className="text-sm font-bold text-foreground">
              Template
            </label>
            <Select id="preview-kind" value={previewKind} onChange={(event) => setPreviewKind(event.target.value)}>
              {PREVIEW_OPTIONS.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </Select>
          </div>

          <iframe
            key={previewKind}
            src={previewUrl}
            title={`Email preview: ${PREVIEW_OPTIONS.find((option) => option.value === previewKind)?.label ?? previewKind}`}
            className="mt-4 h-[560px] w-full rounded-2xl border border-border bg-muted"
          />
        </section>
      </div>

      <section aria-labelledby="queue-title" className="rounded-3xl border border-border bg-card p-5 shadow-card sm:p-6">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
          <div>
            <h2 id="queue-title" className="text-lg font-extrabold tracking-tight text-foreground">
              Delivery queue &amp; logs
            </h2>
            <p className="mt-1 max-w-2xl text-sm leading-relaxed text-muted-foreground">
              {stats.pending > 0
                ? `${stats.pending} email${stats.pending === 1 ? '' : 's'} waiting to be sent. Updates send automatically on publish; use Process pending queue to finish or retry leftovers.`
                : 'No emails are waiting. Failed emails stay here so you can retry them safely.'}{' '}
              Showing the 50 most recent.
            </p>
          </div>
          <Button
            type="button"
            onClick={() => void handleProcessQueue()}
            disabled={processing || stats.pending === 0}
            className="h-11 shrink-0 rounded-2xl px-5 font-bold"
          >
            {processing ? (
              <>
                <Loader2 className="size-4 animate-spin" aria-hidden />
                Processing…
              </>
            ) : (
              <>
                <RefreshCw className="size-4" aria-hidden />
                Process pending queue
              </>
            )}
          </Button>
        </div>

        {processMessage ? (
          <FormMessage tone={processMessage.tone} className="mt-4">
            {processMessage.text}
          </FormMessage>
        ) : null}
        {logMessage ? (
          <FormMessage tone={logMessage.tone} className="mt-4">
            {logMessage.text}
          </FormMessage>
        ) : null}

        {logs.length === 0 ? (
          <p className="mt-5 rounded-2xl border border-dashed border-border bg-muted/50 px-4 py-8 text-center text-sm text-muted-foreground">
            No emails have been logged yet. Send a test email or publish an update to get started.
          </p>
        ) : (
          <div className="mt-4 overflow-x-auto">
            <table className="w-full min-w-[820px] border-collapse text-left text-sm">
              <caption className="sr-only">Recent email delivery log</caption>
              <thead>
                <tr className="border-b border-border text-[11px] font-extrabold uppercase tracking-[0.1em] text-muted-foreground">
                  <th scope="col" className="py-2 pr-3 font-extrabold">
                    Type
                  </th>
                  <th scope="col" className="py-2 pr-3 font-extrabold">
                    Recipient &amp; subject
                  </th>
                  <th scope="col" className="py-2 pr-3 font-extrabold">
                    Status
                  </th>
                  <th scope="col" className="py-2 pr-3 font-extrabold">
                    Attempts
                  </th>
                  <th scope="col" className="py-2 pr-3 font-extrabold">
                    Created
                  </th>
                  <th scope="col" className="py-2 font-extrabold">
                    <span className="sr-only">Actions and errors</span>
                    Details
                  </th>
                </tr>
              </thead>
              <tbody>
                {logs.map((log) => (
                  <tr key={log.id} className="border-b border-border/70 align-top last:border-b-0">
                    <td className="py-3 pr-3">
                      <span className="font-bold text-foreground">{KIND_LABELS[log.kind] ?? log.kind}</span>
                      <span className="mt-0.5 block text-xs text-muted-foreground">
                        {log.transport === 'support' ? 'Support account' : 'No-reply account'}
                      </span>
                    </td>
                    <td className="max-w-[280px] py-3 pr-3">
                      <span className="block truncate font-semibold text-foreground">{log.to_email}</span>
                      <span className="mt-0.5 block text-xs leading-relaxed text-muted-foreground">{log.subject}</span>
                    </td>
                    <td className="py-3 pr-3">
                      <span
                        className={cn(
                          'inline-flex rounded-full px-2.5 py-1 text-xs font-bold capitalize',
                          statusPillClasses(log.status),
                        )}
                      >
                        {log.status}
                      </span>
                    </td>
                    <td className="py-3 pr-3 tabular-nums text-muted-foreground">{log.attempts}</td>
                    <td className="whitespace-nowrap py-3 pr-3 text-xs text-muted-foreground">
                      {formatDateTime(log.created_at)}
                    </td>
                    <td className="min-w-[180px] py-3">
                      {log.last_error ? (
                        <p className="max-w-[260px] break-words text-xs leading-relaxed text-destructive">{log.last_error}</p>
                      ) : log.sent_at ? (
                        <p className="text-xs text-muted-foreground">Sent {formatDateTime(log.sent_at)}</p>
                      ) : (
                        <p className="text-xs text-muted-foreground">Queued</p>
                      )}
                      {log.status === 'failed' ? (
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          onClick={() => void handleRetry(log.id)}
                          disabled={retryingId !== null}
                          className="mt-2 h-8 rounded-lg border-border bg-card px-3 text-xs font-bold text-foreground hover:bg-muted"
                        >
                          {retryingId === log.id ? (
                            <Loader2 className="size-3.5 animate-spin" aria-hidden />
                          ) : (
                            <RefreshCw className="size-3.5" aria-hidden />
                          )}
                          Retry
                          <span className="sr-only"> email to {log.to_email}</span>
                        </Button>
                      ) : null}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  )
}
