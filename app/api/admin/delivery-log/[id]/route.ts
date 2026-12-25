import { NextResponse } from 'next/server'
import { requireAdmin } from '@/lib/admin/auth'
import { createAdminClient } from '@/lib/email/send'
import { getEmailConfig } from '@/lib/email/config'
import { renderEmail } from '@/lib/email/templates'
import type { EmailData, EmailKind, EmailLogRow } from '@/lib/email/types'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

export async function GET(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  const adminUser = await requireAdmin()
  if (!adminUser) return NextResponse.json({ ok: false, error: 'Not authorized.' }, { status: 403 })

  const { id } = await params
  if (!UUID_PATTERN.test(id)) return NextResponse.json({ ok: false, error: 'Invalid delivery log ID.' }, { status: 400 })

  try {
    const admin = createAdminClient()
    const { data, error } = await admin
      .from('email_logs')
      .select('id, user_id, kind, transport, to_email, reply_to, subject, status, attempts, last_error, provider_message_id, metadata, created_at, updated_at, sent_at')
      .eq('id', id)
      .maybeSingle()

    if (error) throw new Error(error.message)
    if (!data) return NextResponse.json({ ok: false, error: 'Delivery log not found.' }, { status: 404 })

    const log = data as unknown as EmailLogRow
    const sensitiveTokenOmitted = log.kind === 'password_reset' || log.kind === 'email_verification'
    const rendered = sensitiveTokenOmitted
      ? {
          html: null,
          text: 'This message contained a single-use security token. Its plaintext was deliberately not stored in the delivery log; only the hashed token and non-sensitive delivery metadata are retained.',
        }
      : renderEmail(log.kind as EmailKind, (log.metadata ?? {}) as EmailData, getEmailConfig())
    return NextResponse.json({
      ok: true,
      log: {
        id: log.id,
        user_id: log.user_id,
        kind: log.kind,
        transport: log.transport,
        to_email: log.to_email,
        reply_to: log.reply_to,
        subject: log.subject,
        status: log.status,
        attempts: log.attempts,
        last_error: log.last_error,
        provider_message_id: log.provider_message_id,
        metadata: log.metadata,
        created_at: log.created_at,
        updated_at: log.updated_at,
        sent_at: log.sent_at,
      },
      content: { html: rendered.html, text: rendered.text, sensitiveTokenOmitted },
    })
  } catch (error) {
    console.error('[v0] Delivery log detail query failed', error instanceof Error ? error.message : error)
    return NextResponse.json({ ok: false, error: 'Could not load this delivery log record.' }, { status: 500 })
  }
}
