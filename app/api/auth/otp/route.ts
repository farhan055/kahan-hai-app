import { NextRequest, NextResponse } from 'next/server'
import { isValidEmail, passwordProblem } from '@/lib/auth/messages'
import { requestAuthOtp } from '@/lib/auth/otp'

const MAX_NAME_LENGTH = 80
const MAX_PASSWORD_LENGTH = 128

export async function POST(request: NextRequest) {
  let body: unknown
  try {
    body = await request.json()
  } catch {
    return NextResponse.json({ error: 'Invalid request.' }, { status: 400 })
  }

  if (!body || typeof body !== 'object') {
    return NextResponse.json({ error: 'Invalid request.' }, { status: 400 })
  }

  const payload = body as Record<string, unknown>
  const flow = payload.flow
  const email = typeof payload.email === 'string' ? payload.email.trim().toLowerCase() : ''
  const resend = payload.resend === true
  const firstName = typeof payload.firstName === 'string' ? payload.firstName.trim() : ''
  const lastName = typeof payload.lastName === 'string' ? payload.lastName.trim() : ''
  const password = typeof payload.password === 'string' ? payload.password : ''

  if ((flow !== 'signup' && flow !== 'recovery') || !isValidEmail(email) || email.length > 254) {
    return NextResponse.json({ error: 'Enter a valid email address.' }, { status: 400 })
  }

  if (flow === 'signup') {
    if (firstName.length > MAX_NAME_LENGTH || lastName.length > MAX_NAME_LENGTH) {
      return NextResponse.json({ error: 'Names must be 80 characters or fewer.' }, { status: 400 })
    }
    if (!resend && (password.length > MAX_PASSWORD_LENGTH || passwordProblem(password))) {
      return NextResponse.json({ error: 'Choose a password with at least 8 characters, uppercase, lowercase and a number.' }, { status: 400 })
    }
  }

  try {
    const forwardedFor = request.headers.get('x-forwarded-for')
    const ipAddress = forwardedFor?.split(',').at(-1)?.trim() || request.headers.get('x-real-ip') || 'unknown'
    const result = await requestAuthOtp({
      email,
      flow,
      ipAddress,
      ...(flow === 'signup' && !resend ? { firstName, lastName, password } : {}),
    })

    if (result === 'unavailable') {
      return NextResponse.json(
        { error: 'Email verification is temporarily unavailable. Please try again later.' },
        { status: 503 },
      )
    }
    if (result === 'rate_limited') {
      return NextResponse.json({ error: 'Too many requests. Please wait before trying again.' }, { status: 429 })
    }

    return NextResponse.json({ ok: true }, { status: 202 })
  } catch (error) {
    console.error('[v0] Auth OTP request failed', error instanceof Error ? error.message : 'Unknown error')
    return NextResponse.json({ error: 'Email verification is temporarily unavailable. Please try again later.' }, { status: 503 })
  }
}
