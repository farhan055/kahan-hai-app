import nodemailer, { type Transporter } from 'nodemailer'
import { getTransportEmail, isTransportConfigured } from './config'
import type { TransportName } from './types'

export type SendResult = { ok: true; messageId: string } | { ok: false; error: string }

type OutgoingEmail = {
  transport: TransportName
  to: string
  replyTo?: string
  subject: string
  html: string
  text: string
}

const TRANSPORT_LABELS: Record<TransportName, string> = {
  noreply: 'No-reply (NOREPLY_EMAIL / NOREPLY_APP_PASSWORD)',
  support: 'Support (SUPPORT_EMAIL / SUPPORT_APP_PASSWORD)',
  team: 'Team Kahan Hai? (TEAM_EMAIL / TEAM_APP_PASSWORD)',
}

const fromNames: Record<TransportName, string> = {
  noreply: 'Kahan Hai? Team',
  support: 'Kahan Hai? Support',
  team: 'Team Kahan Hai?',
}

const transporters = new Map<TransportName, Transporter>()

function getPassword(transport: TransportName): string {
  if (transport === 'noreply') return process.env.NOREPLY_APP_PASSWORD?.trim() ?? ''
  if (transport === 'team') return process.env.TEAM_APP_PASSWORD?.trim() ?? ''
  return process.env.SUPPORT_APP_PASSWORD?.trim() ?? ''
}

function getTransporter(transport: TransportName): Transporter {
  const cached = transporters.get(transport)
  if (cached) return cached

  const transporter = nodemailer.createTransport({
    host: 'smtp.gmail.com',
    port: 465,
    secure: true,
    auth: {
      user: getTransportEmail(transport),
      pass: getPassword(transport),
    },
    pool: true,
    maxConnections: 2,
    connectionTimeout: 15_000,
    greetingTimeout: 10_000,
    socketTimeout: 25_000,
  })

  transporters.set(transport, transporter)
  return transporter
}

function cleanError(error: unknown): string {
  const raw = error instanceof Error ? error.message : String(error ?? 'Unknown email error')
  return raw.replace(/\s+/g, ' ').trim().slice(0, 500) || 'Unknown email error'
}

export function describeTransportMissing(transport: TransportName): string {
  return `${TRANSPORT_LABELS[transport]} is not configured.`
}

export async function sendEmail({ transport, to, replyTo, subject, html, text }: OutgoingEmail): Promise<SendResult> {
  if (!isTransportConfigured(transport)) {
    return { ok: false, error: describeTransportMissing(transport) }
  }

  const fromEmail = getTransportEmail(transport)
  const from = `"${fromNames[transport]}" <${fromEmail}>`

  try {
    const info = await getTransporter(transport).sendMail({
      from,
      to,
      replyTo: replyTo || undefined,
      subject,
      html,
      text,
      headers: {
        'X-Auto-Response-Suppress': 'OOF, AutoReply',
      },
    })

    return { ok: true, messageId: info.messageId ?? '' }
  } catch (error) {
    return { ok: false, error: cleanError(error) }
  }
}
