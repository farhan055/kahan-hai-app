import { NextRequest, NextResponse } from 'next/server'
import { sendWelcomeOnce } from '@/lib/email/send'
import { createClient } from '@/lib/supabase/server'

function isRecoverySession(accessToken?: string) {
  if (!accessToken) return false

  try {
    const payload = JSON.parse(Buffer.from(accessToken.split('.')[1], 'base64url').toString('utf8'))
    return Array.isArray(payload.amr) && payload.amr.some((entry: { method?: string }) => entry.method === 'recovery')
  } catch {
    return false
  }
}

export async function GET(request: NextRequest) {
  const { searchParams, origin } = request.nextUrl
  const code = searchParams.get('code')
  const type = searchParams.get('type')
  const nextParam = searchParams.get('next')
  const next = nextParam && nextParam.startsWith('/') && !nextParam.startsWith('//') ? nextParam : '/home'

  if (code) {
    const supabase = await createClient()
    const { data, error } = await supabase.auth.exchangeCodeForSession(code)

    if (!error) {
      if (type === 'recovery' || isRecoverySession(data.session?.access_token)) {
        return NextResponse.redirect(`${origin}/auth/reset-password`)
      }

      const user = data.session?.user
      if (user?.email) {
        try {
          const metadata = (user.user_metadata ?? {}) as { first_name?: unknown }
          await sendWelcomeOnce({
            userId: user.id,
            email: user.email,
            firstName: typeof metadata.first_name === 'string' ? metadata.first_name : '',
          })
        } catch (welcomeError) {
          console.error('[v0] Welcome email failed after confirmation', welcomeError)
        }
      }

      return NextResponse.redirect(`${origin}${next}`)
    }
  }

  return NextResponse.redirect(`${origin}/auth/error`)
}
