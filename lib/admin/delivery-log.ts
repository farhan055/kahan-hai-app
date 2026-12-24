import { z } from 'zod'
import { createAdminClient } from '@/lib/email/send'
import { KIND_LABELS } from './present'
import {
  DEFAULT_DELIVERY_PAGE_SIZE,
  DELIVERY_PAGE_SIZES,
  type AdminLogRow,
  type DeliveryLogFilters,
  type DeliveryLogListResponse,
} from './types'

export const MAX_DELIVERY_SEARCH_LENGTH = 200
export const MAX_DELIVERY_PAGE = 100000
export const MAX_DELETE_IDS = 1000

const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i
const DATE_ONLY_PATTERN = /^\d{4}-\d{2}-\d{2}$/

function isValidDateOnly(value: string): boolean {
  if (!DATE_ONLY_PATTERN.test(value)) return false
  const parsed = new Date(`${value}T00:00:00.000Z`)
  return !Number.isNaN(parsed.getTime()) && parsed.toISOString().slice(0, 10) === value
}

const dateOnlySchema = z.string().trim().refine(isValidDateOnly, 'Use a valid date in YYYY-MM-DD format.')

export const deliveryLogFiltersSchema = z
  .object({
    search: z
      .string()
      .trim()
      .max(MAX_DELIVERY_SEARCH_LENGTH, `Search is limited to ${MAX_DELIVERY_SEARCH_LENGTH} characters.`)
      .optional()
      .default(''),
    status: z.enum(['all', 'pending', 'sent', 'failed']).optional().default('all'),
    kind: z
      .string()
      .trim()
      .max(64)
      .regex(/^(all|[a-z][a-z0-9_]*)$/, 'Unknown email type.')
      .optional()
      .default('all'),
    from: z.union([z.literal(''), dateOnlySchema]).optional().default(''),
    to: z.union([z.literal(''), dateOnlySchema]).optional().default(''),
  })
  .superRefine((value, ctx) => {
    if (value.from && value.to && value.from > value.to) {
      ctx.addIssue({
        code: 'custom',
        path: ['from'],
        message: 'The start date must be on or before the end date.',
      })
    }
  })

const pageSchema = z.number().int().min(1).max(MAX_DELIVERY_PAGE)
const pageSizeSchema = z
  .number()
  .int()
  .refine((value) => (DELIVERY_PAGE_SIZES as readonly number[]).includes(value), {
    message: 'Choose 20, 50 or 100 records per page.',
  })

export type DeliveryLogQuery = {
  filters: DeliveryLogFilters
  page: number
  pageSize: number
}

function parsePageNumber(raw: string | null, fallback: number): number {
  if (raw === null || raw === '') return fallback
  if (!/^\d{1,6}$/.test(raw)) return Number.NaN
  return Number(raw)
}

export function parseDeliveryLogQuery(
  searchParams: URLSearchParams,
): { ok: true; data: DeliveryLogQuery } | { ok: false; error: string } {
  const filters = deliveryLogFiltersSchema.safeParse({
    search: searchParams.get('search') ?? undefined,
    status: searchParams.get('status') ?? undefined,
    kind: searchParams.get('kind') ?? undefined,
    from: searchParams.get('from') ?? undefined,
    to: searchParams.get('to') ?? undefined,
  })
  if (!filters.success) return { ok: false, error: filters.error.issues[0]?.message ?? 'Invalid delivery log filters.' }

  const page = pageSchema.safeParse(parsePageNumber(searchParams.get('page'), 1))
  if (!page.success) return { ok: false, error: 'Page must be a whole number between 1 and 100000.' }

  const pageSize = pageSizeSchema.safeParse(
    parsePageNumber(searchParams.get('pageSize'), DEFAULT_DELIVERY_PAGE_SIZE),
  )
  if (!pageSize.success) return { ok: false, error: pageSize.error.issues[0]?.message ?? 'Invalid page size.' }

  return { ok: true, data: { filters: filters.data, page: page.data, pageSize: pageSize.data } }
}

const deleteIdsSchema = z.object({
  mode: z.literal('ids'),
  ids: z
    .array(z.string().regex(UUID_PATTERN, 'Invalid delivery log ID.'))
    .min(1, 'Select at least one delivery log record.')
    .max(MAX_DELETE_IDS, 'Too many records are selected for one deletion.'),
})

const deleteMatchingSchema = z.object({
  mode: z.literal('matching'),
  filters: z.unknown(),
})

export type DeleteDeliveryLogsRequest =
  | { mode: 'ids'; ids: string[] }
  | { mode: 'matching'; filters: DeliveryLogFilters }

export function parseDeleteDeliveryLogsBody(
  body: unknown,
): { ok: true; data: DeleteDeliveryLogsRequest } | { ok: false; error: string } {
  if (!body || typeof body !== 'object') return { ok: false, error: 'Invalid deletion request.' }

  const mode = (body as { mode?: unknown }).mode
  if (mode === 'ids') {
    const parsedIds = deleteIdsSchema.safeParse(body)
    if (!parsedIds.success) {
      return { ok: false, error: parsedIds.error.issues[0]?.message ?? 'Invalid delivery log selection.' }
    }
    return { ok: true, data: { mode: 'ids', ids: Array.from(new Set(parsedIds.data.ids)) } }
  }

  if (mode === 'matching') {
    const parsedMatching = deleteMatchingSchema.safeParse(body)
    if (!parsedMatching.success) return { ok: false, error: 'Invalid deletion request.' }
    const parsedFilters = deliveryLogFiltersSchema.safeParse(parsedMatching.data.filters)
    if (!parsedFilters.success) {
      return { ok: false, error: parsedFilters.error.issues[0]?.message ?? 'Invalid delivery log filters.' }
    }
    return { ok: true, data: { mode: 'matching', filters: parsedFilters.data } }
  }

  return { ok: false, error: 'Invalid deletion request.' }
}

function normalizeKindText(value: string): string {
  return value.toLowerCase().replace(/[_-]+/g, ' ').replace(/\s+/g, ' ').trim()
}

/** Maps free-text email type searches such as "auto ack" to the stored kind values. */
export function matchingKindsForSearch(search: string): string[] {
  const query = normalizeKindText(search)
  if (query.length < 2) return []
  return Object.entries(KIND_LABELS)
    .filter(([kind, label]) => normalizeKindText(kind).includes(query) || normalizeKindText(label).includes(query))
    .map(([kind]) => kind)
}

function startOfUtcDay(date: string): string {
  return new Date(`${date}T00:00:00.000Z`).toISOString()
}

function endOfUtcDayExclusive(date: string): string {
  const start = new Date(`${date}T00:00:00.000Z`)
  start.setUTCDate(start.getUTCDate() + 1)
  return start.toISOString()
}

function rpcFilterParams(filters: DeliveryLogFilters) {
  const searchKinds = matchingKindsForSearch(filters.search)
  return {
    p_search: filters.search || null,
    p_search_kinds: searchKinds.length > 0 ? searchKinds : null,
    p_status: filters.status === 'all' ? null : filters.status,
    p_kind: filters.kind === 'all' ? null : filters.kind,
    p_date_from: filters.from ? startOfUtcDay(filters.from) : null,
    p_date_to: filters.to ? endOfUtcDayExclusive(filters.to) : null,
  }
}

function toCount(value: unknown): number {
  return typeof value === 'number' && Number.isFinite(value) ? value : 0
}

export async function listDeliveryLogs(query: DeliveryLogQuery): Promise<DeliveryLogListResponse> {
  const admin = createAdminClient()
  const { data, error } = await admin.rpc('admin_list_email_logs', {
    ...rpcFilterParams(query.filters),
    p_limit: query.pageSize,
    p_offset: (query.page - 1) * query.pageSize,
  })

  if (error) throw new Error(error.message)

  const payload = (data ?? {}) as Record<string, unknown>
  const rows = Array.isArray(payload.rows) ? (payload.rows as AdminLogRow[]) : []
  const counts = (payload.counts ?? {}) as Record<string, unknown>
  const stats = (payload.stats ?? {}) as Record<string, unknown>
  const kinds = Array.isArray(payload.kinds)
    ? (payload.kinds as unknown[]).filter((kind): kind is string => typeof kind === 'string')
    : []
  const range = (payload.range ?? {}) as Record<string, unknown>
  const total = toCount(payload.total)

  return {
    rows,
    total,
    page: query.page,
    pageSize: query.pageSize,
    totalPages: Math.max(1, Math.ceil(total / query.pageSize)),
    counts: {
      all: toCount(counts.all),
      pending: toCount(counts.pending),
      sent: toCount(counts.sent),
      failed: toCount(counts.failed),
    },
    stats: {
      pending: toCount(stats.pending),
      sent: toCount(stats.sent),
      failed: toCount(stats.failed),
    },
    kinds,
    range: {
      oldest: typeof range.oldest === 'string' ? range.oldest : null,
      newest: typeof range.newest === 'string' ? range.newest : null,
    },
  }
}

export async function deleteDeliveryLogsByIds(ids: string[]): Promise<number> {
  const admin = createAdminClient()
  const { data, error } = await admin.rpc('admin_delete_email_logs_by_ids', {
    p_ids: Array.from(new Set(ids)),
  })
  if (error) throw new Error(error.message)
  return toCount(data)
}

export async function deleteDeliveryLogsMatching(filters: DeliveryLogFilters): Promise<number> {
  const admin = createAdminClient()
  const { data, error } = await admin.rpc('admin_delete_email_logs_matching', rpcFilterParams(filters))
  if (error) throw new Error(error.message)
  return toCount(data)
}
