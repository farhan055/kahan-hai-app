import type { EmailConfig, TransportName } from './types'

const FALLBACK_NOREPLY = 'kahanhai.noreply@gmail.com'
const FALLBACK_SUPPORT = 'kahanhai.support@gmail.com'
const FALLBACK_TEAM = 'team.kahanhai@gmail.com'

function resolveAppUrl(): string {
  const candidates = [
    process.env.APP_URL,
    process.env.VERCEL_PROJECT_PRODUCTION_URL ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}` : '',
    process.env.VERCEL_URL ? `https://${process.env.VERCEL_URL}` : '',
    process.env.NODE_ENV === 'production' ? '' : 'http://localhost:3000',
  ]

  for (const candidate of candidates) {
    const value = candidate?.trim()
    if (!value) continue
    try {
      const url = new URL(value)
      if (url.protocol === 'http:' || url.protocol === 'https:') return url.origin
    } catch {
      // Try the next candidate.
    }
  }

  return 'http://localhost:3000'
}

export function getAppUrl(): string {
  return resolveAppUrl()
}

export function getNoreplyEmail(): string {
  return process.env.NOREPLY_EMAIL?.trim() || FALLBACK_NOREPLY
}

export function getSupportEmail(): string {
  return process.env.SUPPORT_EMAIL?.trim() || FALLBACK_SUPPORT
}

export function getTeamEmail(): string {
  return process.env.TEAM_EMAIL?.trim() || FALLBACK_TEAM
}

export function isTransportConfigured(transport: TransportName): boolean {
  if (transport === 'noreply') {
    return Boolean(process.env.NOREPLY_EMAIL?.trim() && process.env.NOREPLY_APP_PASSWORD?.trim())
  }
  if (transport === 'team') {
    // The team address has a fixed default, so only its Gmail app password has to be set.
    return Boolean(process.env.TEAM_APP_PASSWORD?.trim())
  }
  return Boolean(process.env.SUPPORT_EMAIL?.trim() && process.env.SUPPORT_APP_PASSWORD?.trim())
}

export function getEmailConfig(): EmailConfig {
  return {
    appUrl: getAppUrl(),
    noreplyEmail: getNoreplyEmail(),
    supportEmail: getSupportEmail(),
    teamEmail: getTeamEmail(),
    noreplyConfigured: isTransportConfigured('noreply'),
    supportConfigured: isTransportConfigured('support'),
    teamConfigured: isTransportConfigured('team'),
  }
}

export function getAdminEmails(): string[] {
  return (process.env.ADMIN_EMAILS ?? '')
    .split(',')
    .map((entry) => entry.trim().toLowerCase())
    .filter(Boolean)
}

export function getTransportEmail(transport: TransportName): string {
  if (transport === 'noreply') return getNoreplyEmail()
  if (transport === 'team') return getTeamEmail()
  return getSupportEmail()
}
