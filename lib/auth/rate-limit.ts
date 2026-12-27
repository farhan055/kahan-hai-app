import { createAdminClient } from '@/lib/email/send'
import type { EmailKind } from '@/lib/email/types'

type CountInput = {
  kind: EmailKind
  sinceIso: string
  requestIpHash?: string
  toEmail?: string
}

function scopedQuery(input: CountInput) {
  const admin = createAdminClient()
  let query = admin.from('email_logs').select('created_at').eq('kind', input.kind).gte('created_at', input.sinceIso)

  if (input.requestIpHash) query = query.contains('metadata', { requestIpHash: input.requestIpHash })
  if (input.toEmail) query = query.eq('to_email', input.toEmail.toLowerCase())
  return query
}

// Counts recent auth emails from the append-only email_logs table, which doubles
// as the rate-limit ledger because every attempt (sent or failed) is recorded there.
export async function countRecentAuthEmails(input: CountInput): Promise<number> {
  const admin = createAdminClient()
  let query = admin
    .from('email_logs')
    .select('id', { count: 'exact', head: true })
    .eq('kind', input.kind)
    .gte('created_at', input.sinceIso)

  if (input.requestIpHash) query = query.contains('metadata', { requestIpHash: input.requestIpHash })
  if (input.toEmail) query = query.eq('to_email', input.toEmail.toLowerCase())

  const { count, error } = await query
  if (error) {
    console.error('[v0] Rate-limit lookup failed', input.kind, error.message)
    return 0
  }
  return count ?? 0
}

export async function latestRecentAuthEmailAt(input: CountInput): Promise<string | null> {
  const { data, error } = await scopedQuery(input).order('created_at', { ascending: false }).limit(1)
  if (error) {
    console.error('[v0] Rate-limit latest lookup failed', input.kind, error.message)
    return null
  }
  const rows = (data ?? []) as Array<{ created_at: string }>
  return rows[0]?.created_at ?? null
}

export async function oldestRecentAuthEmailAt(input: CountInput): Promise<string | null> {
  const { data, error } = await scopedQuery(input).order('created_at', { ascending: true }).limit(1)
  if (error) {
    console.error('[v0] Rate-limit oldest lookup failed', input.kind, error.message)
    return null
  }
  const rows = (data ?? []) as Array<{ created_at: string }>
  return rows[0]?.created_at ?? null
}
