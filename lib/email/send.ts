import { randomBytes, randomUUID } from 'node:crypto'
import { createClient, type SupabaseClient } from '@supabase/supabase-js'
import { cleanFirstName, firstNameFromMetadata, resolveUserFirstName } from '@/lib/auth/user-name'
import { getEmailConfig, isTransportConfigured } from './config'
import {
  buildNotificationDraftEmailData,
  defaultSenderForDocument,
  emailKindForDocument,
} from './draft-preview'
import { renderEmail } from './templates'
import { describeTransportMissing, sendEmail } from './transport'
import type {
  EmailConfig,
  EmailKind,
  EmailLogRow,
  NotificationDocumentType,
  SupportCategory,
  TransportName,
} from './types'

export function createAdminClient(): SupabaseClient {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL || process.env.SUPABASE_URL
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY

  if (!url || !serviceKey) {
    throw new Error('Supabase admin credentials are not configured.')
  }

  return createClient(url, serviceKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  })
}

type DeliverResult = { status: 'sent' | 'failed'; error?: string }

async function deliverRow(row: EmailLogRow, config: EmailConfig): Promise<DeliverResult> {
  const admin = createAdminClient()
  const rendered = renderEmail(row.kind, row.metadata ?? {}, config)
  const result = await sendEmail({
    transport: row.transport,
    to: row.to_email,
    replyTo: row.reply_to ?? undefined,
    subject: rendered.subject,
    html: rendered.html,
    text: rendered.text,
  })

  const attempts = (row.attempts ?? 0) + 1
  const now = new Date().toISOString()

  if (result.ok) {
    const { error } = await admin
      .from('email_logs')
      .update({
        status: 'sent',
        attempts,
        subject: rendered.subject,
        provider_message_id: result.messageId || null,
        last_error: null,
        sent_at: now,
        updated_at: now,
      })
      .eq('id', row.id)

    if (error) console.error('[v0] Failed to mark email as sent', row.id, error.message)
    return { status: 'sent' }
  }

  const { error } = await admin
    .from('email_logs')
    .update({
      status: 'failed',
      attempts,
      subject: rendered.subject,
      last_error: result.error,
      updated_at: now,
    })
    .eq('id', row.id)

  if (error) console.error('[v0] Failed to mark email as failed', row.id, error.message)
  return { status: 'failed', error: result.error }
}

type QueueEmailInput = {
  dedupeKey: string
  userId: string | null
  kind: EmailKind
  transport: TransportName
  to: string
  replyTo: string | null
  metadata: Record<string, unknown>
}

async function insertAndDeliver(input: QueueEmailInput, config: EmailConfig): Promise<DeliverResult & { duplicate?: boolean }> {
  const admin = createAdminClient()
  const rendered = renderEmail(input.kind, input.metadata, config)

  const { data, error } = await admin
    .from('email_logs')
    .insert({
      dedupe_key: input.dedupeKey,
      user_id: input.userId,
      kind: input.kind,
      transport: input.transport,
      to_email: input.to,
      reply_to: input.replyTo,
      subject: rendered.subject,
      status: 'pending',
      metadata: input.metadata,
    })
    .select('*')
    .single()

  if (error) {
    if (error.code === '23505') return { status: 'failed', duplicate: true, error: 'This email was already queued.' }
    console.error('[v0] Failed to queue email', input.kind, error.message)
    return { status: 'failed', error: error.message }
  }

  return deliverRow(data as EmailLogRow, config)
}

export type WelcomeResult = {
  status: 'sent' | 'already_sent' | 'in_progress' | 'failed'
  error?: string
}

export async function sendWelcomeOnce(input: { userId: string; email: string; firstName?: string }): Promise<WelcomeResult> {
  const config = getEmailConfig()
  const admin = createAdminClient()
  const metadata = { firstName: input.firstName?.trim().slice(0, 60) ?? '' }
  const dedupeKey = `welcome:${input.userId}`

  const { data: inserted, error } = await admin
    .from('email_logs')
    .insert({
      dedupe_key: dedupeKey,
      user_id: input.userId,
      kind: 'welcome',
      transport: 'noreply',
      to_email: input.email,
      reply_to: config.supportEmail,
      subject: renderEmail('welcome', metadata, config).subject,
      status: 'pending',
      metadata,
    })
    .select('*')
    .single()

  if (error) {
    if (error.code !== '23505') {
      console.error('[v0] Failed to queue welcome email', error.message)
      return { status: 'failed', error: 'Could not queue the welcome email.' }
    }

    const { data: existing } = await admin.from('email_logs').select('*').eq('dedupe_key', dedupeKey).maybeSingle()
    if (!existing) return { status: 'failed', error: 'Could not load the welcome email record.' }

    const row = existing as EmailLogRow
    if (row.status === 'sent') return { status: 'already_sent' }
    if (row.status === 'pending' && Date.now() - new Date(row.updated_at).getTime() < 60_000) {
      return { status: 'in_progress' }
    }

    const retried = await deliverRow(row, config)
    return retried.status === 'sent' ? { status: 'sent' } : { status: 'failed', error: retried.error }
  }

  const result = await deliverRow(inserted as EmailLogRow, config)
  return result.status === 'sent' ? { status: 'sent' } : { status: 'failed', error: result.error }
}

export type ProcessQueueResult =
  | { ok: true; processed: number; sent: number; failed: number; remaining: number }
  | { ok: false; error: string; processed: 0; sent: 0; failed: 0; remaining: 0 }

export async function processEmailQueue(limit = 10): Promise<ProcessQueueResult> {
  const admin = createAdminClient()
  const config = getEmailConfig()
  const safeLimit = Math.min(Math.max(1, Math.floor(limit)), 25)

  const { data, error } = await admin
    .from('email_logs')
    .select('*')
    .eq('status', 'pending')
    .order('created_at', { ascending: true })
    .limit(safeLimit)

  if (error) {
    return { ok: false, error: error.message, processed: 0, sent: 0, failed: 0, remaining: 0 }
  }

  const rows = (data ?? []) as EmailLogRow[]
  let sent = 0
  let failed = 0

  for (const row of rows) {
    const result = await deliverRow(row, config)
    if (result.status === 'sent') sent += 1
    else failed += 1
  }

  const { count } = await admin.from('email_logs').select('id', { count: 'exact', head: true }).eq('status', 'pending')

  return { ok: true, processed: rows.length, sent, failed, remaining: count ?? 0 }
}

export type RetryResult = { status: 'sent' | 'already_sent' | 'failed' | 'not_found'; error?: string }

export async function retryEmailLog(id: string): Promise<RetryResult> {
  const config = getEmailConfig()
  const admin = createAdminClient()

  const { data: existing, error: fetchError } = await admin.from('email_logs').select('*').eq('id', id).maybeSingle()
  if (fetchError) return { status: 'failed', error: fetchError.message }
  if (!existing) return { status: 'not_found' }

  const row = existing as EmailLogRow
  if (row.status === 'sent') return { status: 'already_sent' }

  // Auth links are built in memory with a single-use token that is never stored,
  // so a blind resend would reach the recipient without a working link.
  if (row.kind === 'password_reset' || row.kind === 'email_verification') {
    return {
      status: 'failed',
      error: 'This email carried a single-use security link and cannot be resent. Ask the user to request a new one.',
    }
  }

  const reset = await admin
    .from('email_logs')
    .update({ status: 'pending', last_error: null, updated_at: new Date().toISOString() })
    .eq('id', row.id)
    .eq('status', row.status)
    .select('*')
    .maybeSingle()

  if (reset.error) return { status: 'failed', error: reset.error.message }
  if (!reset.data) return { status: 'failed', error: 'This email is already being processed. Refresh and check its status.' }

  const result = await deliverRow(reset.data as EmailLogRow, config)
  return result.status === 'sent' ? { status: 'sent' } : { status: 'failed', error: result.error }
}

type AuthUserSummary = { id: string; email: string; firstName: string }

async function loadProfileNames(admin: SupabaseClient): Promise<Map<string, string>> {
  const names = new Map<string, string>()
  const perPage = 1000

  try {
    for (let page = 0; page < 50; page += 1) {
      const from = page * perPage
      const { data, error } = await admin
        .from('profiles')
        .select('id, first_name')
        .order('id', { ascending: true })
        .range(from, from + perPage - 1)
      if (error) throw new Error(error.message)

      const rows = (data ?? []) as Array<{ id: string; first_name: string | null }>
      for (const row of rows) {
        const firstName = cleanFirstName(row.first_name)
        if (firstName) names.set(row.id, firstName)
      }
      if (rows.length < perPage) break
    }
  } catch (error) {
    console.error('[v0] Failed to load profile names', error instanceof Error ? error.message : error)
  }

  return names
}

function emailFirstName(profileNames: Map<string, string>, userId: string, metadata: unknown): string {
  return profileNames.get(userId) ?? firstNameFromMetadata(metadata)
}

async function listConfirmedUsers(admin: SupabaseClient): Promise<{ users: AuthUserSummary[]; unconfirmed: number }> {
  const users: AuthUserSummary[] = []
  let unconfirmed = 0
  const perPage = 1000
  const profileNames = await loadProfileNames(admin)

  for (let page = 1; page <= 50; page += 1) {
    const { data, error } = await admin.auth.admin.listUsers({ page, perPage })
    if (error) throw new Error(error.message)

    const batch = data.users ?? []
    for (const user of batch) {
      const email = user.email?.trim()
      if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) continue
      if (!user.email_confirmed_at && !user.confirmed_at) {
        unconfirmed += 1
        continue
      }
      const firstName = emailFirstName(profileNames, user.id, user.user_metadata)
      users.push({ id: user.id, email, firstName })
    }

    if (batch.length < perPage) break
  }

  return { users, unconfirmed }
}

async function getConfirmedUserById(admin: SupabaseClient, userId: string): Promise<AuthUserSummary | null> {
  const { data, error } = await admin.auth.admin.getUserById(userId)
  if (error || !data.user) return null

  const user = data.user
  const email = user.email?.trim()
  if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return null
  if (!user.email_confirmed_at && !user.confirmed_at) return null

  const firstName = await resolveUserFirstName(admin, user.id, firstNameFromMetadata(user.user_metadata))
  return { id: user.id, email, firstName }
}

/** Resolves the name used to greet an email recipient, preferring their saved profile name. */
export async function resolveRecipientFirstName(
  client: SupabaseClient,
  userId: string,
  metadata: unknown = null,
): Promise<string> {
  return resolveUserFirstName(client, userId, firstNameFromMetadata(metadata))
}

export type PublishInput = {
  documentType: NotificationDocumentType
  sender?: TransportName
  version: string
  title: string
  summary: string
  changes: string[]
  changeLevel: 'routine' | 'material'
  effectiveDate: string
  body?: string
  ctaLabel?: string
  ctaUrl?: string
  publishedBy: string | null
  /** When set, only this registered user is emailed instead of every eligible user. */
  recipientUserId?: string | null
}

export type PublishResult =
  | {
      ok: true
      versionId: string
      kind: EmailKind
      transport: TransportName
      mode: 'broadcast' | 'single'
      recipientEmail?: string
      queued: number
      sent: number
      failed: number
      remaining: number
      skipped: number
      unconfirmed: number
      totalUsers: number
    }
  | { ok: false; error: string }

// Sends queued rows right away in batches, staying inside the serverless time budget.
// Anything still pending after the budget stays queued for the next delivery pass.
async function deliverPendingQueue(queueSize: number): Promise<{ sent: number; failed: number; remaining: number }> {
  const deadline = Date.now() + 40_000
  let sent = 0
  let failed = 0
  let remaining = queueSize

  while (remaining > 0 && Date.now() < deadline) {
    const batch = await processEmailQueue(25)
    if (!batch.ok) {
      console.error('[v0] Automatic delivery stopped', batch.error)
      break
    }
    sent += batch.sent
    failed += batch.failed
    remaining = batch.remaining
    if (batch.processed === 0) break
  }

  return { sent, failed, remaining }
}

export async function publishNotification(input: PublishInput): Promise<PublishResult> {
  const admin = createAdminClient()
  const config = getEmailConfig()

  const kind: EmailKind = emailKindForDocument(input.documentType)

  const transport: TransportName = input.sender ?? defaultSenderForDocument(input.documentType)

  if (!isTransportConfigured(transport)) {
    return { ok: false, error: describeTransportMissing(transport) }
  }

  const prefColumn =
    input.documentType === 'privacy_policy'
      ? 'policy_updates'
      : input.documentType === 'terms_of_service'
        ? 'terms_updates'
        : 'product_updates'

  const targetUserId = input.recipientUserId?.trim() || null
  let singleTarget: AuthUserSummary | null = null

  if (targetUserId) {
    singleTarget = await getConfirmedUserById(admin, targetUserId)
    if (!singleTarget) {
      return { ok: false, error: 'That registered user could not be found or has not confirmed their email yet.' }
    }
  }

  const { data: versionRow, error: versionError } = await admin
    .from('notification_versions')
    .insert({
      document_type: input.documentType,
      version: input.version,
      title: input.title,
      summary: input.summary,
      changes: input.changes,
      change_level: input.changeLevel,
      effective_date: input.effectiveDate,
      published_at: new Date().toISOString(),
      published_by: input.publishedBy,
    })
    .select('*')
    .single()

  let versionId = versionRow ? String(versionRow.id) : ''

  if (versionError) {
    if (versionError.code === '23505') {
      if (!singleTarget) {
        return { ok: false, error: `Version ${input.version} was already published for this document.` }
      }
      // A targeted send may reuse the recorded version so a single user can be emailed separately.
      const { data: existingVersion, error: existingError } = await admin
        .from('notification_versions')
        .select('id')
        .eq('document_type', input.documentType)
        .eq('version', input.version)
        .maybeSingle()
      if (existingError || !existingVersion) {
        return { ok: false, error: `Version ${input.version} was already published for this document.` }
      }
      versionId = String(existingVersion.id)
    } else {
      return { ok: false, error: versionError.message }
    }
  }

  const buildMetadata = (firstName: string) => ({
    versionId,
    ...buildNotificationDraftEmailData({ ...input, sender: transport }, firstName),
  })

  if (singleTarget) {
    const metadata = buildMetadata(singleTarget.firstName)
    const result = await insertAndDeliver(
      {
        dedupeKey: `${input.documentType}:${input.version}:${singleTarget.id}`,
        userId: singleTarget.id,
        kind,
        transport,
        to: singleTarget.email,
        replyTo: config.supportEmail,
        metadata,
      },
      config,
    )

    if (result.duplicate) {
      return { ok: false, error: `This user already received version ${input.version} of this update.` }
    }

    const sent = result.status === 'sent' ? 1 : 0
    return {
      ok: true,
      versionId,
      kind,
      transport,
      mode: 'single',
      recipientEmail: singleTarget.email,
      queued: 1,
      sent,
      failed: sent ? 0 : 1,
      remaining: 0,
      skipped: 0,
      unconfirmed: 0,
      totalUsers: 1,
    }
  }

  let queued = { count: 0, skipped: 0, unconfirmed: 0, totalUsers: 0 }

  try {
    const { users, unconfirmed } = await listConfirmedUsers(admin)

    const { data: prefRows, error: prefError } = await admin
      .from('notification_preferences')
      .select('user_id, product_updates, policy_updates, terms_updates')
    if (prefError) console.error('[v0] Failed to load notification preferences', prefError.message)

    const prefMap = new Map<string, boolean>()
    for (const row of prefRows ?? []) {
      const record = row as { user_id: string; product_updates: boolean; policy_updates: boolean; terms_updates: boolean }
      prefMap.set(record.user_id, Boolean(record[prefColumn]))
    }

    const baseMetadata = buildMetadata('')

    const subject = renderEmail(kind, baseMetadata, config).subject
    const eligible = users.filter((user) => prefMap.get(user.id) !== false)
    const skipped = users.length - eligible.length

    const rows = eligible.map((user) => ({
      dedupe_key: `${input.documentType}:${input.version}:${user.id}`,
      user_id: user.id,
      kind,
      transport,
      to_email: user.email,
      reply_to: config.supportEmail,
      subject,
      status: 'pending',
      metadata: { ...baseMetadata, firstName: user.firstName },
    }))

    for (let index = 0; index < rows.length; index += 200) {
      const chunk = rows.slice(index, index + 200)
      const { error: insertError } = await admin
        .from('email_logs')
        .upsert(chunk, { onConflict: 'dedupe_key', ignoreDuplicates: true })
      if (insertError) throw new Error(insertError.message)
    }

    queued = { count: rows.length, skipped, unconfirmed, totalUsers: users.length }
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Could not queue notification emails.'
    console.error('[v0] Notification queueing failed, rolling back version row', message)
    await admin.from('notification_versions').delete().eq('id', versionId)
    return { ok: false, error: message }
  }

  // Delivery runs after the version is safely stored, so a mail failure never rolls
  // back a published version; failed rows stay in the log for a retry.
  const delivery = await deliverPendingQueue(queued.count)

  return {
    ok: true,
    versionId,
    kind,
    transport,
    mode: 'broadcast',
    queued: queued.count,
    sent: delivery.sent,
    failed: delivery.failed,
    remaining: delivery.remaining,
    skipped: queued.skipped,
    unconfirmed: queued.unconfirmed,
    totalUsers: queued.totalUsers,
  }
}

export type TestEmailResult = { ok: true } | { ok: false; error: string }

type NotificationDraftInput = Omit<PublishInput, 'publishedBy'>

/** Sends a single preview copy of a notification draft to the requesting administrator only. */
export async function sendNotificationDraftTest(input: {
  recipient: string
  requestedBy: string
  firstName?: string
  draft: NotificationDraftInput
}): Promise<TestEmailResult> {
  const config = getEmailConfig()
  const { draft } = input
  const kind: EmailKind = emailKindForDocument(draft.documentType)

  const transport: TransportName = draft.sender ?? defaultSenderForDocument(draft.documentType)

  if (!isTransportConfigured(transport)) {
    return { ok: false, error: describeTransportMissing(transport) }
  }

  const metadata = {
    ...buildNotificationDraftEmailData({ ...draft, sender: transport }, cleanFirstName(input.firstName)),
    testMode: true,
    testRecipient: input.recipient,
    requestedBy: input.requestedBy,
  }

  const result = await insertAndDeliver(
    {
      dedupeKey: `test-update:${kind}:${randomUUID()}`,
      userId: null,
      kind,
      transport,
      to: input.recipient,
      replyTo: config.supportEmail,
      metadata,
    },
    config,
  )

  return result.status === 'sent' ? { ok: true } : { ok: false, error: result.error ?? 'The test copy could not be sent.' }
}

export async function sendTestEmail(input: {
  transport: TransportName
  recipient: string
  requestedBy: string
  firstName?: string
}): Promise<TestEmailResult> {
  const config = getEmailConfig()
  const result = await insertAndDeliver(
    {
      dedupeKey: `test:${input.transport}:${randomUUID()}`,
      userId: null,
      kind: 'test',
      transport: input.transport,
      to: input.recipient,
      replyTo: null,
      metadata: {
        transport: input.transport,
        recipient: input.recipient,
        requestedBy: input.requestedBy,
        firstName: cleanFirstName(input.firstName),
        sentAt: new Date().toISOString(),
      },
    },
    config,
  )

  return result.status === 'sent' ? { ok: true } : { ok: false, error: result.error ?? 'The test email could not be sent.' }
}

export type SupportTicketEmail = {
  referenceId: string
  name: string
  email: string
  subject: string
  category: SupportCategory
  message: string
  userId: string | null
  createdAt: string
}

export type SupportEmailResult = {
  supportNotified: boolean
  supportError?: string
  acknowledgementSent: boolean
  acknowledgementError?: string
}

export async function sendSupportEmails(ticket: SupportTicketEmail): Promise<SupportEmailResult> {
  const config = getEmailConfig()

  const notification = await insertAndDeliver(
    {
      dedupeKey: `support-notify:${ticket.referenceId}`,
      userId: ticket.userId,
      kind: 'support_notification',
      transport: 'support',
      to: config.supportEmail,
      replyTo: ticket.email,
      metadata: { ...ticket },
    },
    config,
  )

  const acknowledgement = await insertAndDeliver(
    {
      dedupeKey: `support-ack:${ticket.referenceId}`,
      userId: ticket.userId,
      kind: 'support_acknowledgement',
      transport: 'support',
      to: ticket.email,
      replyTo: config.supportEmail,
      metadata: {
        name: ticket.name,
        referenceId: ticket.referenceId,
        subject: ticket.subject,
        category: ticket.category,
        message: ticket.message,
      },
    },
    config,
  )

  return {
    supportNotified: notification.status === 'sent',
    supportError: notification.status === 'sent' ? undefined : notification.error,
    acknowledgementSent: acknowledgement.status === 'sent',
    acknowledgementError: acknowledgement.status === 'sent' ? undefined : acknowledgement.error,
  }
}

export type AuthLinkEmailResult = { ok: true } | { ok: false; error: string }

type AuthLinkKind = 'password_reset' | 'email_verification'

type AuthLinkEmailInput = {
  kind: AuthLinkKind
  userId: string
  email: string
  firstName: string
  actionUrl?: string | null
  verificationCode?: string
  expiresInMinutes: number
  requestIpHash: string | null
}

// Auth links carry their single-use token in the URL, so the rendered message is built in
// memory and the token is deliberately left out of email_logs metadata (which admins can read).
async function sendAuthLinkEmail(input: AuthLinkEmailInput): Promise<AuthLinkEmailResult> {
  const config = getEmailConfig()
  const admin = createAdminClient()
  const firstName = cleanFirstName(input.firstName)
  const rendered = renderEmail(
    input.kind,
    {
      firstName,
      actionUrl: input.actionUrl ?? '',
      verificationCode: input.verificationCode ?? '',
      expiresInMinutes: input.expiresInMinutes,
    },
    config,
  )

  // Account emails (welcome-style confirmations and password codes) go out from the No-reply account.
  // Replies still reach the support inbox, and the single-use code is only kept in memory.
  const transport: TransportName = 'noreply'

  const { data, error: insertError } = await admin
    .from('email_logs')
    .insert({
      dedupe_key: `${input.kind}:${input.userId}:${randomUUID()}`,
      user_id: input.userId,
      kind: input.kind,
      transport,
      to_email: input.email,
      reply_to: config.supportEmail,
      subject: rendered.subject,
      status: 'pending',
      metadata: {
        firstName,
        expiresInMinutes: input.expiresInMinutes,
        requestIpHash: input.requestIpHash,
        senderTransport: transport,
      },
    })
    .select('id')
    .single()

  if (insertError || !data) {
    console.error('[v0] Failed to queue auth email', input.kind, insertError?.message)
    return { ok: false, error: 'Could not queue the email.' }
  }

  const result = await sendEmail({
    transport,
    to: input.email,
    replyTo: config.supportEmail,
    subject: rendered.subject,
    html: rendered.html,
    text: rendered.text,
  })

  const now = new Date().toISOString()
  const { error: updateError } = await admin
    .from('email_logs')
    .update({
      status: result.ok ? 'sent' : 'failed',
      attempts: 1,
      last_error: result.ok ? null : result.error,
      provider_message_id: result.ok ? result.messageId || null : null,
      sent_at: result.ok ? now : null,
      updated_at: now,
    })
    .eq('id', data.id)

  if (updateError) console.error('[v0] Failed to update auth email log', input.kind, updateError.message)

  return result.ok ? { ok: true } : { ok: false, error: result.error ?? 'The email could not be sent.' }
}

export function sendPasswordResetToken(input: {
  userId: string
  email: string
  firstName: string
  code: string
  expiresInMinutes: number
  requestIpHash: string | null
}): Promise<AuthLinkEmailResult> {
  return sendAuthLinkEmail({
    kind: 'password_reset',
    userId: input.userId,
    email: input.email,
    firstName: input.firstName,
    actionUrl: null,
    verificationCode: input.code,
    expiresInMinutes: input.expiresInMinutes,
    requestIpHash: input.requestIpHash,
  })
}

export function sendEmailVerificationLink(input: {
  userId: string
  email: string
  firstName: string
  verifyUrl: string
  expiresInMinutes: number
  requestIpHash: string | null
}): Promise<AuthLinkEmailResult> {
  return sendAuthLinkEmail({
    kind: 'email_verification',
    userId: input.userId,
    email: input.email,
    firstName: input.firstName,
    actionUrl: input.verifyUrl,
    expiresInMinutes: input.expiresInMinutes,
    requestIpHash: input.requestIpHash,
  })
}

const REFERENCE_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'

export function createSupportReference(date = new Date()): string {
  const stamp = `${date.getUTCFullYear()}${String(date.getUTCMonth() + 1).padStart(2, '0')}${String(date.getUTCDate()).padStart(2, '0')}`
  const bytes = randomBytes(6)
  let code = ''
  for (let index = 0; index < 6; index += 1) {
    code += REFERENCE_ALPHABET[bytes[index] % REFERENCE_ALPHABET.length]
  }
  return `KH-${stamp}-${code}`
}
