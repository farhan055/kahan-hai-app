import { NextResponse } from 'next/server'
import { z } from 'zod'
import { createClient } from '@/lib/supabase/server'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

const preferencesSchema = z.object({
  productUpdates: z.boolean(),
  policyUpdates: z.boolean(),
  termsUpdates: z.boolean(),
})

export async function GET() {
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()

  if (!user) return NextResponse.json({ ok: false, error: 'Not signed in.' }, { status: 401 })

  const { data, error } = await supabase
    .from('notification_preferences')
    .select('product_updates, policy_updates, terms_updates, updated_at')
    .eq('user_id', user.id)
    .maybeSingle()

  if (error) {
    console.error('[v0] Failed to load notification preferences', error.message)
    return NextResponse.json({ ok: false, error: 'Could not load your notification preferences.' }, { status: 500 })
  }

  return NextResponse.json({
    ok: true,
    preferences: {
      productUpdates: data?.product_updates ?? true,
      policyUpdates: data?.policy_updates ?? true,
      termsUpdates: data?.terms_updates ?? true,
      updatedAt: data?.updated_at ?? null,
    },
  })
}

export async function PUT(request: Request) {
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()

  if (!user) return NextResponse.json({ ok: false, error: 'Please log in again.' }, { status: 401 })

  let body: unknown
  try {
    body = await request.json()
  } catch {
    return NextResponse.json({ ok: false, error: 'Invalid request.' }, { status: 400 })
  }

  const parsed = preferencesSchema.safeParse(body)
  if (!parsed.success) {
    return NextResponse.json({ ok: false, error: 'Please check your notification choices and try again.' }, { status: 400 })
  }

  const { error } = await supabase.from('notification_preferences').upsert(
    {
      user_id: user.id,
      product_updates: parsed.data.productUpdates,
      policy_updates: parsed.data.policyUpdates,
      terms_updates: parsed.data.termsUpdates,
      updated_at: new Date().toISOString(),
    },
    { onConflict: 'user_id' },
  )

  if (error) {
    console.error('[v0] Failed to save notification preferences', error.message)
    return NextResponse.json({ ok: false, error: 'Could not save your notification preferences. Please try again.' }, { status: 500 })
  }

  return NextResponse.json({ ok: true })
}
