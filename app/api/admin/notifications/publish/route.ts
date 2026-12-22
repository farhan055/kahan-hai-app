import { NextResponse } from 'next/server'
import { z } from 'zod'
import { requireAdmin } from '@/lib/admin/auth'
import { publishNotification } from '@/lib/email/send'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

const publishSchema = z.object({
  documentType: z.enum(['privacy_policy', 'terms_of_service', 'announcement']),
  version: z
    .string()
    .trim()
    .min(1, 'Version is required.')
    .max(30, 'Version must be 30 characters or fewer.')
    .regex(/^[A-Za-z0-9._-]+$/, 'Version can use letters, numbers, dots, dashes and underscores.'),
  title: z.string().trim().min(3, 'Title must be at least 3 characters.').max(140, 'Title must be 140 characters or fewer.'),
  summary: z.string().trim().min(10, 'Summary must be at least 10 characters.').max(1200, 'Summary must be 1200 characters or fewer.'),
  changes: z.array(z.string().trim().min(3).max(300)).max(12).default([]),
  changeLevel: z.enum(['routine', 'material']).default('routine'),
  effectiveDate: z.string().trim().regex(/^\d{4}-\d{2}-\d{2}$/, 'Effective date must use YYYY-MM-DD.'),
  body: z.string().trim().max(4000, 'Body must be 4000 characters or fewer.').optional().default(''),
  ctaLabel: z.string().trim().max(40, 'Button label must be 40 characters or fewer.').optional().default(''),
  ctaUrl: z
    .string()
    .trim()
    .max(500, 'Button link is too long.')
    .refine((value) => value === '' || value.startsWith('/') || /^https?:\/\//i.test(value), {
      message: 'Button link must start with / or http(s)://.',
    })
    .optional()
    .default(''),
})

export async function POST(request: Request) {
  const admin = await requireAdmin()
  if (!admin) return NextResponse.json({ ok: false, error: 'Not authorized.' }, { status: 403 })

  let body: unknown
  try {
    body = await request.json()
  } catch {
    return NextResponse.json({ ok: false, error: 'Invalid request.' }, { status: 400 })
  }

  const parsed = publishSchema.safeParse(body)
  if (!parsed.success) {
    const issue = parsed.error.issues[0]
    return NextResponse.json({ ok: false, error: issue?.message ?? 'Please check the form and try again.' }, { status: 400 })
  }

  const data = parsed.data
  const effective = new Date(`${data.effectiveDate}T00:00:00Z`)
  if (Number.isNaN(effective.getTime())) {
    return NextResponse.json({ ok: false, error: 'Enter a real effective date.' }, { status: 400 })
  }

  const isAnnouncement = data.documentType === 'announcement'
  const changes = data.changes.filter(Boolean)
  if (!isAnnouncement && changes.length === 0) {
    return NextResponse.json({ ok: false, error: 'Add at least one line describing what changed.' }, { status: 400 })
  }

  const result = await publishNotification({
    documentType: data.documentType,
    version: data.version,
    title: data.title,
    summary: data.summary,
    changes,
    changeLevel: data.changeLevel,
    effectiveDate: data.effectiveDate,
    body: isAnnouncement ? data.body : undefined,
    ctaLabel: isAnnouncement ? data.ctaLabel : undefined,
    ctaUrl: isAnnouncement ? data.ctaUrl : undefined,
    publishedBy: admin.id,
  })

  if (!result.ok) {
    const alreadyExists = result.error.toLowerCase().includes('already published')
    return NextResponse.json({ ok: false, error: result.error }, { status: alreadyExists ? 409 : 500 })
  }

  return NextResponse.json(result)
}
