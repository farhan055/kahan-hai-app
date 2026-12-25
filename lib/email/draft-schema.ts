import { z } from 'zod'

export const notificationDraftSchema = z.object({
  documentType: z.enum(['privacy_policy', 'terms_of_service', 'announcement']),
  sender: z.enum(['noreply', 'support', 'team']).optional(),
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

export type NotificationDraft = z.infer<typeof notificationDraftSchema>

/** Draft validation shared by the publish workflow and the admin test-copy email. */
export const publishDraftSchema = notificationDraftSchema.superRefine((data, ctx) => {
  if (data.documentType !== 'announcement' && data.changes.filter(Boolean).length === 0) {
    ctx.addIssue({
      code: 'custom',
      path: ['changes'],
      message: 'Add at least one line describing what changed.',
    })
  }

  const effective = new Date(`${data.effectiveDate}T00:00:00Z`)
  if (Number.isNaN(effective.getTime())) {
    ctx.addIssue({
      code: 'custom',
      path: ['effectiveDate'],
      message: 'Enter a real effective date.',
    })
  }
})
