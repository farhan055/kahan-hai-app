import { getSupabaseConfig } from '@/lib/supabase/config'

type SupabaseAuthSettings = {
  external?: Record<string, boolean>
}

export async function isGoogleAuthEnabled(): Promise<boolean> {
  try {
    const { url, key } = getSupabaseConfig()
    const response = await fetch(`${url}/auth/v1/settings`, {
      headers: { apikey: key },
      next: { revalidate: 60 },
    })

    if (!response.ok) return false

    const settings = (await response.json()) as SupabaseAuthSettings
    return settings.external?.google === true
  } catch (error) {
    console.error('[v0] Could not read Supabase auth providers', error)
    return false
  }
}
