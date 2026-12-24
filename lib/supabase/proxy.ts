import { createServerClient } from '@supabase/ssr'
import { NextResponse, type NextRequest } from 'next/server'
import { USER_SESSION_COOKIE, userSessionCookieOptions, verifyUserSessionToken } from '@/lib/auth/session-policy'
import { getSupabaseConfig } from './config'

const PROTECTED_APP_PREFIXES = [
  '/home',
  '/categories',
  '/favourites',
  '/notifications',
  '/recent',
  '/rooms',
  '/search',
  '/settings',
]

function isProtectedAppPath(pathname: string): boolean {
  return PROTECTED_APP_PREFIXES.some((prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`))
}

// The login route verifies the fresh Supabase session itself; clearing it here would reject every login.
const SESSION_START_PATH = '/api/auth/session/start'

export async function updateSession(request: NextRequest) {
  if (request.nextUrl.pathname === SESSION_START_PATH) {
    return NextResponse.next({ request })
  }

  const { url, key } = getSupabaseConfig()
  let supabaseResponse = NextResponse.next({ request })

  const supabase = createServerClient(url, key, {
    cookieOptions: { secure: process.env.NODE_ENV === 'production' },
    cookies: {
      getAll() {
        return request.cookies.getAll()
      },
      setAll(cookiesToSet) {
        cookiesToSet.forEach(({ name, value }) => request.cookies.set(name, value))
        supabaseResponse = NextResponse.next({ request })
        cookiesToSet.forEach(({ name, value, options }) => supabaseResponse.cookies.set(name, value, options))
      },
    },
  })

  // Keeps the auth cookies fresh; must run between client creation and response.
  const {
    data: { user },
  } = await supabase.auth.getUser()
  const sessionToken = request.cookies.get(USER_SESSION_COOKIE)?.value

  if (user && !verifyUserSessionToken(sessionToken, user.id)) {
    // Logins are capped at one hour and tied to this browser session. A Supabase refresh cookie can
    // outlive that, so end the Supabase session too or it would silently sign the user back in.
    try {
      await supabase.auth.signOut({ scope: 'local' })
    } catch (error) {
      console.error('[v0] Could not clear stale Supabase session', error)
    }
    supabaseResponse.cookies.set(USER_SESSION_COOKIE, '', userSessionCookieOptions(0))

    if (isProtectedAppPath(request.nextUrl.pathname)) {
      const loginUrl = request.nextUrl.clone()
      loginUrl.pathname = '/auth/login'
      loginUrl.search = ''
      loginUrl.searchParams.set('expired', '1')
      loginUrl.searchParams.set('next', `${request.nextUrl.pathname}${request.nextUrl.search}`)

      const redirectResponse = NextResponse.redirect(loginUrl)
      supabaseResponse.cookies.getAll().forEach((cookie) => redirectResponse.cookies.set(cookie))
      return redirectResponse
    }
    return supabaseResponse
  }

  if (!user && sessionToken) {
    supabaseResponse.cookies.set(USER_SESSION_COOKIE, '', userSessionCookieOptions(0))
  }

  return supabaseResponse
}
