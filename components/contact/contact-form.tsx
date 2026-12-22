'use client'

import { useState, type FormEvent } from 'react'
import Link from 'next/link'
import { Check, CheckCircle2, Copy, Loader2, Send } from 'lucide-react'
import { Button, buttonVariants } from '@/components/ui/button'
import { Field, FormMessage } from '@/components/ui/field'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { cn } from '@/lib/utils'

const CATEGORY_OPTIONS = [
  { value: 'general', label: 'General question', hint: 'How something works' },
  { value: 'bug', label: 'Bug report', hint: 'Something is broken' },
  { value: 'feedback', label: 'Feedback', hint: 'Ideas and suggestions' },
  { value: 'account', label: 'Account & data', hint: 'Sign-in, sync, backups' },
] as const

type Category = (typeof CATEGORY_OPTIONS)[number]['value']
type FieldName = 'name' | 'email' | 'subject' | 'message'

const FIELD_IDS: Record<FieldName, string> = {
  name: 'contact-name',
  email: 'contact-email',
  subject: 'contact-subject',
  message: 'contact-message',
}

const FIELD_ORDER: FieldName[] = ['name', 'email', 'subject', 'message']
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
const MAX_MESSAGE = 4000

type ContactResult = {
  referenceId: string
  supportEmail: string
  supportNotified: boolean
  acknowledgementSent: boolean
}

type ContactFormProps = {
  defaultName: string
  defaultEmail: string
  supportEmail: string
}

function isFieldName(value: unknown): value is FieldName {
  return typeof value === 'string' && (FIELD_ORDER as string[]).includes(value)
}

export function ContactForm({ defaultName, defaultEmail, supportEmail }: ContactFormProps) {
  const [name, setName] = useState(defaultName)
  const [email, setEmail] = useState(defaultEmail)
  const [subject, setSubject] = useState('')
  const [category, setCategory] = useState<Category>('general')
  const [message, setMessage] = useState('')
  const [website, setWebsite] = useState('')
  const [startedAt, setStartedAt] = useState(() => Date.now())
  const [touched, setTouched] = useState<Partial<Record<FieldName, boolean>>>({})
  const [submitted, setSubmitted] = useState(false)
  const [fieldErrors, setFieldErrors] = useState<Partial<Record<FieldName, string>>>({})
  const [formError, setFormError] = useState<string | null>(null)
  const [pending, setPending] = useState(false)
  const [result, setResult] = useState<ContactResult | null>(null)
  const [copied, setCopied] = useState(false)

  function validate(): Partial<Record<FieldName, string>> {
    const next: Partial<Record<FieldName, string>> = {}
    const cleanName = name.trim()
    const cleanEmail = email.trim()
    const cleanSubject = subject.trim()
    const cleanMessage = message.trim()

    if (!cleanName) next.name = 'Please enter your name.'
    else if (cleanName.length < 2) next.name = 'Name must be at least 2 characters.'
    else if (cleanName.length > 80) next.name = 'Name must be 80 characters or fewer.'

    if (!cleanEmail) next.email = 'Email address is required.'
    else if (!EMAIL_PATTERN.test(cleanEmail)) next.email = 'Enter a valid email address, like you@example.com.'

    if (!cleanSubject) next.subject = 'Add a short subject.'
    else if (cleanSubject.length < 3) next.subject = 'Subject must be at least 3 characters.'
    else if (cleanSubject.length > 120) next.subject = 'Subject must be 120 characters or fewer.'

    if (!cleanMessage) next.message = 'Tell us what happened or what you need.'
    else if (cleanMessage.length < 20) next.message = 'Tell us a little more — at least 20 characters.'
    else if (cleanMessage.length > MAX_MESSAGE) next.message = `Message must be ${MAX_MESSAGE} characters or fewer.`

    return next
  }

  const liveErrors = validate()

  function shownError(field: FieldName) {
    if (fieldErrors[field]) return fieldErrors[field]
    return submitted || touched[field] ? liveErrors[field] : undefined
  }

  function markTouched(field: FieldName) {
    setTouched((current) => (current[field] ? current : { ...current, [field]: true }))
    setFieldErrors((current) => {
      if (!current[field]) return current
      const next = { ...current }
      delete next[field]
      return next
    })
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (pending) return

    setSubmitted(true)
    setFormError(null)

    const nextErrors = validate()
    const firstInvalid = FIELD_ORDER.find((field) => nextErrors[field])
    if (firstInvalid) {
      const target = document.getElementById(FIELD_IDS[firstInvalid])
      window.requestAnimationFrame(() => target?.focus())
      return
    }

    setPending(true)
    try {
      const response = await fetch('/api/contact', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: name.trim(),
          email: email.trim(),
          subject: subject.trim(),
          category,
          message: message.trim(),
          website,
          startedAt,
        }),
      })

      const data = (await response.json().catch(() => null)) as
        | {
            ok?: boolean
            error?: string
            field?: string
            referenceId?: string
            supportEmail?: string
            supportNotified?: boolean
            acknowledgementSent?: boolean
          }
        | null

      if (!response.ok || !data?.ok || !data.referenceId) {
        const errorMessage = data?.error ?? 'We could not send your message right now. Please try again.'
        if (isFieldName(data?.field)) {
          const field = data.field
          setFieldErrors((current) => ({ ...current, [field]: errorMessage }))
          const target = document.getElementById(FIELD_IDS[field])
          window.requestAnimationFrame(() => target?.focus())
        } else {
          setFormError(errorMessage)
        }
        setPending(false)
        return
      }

      setResult({
        referenceId: data.referenceId,
        supportEmail: data.supportEmail ?? supportEmail,
        supportNotified: Boolean(data.supportNotified),
        acknowledgementSent: Boolean(data.acknowledgementSent),
      })
      setPending(false)
    } catch {
      setFormError('Could not reach the server. Check your connection and try again.')
      setPending(false)
    }
  }

  function handleReset() {
    setSubject('')
    setMessage('')
    setCategory('general')
    setWebsite('')
    setTouched({})
    setSubmitted(false)
    setFieldErrors({})
    setFormError(null)
    setResult(null)
    setCopied(false)
    setStartedAt(Date.now())
  }

  async function handleCopy() {
    if (!result?.referenceId) return
    try {
      await navigator.clipboard.writeText(result.referenceId)
      setCopied(true)
      window.setTimeout(() => setCopied(false), 2000)
    } catch {
      setCopied(false)
    }
  }

  if (result) {
    return (
      <div role="status" aria-live="polite" className="flex flex-col gap-4">
        <span className="grid size-12 place-items-center rounded-2xl bg-secondary text-primary">
          <CheckCircle2 className="size-6" aria-hidden />
        </span>
        <div>
          <h3 className="text-xl font-extrabold tracking-tight text-foreground">Message received</h3>
          <p className="mt-1 text-sm leading-relaxed text-muted-foreground">
            Thanks, {name.trim().split(' ')[0] || 'friend'}. Your message is saved under this reference ID:
          </p>
        </div>

        <div className="flex items-center justify-between gap-3 rounded-2xl border border-primary/20 bg-secondary px-4 py-3">
          <code className="font-mono text-base font-bold tracking-wide text-primary-deep sm:text-lg">
            {result.referenceId}
          </code>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => void handleCopy()}
            className="h-9 shrink-0 rounded-xl border-primary/20 bg-card px-3 text-xs font-bold text-primary hover:bg-card"
          >
            {copied ? <Check className="size-3.5" aria-hidden /> : <Copy className="size-3.5" aria-hidden />}
            {copied ? 'Copied' : 'Copy'}
            <span className="sr-only"> reference ID</span>
          </Button>
        </div>

        <ul className="flex flex-col gap-2 text-sm leading-relaxed text-muted-foreground">
          <li className="flex items-start gap-2">
            <span aria-hidden className="mt-2 size-1.5 shrink-0 rounded-full bg-primary" />
            <span>
              {result.acknowledgementSent
                ? `A confirmation email is on its way to ${email.trim()}.`
                : `We couldn't send a confirmation email right now, but your message is saved. Keep this reference ID for follow-up.`}
            </span>
          </li>
          <li className="flex items-start gap-2">
            <span aria-hidden className="mt-2 size-1.5 shrink-0 rounded-full bg-primary" />
            <span>
              {result.supportNotified
                ? 'Our support team has been notified and will reply by email, usually within 1–2 business days.'
                : 'Our support inbox notification is delayed, but your message is safely stored and will still be reviewed.'}
            </span>
          </li>
          <li className="flex items-start gap-2">
            <span aria-hidden className="mt-2 size-1.5 shrink-0 rounded-full bg-primary" />
            <span>
              Need to add something? Reply to the confirmation email or write to{' '}
              <a href={`mailto:${result.supportEmail}`} className="font-bold text-primary hover:underline">
                {result.supportEmail}
              </a>{' '}
              and mention your reference ID.
            </span>
          </li>
        </ul>

        <div className="mt-1 flex flex-col gap-2 sm:flex-row">
          <Button
            type="button"
            variant="outline"
            onClick={handleReset}
            className="h-11 flex-1 rounded-2xl border-border bg-card font-bold text-foreground hover:bg-muted"
          >
            Send another message
          </Button>
          <Link href="/home" className={cn(buttonVariants(), 'h-11 flex-1 rounded-2xl font-bold')}>
            Back to home
          </Link>
        </div>
      </div>
    )
  }

  return (
    <form onSubmit={handleSubmit} noValidate className="flex flex-col gap-4">
      {formError ? <FormMessage tone="error">{formError}</FormMessage> : null}

      <div className="sr-only" aria-hidden="true">
        <label htmlFor="contact-website">Leave this field empty</label>
        <input
          id="contact-website"
          name="website"
          type="text"
          tabIndex={-1}
          autoComplete="off"
          value={website}
          onChange={(event) => setWebsite(event.target.value)}
        />
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <Field id="contact-name" label="Your name" required error={shownError('name')}>
          <Input
            id="contact-name"
            autoComplete="name"
            placeholder="Ali Raza"
            value={name}
            required
            onChange={(event) => {
              setName(event.target.value)
              setFormError(null)
            }}
            onBlur={() => markTouched('name')}
            aria-invalid={Boolean(shownError('name'))}
            aria-describedby={shownError('name') ? 'contact-name-error' : undefined}
          />
        </Field>

        <Field id="contact-email" label="Email address" required error={shownError('email')}>
          <Input
            id="contact-email"
            type="email"
            inputMode="email"
            autoComplete="email"
            placeholder="you@example.com"
            value={email}
            required
            onChange={(event) => {
              setEmail(event.target.value)
              setFormError(null)
            }}
            onBlur={() => markTouched('email')}
            aria-invalid={Boolean(shownError('email'))}
            aria-describedby={shownError('email') ? 'contact-email-error' : undefined}
          />
        </Field>
      </div>

      <fieldset>
        <legend className="text-sm font-bold text-foreground">What is this about?</legend>
        <div className="mt-2 grid grid-cols-1 gap-2 sm:grid-cols-2">
          {CATEGORY_OPTIONS.map((option) => {
            const selected = category === option.value
            return (
              <label
                key={option.value}
                className={cn(
                  'flex cursor-pointer items-start gap-2.5 rounded-2xl border px-3.5 py-3 transition-colors focus-within:ring-4 focus-within:ring-primary/15',
                  selected ? 'border-primary/50 bg-secondary' : 'border-border bg-card hover:bg-muted',
                )}
              >
                <input
                  type="radio"
                  name="contact-category"
                  value={option.value}
                  checked={selected}
                  onChange={() => setCategory(option.value)}
                  className="mt-1 size-4 shrink-0 accent-primary"
                />
                <span className="min-w-0">
                  <span className="block text-sm font-bold text-foreground">{option.label}</span>
                  <span className="block text-xs leading-relaxed text-muted-foreground">{option.hint}</span>
                </span>
              </label>
            )
          })}
        </div>
      </fieldset>

      <Field id="contact-subject" label="Subject" required error={shownError('subject')}>
        <Input
          id="contact-subject"
          placeholder="Short summary of your question"
          value={subject}
          maxLength={120}
          required
          onChange={(event) => {
            setSubject(event.target.value)
            setFormError(null)
          }}
          onBlur={() => markTouched('subject')}
          aria-invalid={Boolean(shownError('subject'))}
          aria-describedby={shownError('subject') ? 'contact-subject-error' : undefined}
        />
      </Field>

      <Field
        id="contact-message"
        label="Message"
        required
        error={shownError('message')}
        hint={`${message.length}/${MAX_MESSAGE} characters`}
      >
        <Textarea
          id="contact-message"
          rows={6}
          placeholder="Tell us what happened, what you expected, and which device or browser you're using."
          value={message}
          maxLength={MAX_MESSAGE}
          required
          onChange={(event) => {
            setMessage(event.target.value)
            setFormError(null)
          }}
          onBlur={() => markTouched('message')}
          aria-invalid={Boolean(shownError('message'))}
          aria-describedby={shownError('message') ? 'contact-message-error' : 'contact-message-hint'}
          className="min-h-36"
        />
      </Field>

      <Button type="submit" disabled={pending} className="h-12 w-full rounded-2xl text-[15px] font-bold">
        {pending ? (
          <>
            <Loader2 className="size-4 animate-spin" aria-hidden />
            Sending message…
          </>
        ) : (
          <>
            <Send className="size-4" aria-hidden />
            Send message
          </>
        )}
      </Button>

      <p className="text-xs leading-relaxed text-muted-foreground">
        By sending this message you agree to our{' '}
        <Link href="/terms-of-service" className="font-bold text-primary hover:underline">
          Terms of Service
        </Link>{' '}
        and{' '}
        <Link href="/privacy-policy" className="font-bold text-primary hover:underline">
          Privacy Policy
        </Link>
        .
      </p>
    </form>
  )
}
