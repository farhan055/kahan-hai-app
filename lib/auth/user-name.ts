import type { SupabaseClient } from '@supabase/supabase-js'

export function cleanFirstName(value: unknown): string {
  if (typeof value !== 'string') return ''
  return value.trim().replace(/\s+/g, ' ').slice(0, 60)
}

export function firstNameFromMetadata(metadata: unknown): string {
  const record = (metadata ?? {}) as { first_name?: unknown }
  return cleanFirstName(record.first_name)
}

/** Profile first name wins over sign-up metadata because users can edit it in Settings. */
export async function resolveUserFirstName(
  client: SupabaseClient,
  userId: string,
  fallback: unknown = '',
): Promise<string> {
  try {
    const { data } = await client.from('profiles').select('first_name').eq('id', userId).maybeSingle()
    const profileName = cleanFirstName((data as { first_name?: unknown } | null)?.first_name)
    if (profileName) return profileName
  } catch {
    // Fall back to the supplied name when the profile lookup is unavailable.
  }
  return cleanFirstName(fallback)
}
