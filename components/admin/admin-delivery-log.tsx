'use client'

import { useEffect, useMemo, useState, type ReactNode } from 'react'
import useSWR, { useSWRConfig } from 'swr'
import {
  AlertTriangle,
  ChevronLeft,
  ChevronRight,
  Clock3,
  Loader2,
  MailCheck,
  RefreshCw,
  ScrollText,
  Search,
  Trash2,
  X,
} from 'lucide-react'
import { AdminPageHeader } from '@/components/admin/admin-page-header'
import { DeliveryLogList } from '@/components/admin/delivery-log/delivery-log-list'
import { LogDetailsDialog } from '@/components/admin/delivery-log/log-details-dialog'
import { Button } from '@/components/ui/button'
import { ConfirmDialog } from '@/components/ui/confirm-dialog'
import { FormMessage } from '@/components/ui/field'
import { Input } from '@/components/ui/input'
import { Select } from '@/components/ui/select'
import { KIND_LABELS, formatDate } from '@/lib/admin/present'
import { processQueueBatches } from '@/lib/admin/queue-client'
import {
  DEFAULT_DELIVERY_PAGE_SIZE,
  DELIVERY_PAGE_SIZES,
  type AdminLogRow,
  type DeliveryLogDateRange,
  type DeliveryLogFilters,
  type DeliveryLogListResponse,
  type DeliveryPageSize,
  type DeliveryStatusFilter,
} from '@/lib/admin/types'
import { cn } from '@/lib/utils'

type ToneMessage = { tone: 'success' | 'error' | 'info'; text: string } | null

const STATUS_FILTERS: Array<{ value: DeliveryStatusFilter; label: string }> = [
  { value: 'all', label: 'All' },
  { value: 'pending', label: 'Pending' },
  { value: 'sent', label: 'Sent' },
  { value: 'failed', label: 'Failed' },
]

type Selection =
  | { mode: 'ids'; ids: Set<string> }
  | { mode: 'matching'; filters: DeliveryLogFilters; total: number }

type DeleteIntent =
  | { type: 'single'; log: AdminLogRow }
  | { type: 'selected' }
  | { type: 'matching' }

type AdminDeliveryLogProps = {
  initialData: DeliveryLogListResponse
}

function buildDeliveryLogUrl(filters: DeliveryLogFilters, page: number, pageSize: number): string {
  const params = new URLSearchParams()
  if (filters.search) params.set('search', filters.search)
  if (filters.status !== 'all') params.set('status', filters.status)
  if (filters.kind !== 'all') params.set('kind', filters.kind)
  if (filters.from) params.set('from', filters.from)
  if (filters.to) params.set('to', filters.to)
  params.set('page', String(page))
  params.set('pageSize', String(pageSize))
  return `/api/admin/delivery-log?${params.toString()}`
}

async function fetchDeliveryLogs(url: string): Promise<DeliveryLogListResponse> {
  const response = await fetch(url, { headers: { Accept: 'application/json' }, cache: 'no-store' })
  const payload = (await response.json().catch(() => null)) as
    | (DeliveryLogListResponse & { ok?: boolean; error?: string })
    | null

  if (response.status === 403) {
    throw new Error('Your admin session has expired. Sign in again to manage the delivery log.')
  }
  if (!response.ok || !payload || payload.ok === false) {
    throw new Error(payload?.error ?? 'Could not load the delivery log. Try again.')
  }
  return payload
}

function pluralizeRecords(count: number): string {
  return `${count.toLocaleString('en-GB')} delivery log record${count === 1 ? '' : 's'}`
}

function filterDateLabel(value: string): string {
  return formatDate(`${value}T00:00:00.000Z`)
}

function describeScope(filters: DeliveryLogFilters): string {
  const parts: string[] = []
  if (filters.search) parts.push(`search “${filters.search}”`)
  if (filters.status !== 'all') parts.push(`status “${filters.status}”`)
  if (filters.kind !== 'all') parts.push(`email type “${KIND_LABELS[filters.kind] ?? filters.kind}”`)
  if (filters.from && filters.to) parts.push(`dates ${filterDateLabel(filters.from)} to ${filterDateLabel(filters.to)}`)
  else if (filters.from) parts.push(`dates from ${filterDateLabel(filters.from)}`)
  else if (filters.to) parts.push(`dates up to ${filterDateLabel(filters.to)}`)

  return parts.length > 0 ? `search and filters (${parts.join(', ')})` : 'delivery history with no filters applied'
}

// A from date earlier than every logged email still matches everything, because the filter is a
// range boundary rather than an exact day match. Spell the applied boundary out with years so the
// rows on screen never look like they ignored the selected date.
function describeDateBoundaries(filters: DeliveryLogFilters): string | null {
  if (filters.from && filters.to) {
    return `from ${filterDateLabel(filters.from)} to ${filterDateLabel(filters.to)}`
  }
  if (filters.from) return `on or after ${filterDateLabel(filters.from)}`
  if (filters.to) return `on or before ${filterDateLabel(filters.to)}`
  return null
}

function describeDateFilter(filters: DeliveryLogFilters): string | null {
  const boundaries = describeDateBoundaries(filters)
  return boundaries ? `Showing emails created ${boundaries}` : null
}

// Range bounds are inclusive, so a date that reaches past the logged span legitimately keeps
// every row on screen. Report that explicitly instead of looking like the filter was ignored.
function dateRangeCoversWholeLog(filters: DeliveryLogFilters, logRange: DeliveryLogDateRange): boolean {
  const oldest = logRange.oldest ? Date.parse(logRange.oldest) : Number.NaN
  const newest = logRange.newest ? Date.parse(logRange.newest) : Number.NaN
  if (Number.isNaN(oldest) || Number.isNaN(newest)) return false

  const fromStart = filters.from ? Date.parse(`${filters.from}T00:00:00.000Z`) : null
  const toEnd = filters.to ? Date.parse(`${filters.to}T23:59:59.999Z`) : null
  if (fromStart === null && toEnd === null) return false

  return (fromStart === null || fromStart <= oldest) && (toEnd === null || toEnd >= newest)
}

export function AdminDeliveryLog({ initialData }: AdminDeliveryLogProps) {
  const [searchInput, setSearchInput] = useState('')
  const [appliedSearch, setAppliedSearch] = useState('')
  const [status, setStatus] = useState<DeliveryStatusFilter>('all')
  const [kind, setKind] = useState('all')
  const [from, setFrom] = useState('')
  const [to, setTo] = useState('')
  const [page, setPage] = useState(1)
  const [pageSize, setPageSize] = useState<DeliveryPageSize>(DEFAULT_DELIVERY_PAGE_SIZE)

  const [selection, setSelection] = useState<Selection | null>(null)
  const [deleteIntent, setDeleteIntent] = useState<DeleteIntent | null>(null)
  const [deleteAcknowledged, setDeleteAcknowledged] = useState(false)
  const [deleting, setDeleting] = useState(false)

  const [processing, setProcessing] = useState(false)
  const [processMessage, setProcessMessage] = useState<ToneMessage>(null)
  const [actionMessage, setActionMessage] = useState<ToneMessage>(null)
  const [retryingId, setRetryingId] = useState<string | null>(null)
  const [detailsLogId, setDetailsLogId] = useState<string | null>(null)

  useEffect(() => {
    if (searchInput === appliedSearch) return
    const timer = window.setTimeout(() => setAppliedSearch(searchInput), 350)
    return () => window.clearTimeout(timer)
  }, [searchInput, appliedSearch])

  useEffect(() => {
    setPage(1)
    setSelection(null)
  }, [appliedSearch, status, kind, from, to, pageSize])

  const filters = useMemo<DeliveryLogFilters>(
    () => ({ search: appliedSearch.trim(), status, kind, from, to }),
    [appliedSearch, status, kind, from, to],
  )

  const dateRangeInvalid = Boolean(from && to && from > to)
  const isDefaultView =
    !filters.search &&
    filters.status === 'all' &&
    filters.kind === 'all' &&
    !filters.from &&
    !filters.to &&
    page === 1 &&
    pageSize === DEFAULT_DELIVERY_PAGE_SIZE

  const queryKey = dateRangeInvalid ? null : buildDeliveryLogUrl(filters, page, pageSize)

  const { data, error, isLoading, isValidating, mutate } = useSWR<DeliveryLogListResponse>(
    queryKey,
    fetchDeliveryLogs,
    {
      fallbackData: isDefaultView ? initialData : undefined,
      keepPreviousData: true,
      revalidateOnFocus: true,
      shouldRetryOnError: false,
    },
  )
  const { mutate: mutateAllDeliveryLogs } = useSWRConfig()

  // Deletions and retries change totals for every cached filter/page combination, not just
  // the one on screen, so each cached delivery log query is refreshed together.
  function revalidateDeliveryLog() {
    return mutateAllDeliveryLogs(
      (key) => typeof key === 'string' && key.startsWith('/api/admin/delivery-log'),
      undefined,
      { revalidate: true },
    ).catch(() => null)
  }

  const rows = data?.rows ?? []
  const total = data?.total ?? 0
  const totalPages = data?.totalPages ?? 1
  const counts = data?.counts ?? initialData.counts
  const stats = data?.stats ?? initialData.stats
  const dbKinds = data?.kinds ?? initialData.kinds
  const logRange = data?.range ?? initialData.range
  const logSpan =
    logRange.oldest && logRange.newest
      ? `${formatDate(logRange.oldest)} – ${formatDate(logRange.newest)}`
      : null

  useEffect(() => {
    if (!data) return
    if (page > data.totalPages) setPage(data.totalPages)
  }, [data, page])

  const selectionMode = selection?.mode ?? null
  const selectedIdSet = useMemo<ReadonlySet<string>>(
    () => new Set(selection?.mode === 'ids' ? selection.ids : []),
    [selection],
  )
  const selectedCount = selection ? (selection.mode === 'matching' ? selection.total : selection.ids.size) : 0
  const rowSelected = (row: AdminLogRow) => selectionMode === 'matching' || selectedIdSet.has(row.id)
  const pageAllSelected = rows.length > 0 && rows.every(rowSelected)
  const pageSomeSelected = rows.some(rowSelected) && !pageAllSelected

  const hasActiveFilters = Boolean(searchInput || appliedSearch || status !== 'all' || kind !== 'all' || from || to)
  const hasAppliedFilters = Boolean(appliedSearch || status !== 'all' || kind !== 'all' || from || to)
  const hasDateFilter = Boolean(from || to)
  const dateFilterSummary = describeDateFilter(filters)
  const dateBoundaries = describeDateBoundaries(filters)
  const dateRangeCoversLog = dateRangeCoversWholeLog(filters, logRange)

  const kindOptions = useMemo(() => {
    const options = Object.entries(KIND_LABELS).map(([value, label]) => ({ value, label }))
    const known = new Set(options.map((option) => option.value))
    for (const value of dbKinds) {
      if (!known.has(value)) {
        options.push({ value, label: value })
        known.add(value)
      }
    }
    return options
  }, [dbKinds])

  const summaryCards = [
    { label: 'Pending', value: counts.pending, icon: Clock3, tone: 'default' as const },
    { label: 'Sent', value: counts.sent, icon: MailCheck, tone: 'success' as const },
    {
      label: 'Failed',
      value: counts.failed,
      icon: AlertTriangle,
      tone: counts.failed > 0 ? ('warning' as const) : ('default' as const),
    },
  ]

  function handleClearSearch() {
    setSearchInput('')
    setAppliedSearch('')
    setPage(1)
    setSelection(null)
  }

  function handleClearFilters() {
    setSearchInput('')
    setAppliedSearch('')
    setStatus('all')
    setKind('all')
    setFrom('')
    setTo('')
    setPage(1)
    setSelection(null)
  }

  function handleToggleRow(id: string, checked: boolean) {
    setSelection((current) => {
      // Leaving "all matching" drops back to an explicit selection of the rows on screen.
      if (current?.mode === 'matching') {
        const ids = new Set<string>()
        for (const row of rows) {
          if (row.id !== id) ids.add(row.id)
        }
        if (checked) ids.add(id)
        return ids.size > 0 ? { mode: 'ids', ids } : null
      }

      const ids = new Set(current?.mode === 'ids' ? current.ids : [])
      if (checked) ids.add(id)
      else ids.delete(id)
      return ids.size > 0 ? { mode: 'ids', ids } : null
    })
  }

  function handleTogglePage(checked: boolean) {
    setSelection((current) => {
      if (current?.mode === 'matching') return null

      const ids = new Set(current?.mode === 'ids' ? current.ids : [])
      for (const row of rows) {
        if (checked) ids.add(row.id)
        else ids.delete(row.id)
      }
      return ids.size > 0 ? { mode: 'ids', ids } : null
    })
  }

  function handleSelectAllMatching() {
    if (total === 0) return
    setSelection({ mode: 'matching', filters: { ...filters }, total })
  }

  function openDeleteDialog(intent: DeleteIntent) {
    setActionMessage(null)
    setDeleteAcknowledged(false)
    setDeleteIntent(intent)
  }

  function closeDeleteDialog() {
    if (deleting) return
    setDeleteIntent(null)
    setDeleteAcknowledged(false)
  }

  async function handleProcessQueue() {
    if (processing || stats.pending === 0) return
    setProcessing(true)
    setProcessMessage(null)

    try {
      const result = await processQueueBatches(stats.pending)

      if (result.failure && result.sent === 0 && result.failed === 0) {
        setProcessMessage({ tone: 'error', text: result.failure })
      } else {
        const summary = `Queue processed: ${result.sent} sent, ${result.failed} failed.`
        const extra = result.failure
          ? ` ${result.failure}`
          : result.failed > 0
            ? ' Failed emails stay listed below so you can retry them.'
            : ''
        setProcessMessage({ tone: result.failure || result.failed > 0 ? 'error' : 'success', text: summary + extra })
      }
      await revalidateDeliveryLog()
    } catch {
      setProcessMessage({ tone: 'error', text: 'Could not reach the server while processing the queue.' })
    }

    setProcessing(false)
  }

  async function handleRetry(id: string) {
    if (retryingId) return
    setRetryingId(id)
    setActionMessage(null)

    try {
      const response = await fetch('/api/admin/notifications/retry', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id }),
      })
      const payload = (await response.json().catch(() => null)) as
        | { ok?: boolean; error?: string; status?: string }
        | null

      if (!response.ok || !payload?.ok) {
        setActionMessage({ tone: 'error', text: payload?.error ?? 'The retry failed. Check the error for details.' })
      } else {
        setActionMessage({
          tone: 'success',
          text:
            payload.status === 'already_sent'
              ? 'That email had already been sent.'
              : 'Retry sent successfully.',
        })
      }
      await revalidateDeliveryLog()
    } catch {
      setActionMessage({ tone: 'error', text: 'Could not reach the server while retrying.' })
    }

    setRetryingId(null)
  }

  async function handleConfirmDelete() {
    if (!deleteIntent || deleting) return
    if (deleteIntent.type === 'matching' && !deleteAcknowledged) return
    if (deleteIntent.type === 'selected' && !selection) return

    let body: unknown
    if (deleteIntent.type === 'single') {
      body = { mode: 'ids', ids: [deleteIntent.log.id] }
    } else if (deleteIntent.type === 'selected') {
      if (!selection) return
      body =
        selection.mode === 'matching'
          ? { mode: 'matching', filters: selection.filters }
          : { mode: 'ids', ids: Array.from(selection.ids) }
    } else {
      body = { mode: 'matching', filters: { ...filters } }
    }

    const intent = deleteIntent
    setDeleting(true)
    setActionMessage(null)

    try {
      const response = await fetch('/api/admin/delivery-log', {
        method: 'DELETE',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      })
      const payload = (await response.json().catch(() => null)) as
        | { ok?: boolean; deleted?: number; error?: string }
        | null

      if (!response.ok || !payload?.ok) {
        setActionMessage({
          tone: 'error',
          text: payload?.error ?? 'Could not delete the delivery log records. Try again.',
        })
        setDeleteIntent(null)
        return
      }

      const deleted = payload.deleted ?? 0
      setSelection(null)
      setDeleteIntent(null)
      setDeleteAcknowledged(false)

      if (deleted === 0) {
        setActionMessage({ tone: 'info', text: 'No delivery log records were deleted.' })
      } else if (intent.type === 'single') {
        setActionMessage({ tone: 'success', text: `Deleted the delivery log record for ${intent.log.to_email}.` })
      } else if (intent.type === 'selected') {
        setActionMessage({ tone: 'success', text: `Deleted ${pluralizeRecords(deleted)}.` })
      } else {
        setActionMessage({ tone: 'success', text: `Deleted ${pluralizeRecords(deleted)} matching your filters.` })
      }

      const remainingTotal = Math.max(0, total - deleted)
      const lastPage = Math.max(1, Math.ceil(remainingTotal / pageSize))
      if (intent.type === 'matching' && page !== 1) {
        setPage(1)
      } else if (page > lastPage) {
        setPage(lastPage)
      }
      await revalidateDeliveryLog()
    } catch {
      setActionMessage({ tone: 'error', text: 'Could not reach the server while deleting. Try again.' })
      setDeleteIntent(null)
    } finally {
      setDeleting(false)
    }
  }

  const startIndex = total === 0 ? 0 : (page - 1) * pageSize + 1
  const endIndex = Math.min(total, page * pageSize)
  const displayedPage = Math.min(page, totalPages)

  let confirmTitle = ''
  let confirmLabel = 'Delete'
  let confirmDescription: ReactNode = ''
  let requireAcknowledgement = false
  let confirmDisabled = false

  if (deleteIntent?.type === 'single') {
    confirmTitle = 'Delete this delivery log record?'
    confirmLabel = 'Delete record'
    confirmDescription = (
      <>
        This permanently deletes the delivery log record for{' '}
        <span className="break-all font-bold text-foreground">{deleteIntent.log.to_email}</span> with the subject{' '}
        <span className="break-words font-bold text-foreground">“{deleteIntent.log.subject}”</span>. The email itself is
        not resent, cancelled or modified.
      </>
    )
  } else if (deleteIntent?.type === 'selected' && selection) {
    const count = selection.mode === 'matching' ? selection.total : selection.ids.size
    confirmTitle = `Delete ${pluralizeRecords(count)}?`
    confirmLabel = 'Delete selected'
    confirmDescription = `This permanently removes the selected ${
      count === 1 ? 'delivery log record' : 'delivery log records'
    }. Emails, user accounts, campaigns and templates are not affected.`
  } else if (deleteIntent?.type === 'matching') {
    requireAcknowledgement = true
    confirmTitle = 'Delete all matching delivery log records?'
    confirmLabel = 'Delete all matching'
    confirmDisabled = !deleteAcknowledged
    confirmDescription = (
      <>
        This permanently deletes {pluralizeRecords(total)} matching your current {describeScope(filters)}. It cannot be
        undone, and no emails are resent, cancelled or modified. User accounts, email campaigns, email templates and
        uploaded content are not affected.
      </>
    )
  }

  return (
    <div className="fade-up flex flex-col gap-6">
      <AdminPageHeader
        eyebrow="Delivery log"
        icon={<ScrollText className="size-3.5" aria-hidden />}
        title="Email delivery log"
        description="Every email the app has queued, sent or failed to send. Retry a failed email safely at any time — already-sent messages are never duplicated."
        actions={
          <Button
            type="button"
            onClick={() => void handleProcessQueue()}
            disabled={processing || stats.pending === 0}
            className="h-11 rounded-xl px-4 font-bold"
          >
            {processing ? (
              <>
                <Loader2 className="size-4 animate-spin" aria-hidden />
                Processing…
              </>
            ) : (
              <>
                <RefreshCw className="size-4" aria-hidden />
                Process pending queue
              </>
            )}
          </Button>
        }
      />

      <dl className="grid grid-cols-3 gap-3 sm:gap-4">
        {summaryCards.map((card) => {
          const Icon = card.icon
          return (
            <div key={card.label} className="rounded-2xl border border-border bg-card p-4 shadow-soft sm:p-5">
              <dt className="flex items-center gap-1.5 text-[11px] font-extrabold uppercase tracking-[0.1em] text-muted-foreground">
                <Icon
                  className={cn('size-3.5 shrink-0', card.tone === 'warning' ? 'text-destructive' : 'text-primary')}
                  aria-hidden
                />
                {card.label}
              </dt>
              <dd
                className={cn(
                  'mt-1.5 text-2xl font-extrabold tabular-nums tracking-tight sm:text-3xl',
                  card.tone === 'warning' && 'text-destructive',
                  card.tone === 'success' && 'text-primary',
                )}
              >
                {card.value.toLocaleString('en-GB')}
              </dd>
            </div>
          )
        })}
      </dl>

      {processMessage ? <FormMessage tone={processMessage.tone}>{processMessage.text}</FormMessage> : null}
      {actionMessage ? <FormMessage tone={actionMessage.tone}>{actionMessage.text}</FormMessage> : null}

      <section
        aria-labelledby="delivery-history"
        aria-busy={isValidating}
        className="rounded-3xl border border-border bg-card p-5 shadow-card sm:p-6"
      >
        <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
          <div>
            <h2 id="delivery-history" className="text-lg font-extrabold tracking-tight text-foreground">
              Delivery history
            </h2>
            <p className="mt-0.5 flex items-center gap-1.5 text-sm text-muted-foreground">
              Search, filter and review every email the app has logged.
              {isValidating ? (
                <>
                  <Loader2 className="size-3.5 animate-spin" aria-hidden />
                  <span className="sr-only">Refreshing results</span>
                </>
              ) : null}
            </p>
          </div>

          <Button
            type="button"
            variant="outline"
            onClick={() => openDeleteDialog({ type: 'matching' })}
            disabled={!data || total === 0 || dateRangeInvalid || deleting}
            title="Delete all delivery log records matching the current search and filters"
            className="h-9 shrink-0 rounded-xl border-destructive/30 bg-card px-3 text-xs font-bold text-destructive hover:bg-destructive/10 disabled:opacity-50"
          >
            <Trash2 className="size-3.5" aria-hidden />
            Delete all matching
          </Button>
        </div>

        <div className="mt-5">
          <label htmlFor="delivery-search" className="sr-only">
            Search delivery history
          </label>
          <div className="relative">
            <Search
              className="pointer-events-none absolute start-3.5 top-1/2 size-4 -translate-y-1/2 text-muted-foreground"
              aria-hidden
            />
            <Input
              id="delivery-search"
              type="search"
              value={searchInput}
              onChange={(event) => setSearchInput(event.target.value)}
              placeholder="Search by recipient email, subject, email type or delivery ID..."
              autoComplete="off"
              spellCheck={false}
              enterKeyHint="search"
              className="h-11 rounded-xl ps-10 pe-11 text-sm [&::-webkit-search-cancel-button]:appearance-none [&::-webkit-search-decoration]:appearance-none"
            />
            {searchInput ? (
              <button
                type="button"
                onClick={handleClearSearch}
                aria-label="Clear search"
                className="absolute end-2 top-1/2 grid size-8 -translate-y-1/2 place-items-center rounded-lg text-muted-foreground transition-colors hover:bg-muted hover:text-foreground focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-primary/20"
              >
                <X className="size-4" aria-hidden />
              </button>
            ) : null}
          </div>
        </div>

        <div className="mt-4 flex flex-col gap-3">
          <div role="group" aria-label="Filter by delivery status" className="flex flex-wrap gap-1.5">
            {STATUS_FILTERS.map((option) => {
              const active = status === option.value
              const count = counts[option.value]
              return (
                <button
                  key={option.value}
                  type="button"
                  aria-pressed={active}
                  onClick={() => setStatus(option.value)}
                  className={cn(
                    'inline-flex h-9 items-center gap-1.5 rounded-xl px-3 text-[13px] font-bold transition-colors',
                    active ? 'bg-secondary text-primary' : 'text-muted-foreground hover:bg-muted hover:text-foreground',
                  )}
                >
                  {option.label}
                  <span className={cn('rounded-full px-1.5 text-[11px] tabular-nums', active ? 'bg-card' : 'bg-muted')}>
                    {count.toLocaleString('en-GB')}
                  </span>
                </button>
              )
            })}
          </div>

          <div className="flex flex-wrap items-end gap-2">
            <div className="flex w-full flex-col gap-1 sm:w-48">
              <label
                htmlFor="delivery-kind"
                className="text-[11px] font-extrabold uppercase tracking-[0.1em] text-muted-foreground"
              >
                Email type
              </label>
              <Select
                id="delivery-kind"
                value={kind}
                onChange={(event) => setKind(event.target.value)}
                className="h-10 rounded-xl pl-3 text-[13px] font-semibold"
              >
                <option value="all">All types</option>
                {kindOptions.map((option) => (
                  <option key={option.value} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </Select>
            </div>

            <div className="flex w-[calc(50%-0.25rem)] flex-col gap-1 sm:w-40">
              <label
                htmlFor="delivery-from"
                className="text-[11px] font-extrabold uppercase tracking-[0.1em] text-muted-foreground"
              >
                From date
              </label>
              <Input
                id="delivery-from"
                type="date"
                value={from}
                max={to || undefined}
                onChange={(event) => setFrom(event.target.value)}
                className="h-10 rounded-xl px-3 text-[13px]"
              />
            </div>

            <div className="flex w-[calc(50%-0.25rem)] flex-col gap-1 sm:w-40">
              <label
                htmlFor="delivery-to"
                className="text-[11px] font-extrabold uppercase tracking-[0.1em] text-muted-foreground"
              >
                To date
              </label>
              <Input
                id="delivery-to"
                type="date"
                value={to}
                min={from || undefined}
                onChange={(event) => setTo(event.target.value)}
                className="h-10 rounded-xl px-3 text-[13px]"
              />
            </div>

            {hasActiveFilters ? (
              <Button
                type="button"
                variant="outline"
                onClick={handleClearFilters}
                className="h-10 rounded-xl border-border bg-card px-3 text-[13px] font-bold text-foreground hover:bg-muted"
              >
                Clear filters
              </Button>
            ) : null}
          </div>

          <p className="text-xs leading-relaxed text-muted-foreground" aria-live="polite">
            {dateFilterSummary ? (
              <>
                <span className="font-bold text-foreground">{dateFilterSummary} (UTC)</span>
                {logSpan ? ` · Emails in the log are dated ${logSpan} (UTC).` : '.'}
                {dateRangeCoversLog
                  ? ' Every logged email falls inside this range, so all of them are listed.'
                  : null}
              </>
            ) : logSpan ? (
              `All dates · emails in the log are dated ${logSpan} (UTC).`
            ) : (
              'All dates (UTC).'
            )}
          </p>
        </div>

        {selection && selectedCount > 0 ? (
          <div className="mt-4 flex flex-col gap-2 rounded-2xl border border-primary/20 bg-secondary/70 px-3.5 py-3 sm:flex-row sm:items-center sm:justify-between">
            <p className="text-[13px] font-bold text-primary-deep" role="status">
              {selection.mode === 'matching'
                ? `All ${pluralizeRecords(selectedCount)} matching your filters are selected`
                : `${selectedCount.toLocaleString('en-GB')} selected`}
            </p>
            <div className="flex flex-wrap items-center gap-2">
              {selection.mode === 'ids' && pageAllSelected && total > rows.length ? (
                <button
                  type="button"
                  onClick={handleSelectAllMatching}
                  className="rounded-lg px-2 py-1 text-[13px] font-bold text-primary underline-offset-2 hover:underline"
                >
                  Select all {total.toLocaleString('en-GB')} matching records
                </button>
              ) : null}

              <Button
                type="button"
                variant="outline"
                onClick={() => openDeleteDialog({ type: 'selected' })}
                disabled={deleting}
                className="h-9 rounded-xl border-destructive/30 bg-card px-3 text-xs font-bold text-destructive hover:bg-destructive/10"
              >
                <Trash2 className="size-3.5" aria-hidden />
                Delete selected
              </Button>
              <button
                type="button"
                onClick={() => setSelection(null)}
                className="rounded-lg px-2 py-1 text-[13px] font-bold text-muted-foreground hover:text-foreground"
              >
                Clear selection
              </button>
            </div>
          </div>
        ) : null}

        {dateRangeInvalid ? (
          <p
            role="alert"
            className="mt-5 rounded-2xl border border-dashed border-destructive/40 bg-destructive/5 px-4 py-8 text-center text-sm text-destructive"
          >
            The start date is after the end date. Adjust the date range to see matching delivery records.
          </p>
        ) : isLoading ? (
          <div
            role="status"
            className="mt-5 flex items-center justify-center gap-2 rounded-2xl border border-dashed border-border bg-muted/50 px-4 py-10 text-sm text-muted-foreground"
          >
            <Loader2 className="size-4 animate-spin" aria-hidden />
            Loading delivery history…
          </div>
        ) : error && !data ? (
          <div className="mt-5 rounded-2xl border border-dashed border-destructive/40 bg-destructive/5 px-4 py-8 text-center">
            <p className="text-sm text-destructive" role="alert">
              {error instanceof Error ? error.message : 'Could not load the delivery log. Try again.'}
            </p>
            <Button
              type="button"
              variant="outline"
              onClick={() => void mutate()}
              className="mt-3 h-9 rounded-xl border-border bg-card px-3 text-xs font-bold text-foreground hover:bg-muted"
            >
              <RefreshCw className="size-3.5" aria-hidden />
              Try again
            </Button>
          </div>
        ) : (
          <>
            {error ? (
              <FormMessage tone="error" className="mt-4">
                {error instanceof Error ? error.message : 'Could not refresh the delivery log.'}{' '}
                <button
                  type="button"
                  onClick={() => void mutate()}
                  className="font-bold underline underline-offset-2"
                >
                  Try again
                </button>
              </FormMessage>
            ) : null}

            {rows.length === 0 ? (
              <div className="mt-5 rounded-2xl border border-dashed border-border bg-muted/50 px-4 py-10 text-center">
                {counts.all === 0 && !hasAppliedFilters ? (
                  <p className="text-sm text-muted-foreground">
                    No emails have been logged yet. Send a test email or publish an update to get started.
                  </p>
                ) : (
                  <>
                    <span className="mx-auto grid size-11 place-items-center rounded-2xl bg-card text-muted-foreground shadow-soft">
                      <Search className="size-5" aria-hidden />
                    </span>
                    <p className="mt-3 text-sm font-bold text-foreground">No matching delivery records</p>
                    <p className="mx-auto mt-1 max-w-md text-sm leading-relaxed text-muted-foreground">
                      {hasDateFilter && dateBoundaries ? (
                        <>
                          No emails were created {dateBoundaries} (UTC)
                          {logSpan ? ` — emails in the log are dated ${logSpan} (UTC).` : '.'}
                        </>
                      ) : (
                        'Try a different recipient email, subject, email type or delivery ID, or adjust your filters.'
                      )}
                    </p>
                    <Button
                      type="button"
                      variant="outline"
                      onClick={handleClearFilters}
                      className="mt-4 h-9 rounded-xl border-border bg-card px-3 text-xs font-bold text-foreground hover:bg-muted"
                    >
                      Clear search and filters
                    </Button>
                  </>
                )}
              </div>
            ) : (
              <DeliveryLogList
                logs={rows}
                selectedIds={selectedIdSet}
                selectionMode={selectionMode}
                pageAllSelected={pageAllSelected}
                pageSomeSelected={pageSomeSelected}
                disabled={deleting}
                retryingId={retryingId}
                onTogglePage={handleTogglePage}
                onToggleRow={handleToggleRow}
                onRetry={(id) => void handleRetry(id)}
                onViewDetails={setDetailsLogId}
                onDelete={(log) => openDeleteDialog({ type: 'single', log })}
              />
            )}

            <div className="mt-5 flex flex-col gap-3 border-t border-border pt-4 sm:flex-row sm:items-center sm:justify-between">
              <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
                <p className="text-[13px] text-muted-foreground" aria-live="polite">
                  {total === 0
                    ? 'No matching records'
                    : `Showing ${startIndex.toLocaleString('en-GB')}–${endIndex.toLocaleString('en-GB')} of ${total.toLocaleString('en-GB')} matching record${total === 1 ? '' : 's'}`}
                </p>
                <div className="flex items-center gap-2">
                  <label
                    htmlFor="delivery-page-size"
                    className="text-[11px] font-extrabold uppercase tracking-[0.1em] text-muted-foreground"
                  >
                    Rows
                  </label>
                  <Select
                    id="delivery-page-size"
                    value={String(pageSize)}
                    onChange={(event) => setPageSize(Number(event.target.value) as DeliveryPageSize)}
                    className="h-9 w-20 rounded-xl pl-3 pr-7 text-[13px] font-semibold"
                  >
                    {DELIVERY_PAGE_SIZES.map((size) => (
                      <option key={size} value={size}>
                        {size}
                      </option>
                    ))}
                  </Select>
                </div>
              </div>

              <div className="flex items-center justify-between gap-2 sm:justify-end">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => setPage(Math.max(1, displayedPage - 1))}
                  disabled={displayedPage <= 1 || deleting}
                  className="h-9 rounded-xl border-border bg-card px-3 text-xs font-bold text-foreground hover:bg-muted disabled:opacity-50"
                >
                  <ChevronLeft className="size-4" aria-hidden />
                  Previous
                </Button>
                <p className="whitespace-nowrap text-[13px] font-semibold text-muted-foreground">
                  Page {displayedPage} of {totalPages}
                </p>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => setPage(Math.min(totalPages, displayedPage + 1))}
                  disabled={displayedPage >= totalPages || deleting}
                  className="h-9 rounded-xl border-border bg-card px-3 text-xs font-bold text-foreground hover:bg-muted disabled:opacity-50"
                >
                  Next
                  <ChevronRight className="size-4" aria-hidden />
                </Button>
              </div>
            </div>
          </>
        )}
      </section>

      <LogDetailsDialog logId={detailsLogId} onClose={() => setDetailsLogId(null)} />

      <ConfirmDialog
        open={deleteIntent !== null}
        title={confirmTitle}
        description={confirmDescription}
        confirmLabel={confirmLabel}
        pending={deleting}
        confirmDisabled={confirmDisabled}
        onConfirm={() => void handleConfirmDelete()}
        onCancel={closeDeleteDialog}
      >
        {requireAcknowledgement ? (
          <label className="mt-4 flex items-start gap-2.5 rounded-2xl border border-destructive/20 bg-destructive/5 px-3.5 py-3 text-[13px] font-semibold leading-snug text-foreground">
            <input
              type="checkbox"
              checked={deleteAcknowledged}
              disabled={deleting}
              onChange={(event) => setDeleteAcknowledged(event.target.checked)}
              className="mt-0.5 size-[18px] shrink-0 cursor-pointer rounded border-input accent-destructive outline-none focus-visible:ring-4 focus-visible:ring-destructive/20"
            />
            <span>I understand this permanently deletes {pluralizeRecords(total)} matching my current search and filters.</span>
          </label>
        ) : null}
      </ConfirmDialog>
    </div>
  )
}
