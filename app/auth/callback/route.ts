import { NextRequest, NextResponse } from 'next/server'
import { GUEST_COOKIE } from '@/lib/auth/guest'
import { ensureProfileNames } from '@/lib/auth/oauth'
import { AUTH_NEXT_COOKIE, safeNextPath } from '@/lib/auth/redirect-url'
import { USER_SESSION_COOKIE, createUserSessionToken, userSessionCookieOptions } from '@/lib/auth/session-policy'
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

function clearGuestCookie(response: NextResponse) {
  const cookieOptions = {
    maxAge: 0,
    path: '/',
    sameSite: 'lax' as const,
    secure: process.env.NODE_ENV === 'production',
  }
  response.cookies.set(GUEST_COOKIE, '', cookieOptions)
  response.cookies.set(AUTH_NEXT_COOKIE, '', cookieOptions)
  return response
}

function nextPathFromRequest(request: NextRequest) {
  const saved = request.cookies.get(AUTH_NEXT_COOKIE)?.value
  if (saved) {
    try {
      const safeSaved = safeNextPath(decodeURIComponent(saved))
      if (safeSaved) return safeSaved
    } catch {
      // Ignore malformed cookies and fall back to the query parameter.
    }
  }
  return safeNextPath(request.nextUrl.searchParams.get('next')) ?? '/home'
}

export async function GET(request: NextRequest) {
  const { searchParams, origin } = request.nextUrl
  const code = searchParams.get('code')
  const type = searchParams.get('type')
  const oauthError = searchParams.get('error')
  const errorCode = searchParams.get('error_code')
  const next = nextPathFromRequest(request)

  if (oauthError || errorCode) {
    if (type) return NextResponse.redirect(`${origin}/auth/error`)
    const reason = oauthError === 'access_denied' ? 'google_denied' : 'google'
    return NextResponse.redirect(`${origin}/auth/error?reason=${reason}`)
  }

  if (!code) {
    return NextResponse.redirect(`${origin}/auth/error${type ? '' : '?reason=google'}`)
  }

  const supabase = await createClient()
  const { data, error } = await supabase.auth.exchangeCodeForSession(code)

  if (error) {
    console.error('[v0] Auth code exchange failed', error.message)
    if (type) return NextResponse.redirect(`${origin}/auth/error`)
    const message = `${error.code ?? ''} ${error.message ?? ''}`.toLowerCase()
    const reason = message.includes('already') || message.includes('exists') ? 'google_exists' : 'google'
    return NextResponse.redirect(`${origin}/auth/error?reason=${reason}`)
  }

  if (type === 'recovery' || isRecoverySession(data.session?.access_token)) {
    return NextResponse.redirect(`${origin}/auth/reset-password`)
  }

  const user = data.session?.user
  let firstName = ''

  if (user) {
    const names = await ensureProfileNames(user)
    firstName = names.firstName

    if (user.email) {
      try {
        await sendWelcomeOnce({ userId: user.id, email: user.email, firstName })
      } catch (welcomeError) {
        console.error('[v0] Welcome email failed after confirmation', welcomeError)
      }
    }
  }

  const response = clearGuestCookie(NextResponse.redirect(`${origin}${next}`))
  if (user) {
    const sessionToken = createUserSessionToken(user.id)
    if (sessionToken) response.cookies.set(USER_SESSION_COOKIE, sessionToken, userSessionCookieOptions())
  }
  return response
}
