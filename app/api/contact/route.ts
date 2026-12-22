import { createHmac } from 'node:crypto'
import { NextResponse } from 'next/server'
import { z } from 'zod'
import { getSupportEmail } from '@/lib/email/config'
import { createAdminClient, createSupportReference, sendSupportEmails } from '@/lib/email/send'
import { createClient } from '@/lib/supabase/server'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

const RATE_LIMIT_MAX = 5
const RATE_LIMIT_WINDOW_MS = 60 * 60 * 1000
const MIN_FORM_TIME_MS = 1500
const MAX_FORM_TIME_MS = 6 * 60 * 60 * 1000
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

const contactSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, 'Please enter your name.')
    .max(80, 'Name must be 80 characters or fewer.'),
  email: z
    .string()
    .trim()
    .toLowerCase()
    .max(254, 'Email address is too long.')
    .regex(EMAIL_PATTERN, 'Enter a valid email address, like you@example.com.'),
  subject: z.string().trim().min(3, 'Add a short subject.').max(120, 'Subject must be 120 characters or fewer.'),
  category: z.enum(['general', 'bug', 'feedback', 'account']).default('general'),
  message: z
    .string()
    .trim()
    .min(20, 'Tell us a little more — at least 20 characters.')
    .max(4000, 'Message must be 4000 characters or fewer.'),
  website: z.string().max(200).optional().default(''),
  startedAt: z.number().int().nonnegative(),
})

function hashIp(ip: string): string {
  const secret =
    process.env.SUPABASE_JWT_SECRET || process.env.SUPABASE_SERVICE_ROLE_KEY || 'kahan-hai-contact-rate-limit'
  return createHmac('sha256', secret).update(ip).digest('hex')
}

function getClientIp(request: Request): string {
  const forwarded = request.headers.get('x-forwarded-for')
  if (forwarded) {
    const first = forwarded.split(',')[0]?.trim()
    if (first) return first
  }
  return request.headers.get('x-real-ip')?.trim() || 'unknown'
}

function genericReject() {
  return NextResponse.json(
    { ok: false, error: 'Your message could not be sent. Please refresh the page and try again.' },
    { status: 400 },
  )
}

export async function POST(request: Request) {
  let body: unknown
  try {
    body = await request.json()
  } catch {
    return NextResponse.json({ ok: false, error: 'Invalid request.' }, { status: 400 })
  }

  const parsed = contactSchema.safeParse(body)
  if (!parsed.success) {
    const issue = parsed.error.issues[0]
    return NextResponse.json(
      { ok: false, error: issue?.message ?? 'Please check the form and try again.', field: issue?.path?.[0] },
      { status: 400 },
    )
  }

  const data = parsed.data

  // Honeypot field and timing check catch simple bots without bothering real users.
  if (data.website.trim().length > 0) return genericReject()
  const elapsed = Date.now() - data.startedAt
  if (elapsed < MIN_FORM_TIME_MS || elapsed > MAX_FORM_TIME_MS) return genericReject()

  let admin
  try {
    admin = createAdminClient()
  } catch (error) {
    console.error('[v0] Contact route missing Supabase admin credentials', error)
    return NextResponse.json(
      { ok: false, error: 'Messages are temporarily unavailable. Please email us directly instead.' },
      { status: 503 },
    )
  }

  const ipHash = hashIp(getClientIp(request))
  const since = new Date(Date.now() - RATE_LIMIT_WINDOW_MS).toISOString()

  const { count, error: countError } = await admin
    .from('support_messages')
    .select('id', { count: 'exact', head: true })
    .eq('ip_hash', ipHash)
    .gte('created_at', since)

  if (countError) {
    console.error('[v0] Contact rate-limit check failed', countError.message)
  } else if ((count ?? 0) >= RATE_LIMIT_MAX) {
    return NextResponse.json(
      {
        ok: false,
        error: "You've sent several messages in the last hour. Please wait a bit before sending another.",
      },
      { status: 429 },
    )
  }

  let userId: string | null = null
  try {
    const supabase = await createClient()
    const {
      data: { user },
    } = await supabase.auth.getUser()
    userId = user?.id ?? null
  } catch {
    userId = null
  }

  const userAgent = (request.headers.get('user-agent') ?? '').slice(0, 300)
  const createdAt = new Date().toISOString()

  let referenceId = ''
  let saved = false

  for (let attempt = 0; attempt < 3 && !saved; attempt += 1) {
    referenceId = createSupportReference()
    const { error } = await admin.from('support_messages').insert({
      reference_id: referenceId,
      user_id: userId,
      name: data.name,
      email: data.email,
      subject: data.subject,
      category: data.category,
      message: data.message,
      ip_hash: ipHash,
      user_agent: userAgent,
    })

    if (!error) {
      saved = true
      break
    }
    if (error.code === '23505') continue

    console.error('[v0] Failed to save support message', error.message)
    return NextResponse.json(
      { ok: false, error: 'We could not save your message right now. Please try again in a moment.' },
      { status: 500 },
    )
  }

  if (!saved) {
    return NextResponse.json(
      { ok: false, error: 'We could not save your message right now. Please try again in a moment.' },
      { status: 500 },
    )
  }

  const emailResult = await sendSupportEmails({
    referenceId,
    name: data.name,
    email: data.email,
    subject: data.subject,
    category: data.category,
    message: data.message,
    userId,
    createdAt,
  })

  if (!emailResult.supportNotified) {
    console.error('[v0] Support notification email failed', emailResult.supportError)
  }
  if (!emailResult.acknowledgementSent) {
    console.error('[v0] Support acknowledgement email failed', emailResult.acknowledgementError)
  }

  return NextResponse.json({
    ok: true,
    referenceId,
    supportEmail: getSupportEmail(),
    supportNotified: emailResult.supportNotified,
    acknowledgementSent: emailResult.acknowledgementSent,
  })
}
