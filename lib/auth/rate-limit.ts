import { createAdminClient } from '@/lib/email/send'
import type { EmailKind } from '@/lib/email/types'

type CountInput = {
  kind: EmailKind
  sinceIso: string
  requestIpHash?: string
  toEmail?: string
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
