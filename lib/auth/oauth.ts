import type { User } from '@supabase/supabase-js'
import { createClient } from '@/lib/supabase/server'

function cleanName(value: unknown, max = 80) {
  if (typeof value !== 'string') return ''
  return value.trim().replace(/\s+/g, ' ').slice(0, max)
}

export type ResolvedNames = {
  firstName: string
  lastName: string
}

export function resolveNamesFromMetadata(metadata: Record<string, unknown> | undefined): ResolvedNames {
  const source = metadata ?? {}
  const given = cleanName(source.first_name) || cleanName(source.given_name)
  const family = cleanName(source.last_name) || cleanName(source.family_name)
  const full = cleanName(source.full_name) || cleanName(source.name)
  const parts = full.split(' ').filter(Boolean)

  return {
    firstName: given || parts[0] || '',
    lastName: family || parts.slice(1).join(' '),
  }
}

export async function ensureProfileNames(user: User): Promise<ResolvedNames> {
  const metadata = (user.user_metadata ?? {}) as Record<string, unknown>
  const names = resolveNamesFromMetadata(metadata)
  const needsMetadata = (!cleanName(metadata.first_name) && names.firstName) || (!cleanName(metadata.last_name) && names.lastName)

  try {
    const supabase = await createClient()

    if (needsMetadata) {
      const { error } = await supabase.auth.updateUser({
        data: {
          ...(cleanName(metadata.first_name) ? {} : { first_name: names.firstName }),
          ...(cleanName(metadata.last_name) ? {} : { last_name: names.lastName }),
        },
      })
      if (error) console.error('[v0] Could not store OAuth display name', error.message)
    }

    const { data: profile, error: readError } = await supabase
      .from('profiles')
      .select('first_name, last_name')
      .eq('id', user.id)
      .maybeSingle()

    if (readError) {
      console.error('[v0] Could not read profile after OAuth sign-in', readError.message)
      return names
    }

    if (!profile) {
      if (names.firstName || names.lastName) {
        const { error } = await supabase
          .from('profiles')
          .upsert({ id: user.id, first_name: names.firstName, last_name: names.lastName }, { onConflict: 'id' })
        if (error) console.error('[v0] Could not create profile after OAuth sign-in', error.message)
      }
      return names
    }

    const updates: { first_name?: string; last_name?: string } = {}
    if (!cleanName(profile.first_name) && names.firstName) updates.first_name = names.firstName
    if (!cleanName(profile.last_name) && names.lastName) updates.last_name = names.lastName

    if (Object.keys(updates).length > 0) {
      const { error } = await supabase.from('profiles').update(updates).eq('id', user.id)
      if (error) console.error('[v0] Could not update profile names after OAuth sign-in', error.message)
    }
  } catch (error) {
    console.error('[v0] Profile name sync failed after OAuth sign-in', error)
  }

  return names
}
