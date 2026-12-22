import { createHmac } from 'node:crypto'
import { getEmailConfig, isTransportConfigured } from '@/lib/email/config'
import { createAdminClient } from '@/lib/email/send'
import { renderEmail } from '@/lib/email/templates'
import { sendEmail } from '@/lib/email/transport'

type OtpFlow = 'signup' | 'recovery'
type RequestOtpInput = {
  email: string
  flow: OtpFlow
  ipAddress: string
  firstName?: string
  lastName?: string
  password?: string
}

export type RequestOtpResult = 'sent' | 'rate_limited' | 'unavailable'

const RATE_WINDOW_MS = 15 * 60 * 1000

function fingerprint(value: string, secret: string) {
  return createHmac('sha256', secret).update(value).digest('hex')
}

async function reserveRateLimit(input: RequestOtpInput, supportEmail: string) {
  const secret = process.env.SUPABASE_JWT_SECRET || process.env.SUPABASE_SERVICE_ROLE_KEY
  if (!secret) throw new Error('A server-side Supabase signing secret is not configured.')

  const admin = createAdminClient()
  const bucket = Math.floor(Date.now() / RATE_WINDOW_MS)
  const emailHash = fingerprint(input.email.trim().toLowerCase(), secret)
  const ipHash = fingerprint(input.ipAddress || 'unknown', secret)
  const reservations = [
    { scope: 'email', hash: emailHash },
    { scope: 'ip', hash: ipHash },
  ]

  for (const reservation of reservations) {
    const { error } = await admin.from('email_logs').insert({
      dedupe_key: `auth-otp:${input.flow}:${reservation.scope}:${reservation.hash}:${bucket}`,
      user_id: null,
      kind: 'test',
      transport: 'support',
      to_email: supportEmail,
      reply_to: null,
      subject: 'OTP request rate-limit reservation',
      status: 'skipped',
      metadata: { purpose: input.flow, rateLimitScope: reservation.scope },
    })

    if (error?.code === '23505') return false
    if (error) throw new Error('Could not reserve an OTP request.')
  }

  return true
}

export async function requestAuthOtp(input: RequestOtpInput): Promise<RequestOtpResult> {
  const config = getEmailConfig()
  if (!isTransportConfigured('support')) return 'unavailable'

  if (!(await reserveRateLimit(input, config.supportEmail))) return 'rate_limited'

  const admin = createAdminClient()
  const generated =
    input.flow === 'signup' && input.password
      ? await admin.auth.admin.generateLink({
          type: 'signup',
          email: input.email,
          password: input.password,
          options: { data: { first_name: input.firstName ?? '', last_name: input.lastName ?? '' } },
        })
      : input.flow === 'signup'
        ? await admin.auth.admin.generateLink({ type: 'magiclink', email: input.email })
        : await admin.auth.admin.generateLink({ type: 'recovery', email: input.email })

  // Keep signup and recovery responses indistinguishable for registered and unknown addresses.
  if (generated.error) return 'sent'

  const code = generated.data.properties?.email_otp
  if (!code) return 'sent'

  const kind = input.flow === 'signup' ? 'signup_verification' : 'password_recovery'
  const rendered = renderEmail(kind, { firstName: input.firstName ?? '', code }, config)
  const delivery = await sendEmail({
    transport: 'support',
    to: input.email,
    replyTo: config.supportEmail,
    subject: rendered.subject,
    html: rendered.html,
    text: rendered.text,
  })

  if (!delivery.ok) {
    console.error('[v0] Auth OTP email delivery failed', delivery.error)
  }

  return 'sent'
}
