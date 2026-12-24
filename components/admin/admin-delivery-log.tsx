'use client'

import { useMemo, useState } from 'react'
import { useRouter } from 'next/navigation'
import { AlertTriangle, Clock3, Loader2, MailCheck, RefreshCw, ScrollText } from 'lucide-react'
import { AdminPageHeader } from '@/components/admin/admin-page-header'
import { Button } from '@/components/ui/button'
import { FormMessage } from '@/components/ui/field'
import { KIND_LABELS, formatDateTime, statusPillClasses } from '@/lib/admin/present'
import { processQueueBatches } from '@/lib/admin/queue-client'
import type { AdminLogRow, AdminStats } from '@/lib/admin/types'
import { cn } from '@/lib/utils'

type ToneMessage = { tone: 'success' | 'error' | 'info'; text: string } | null
type StatusFilter = 'all' | 'pending' | 'sent' | 'failed'

const FILTERS: Array<{ value: StatusFilter; label: string }> = [
  { value: 'all', label: 'All' },
  { value: 'pending', label: 'Pending' },
  { value: 'sent', label: 'Sent' },
  { value: 'failed', label: 'Failed' },
]

type AdminDeliveryLogProps = {
  logs: AdminLogRow[]
  stats: AdminStats
}

function transportLabel(transport: string): string {
  return transport === 'support' ? 'Support account' : 'No-reply account'
}

export function AdminDeliveryLog({ logs, stats }: AdminDeliveryLogProps) {
  const router = useRouter()
  const [processing, setProcessing] = useState(false)
  const [processMessage, setProcessMessage] = useState<ToneMessage>(null)
  const [retryingId, setRetryingId] = useState<string | null>(null)
  const [logMessage, setLogMessage] = useState<ToneMessage>(null)
  const [filter, setFilter] = useState<StatusFilter>('all')

  const visibleLogs = useMemo(
    () => (filter === 'all' ? logs : logs.filter((log) => log.status === filter)),
    [filter, logs],
  )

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
      router.refresh()
    } catch {
      setProcessMessage({ tone: 'error', text: 'Could not reach the server while processing the queue.' })
    }

    setProcessing(false)
  }

  async function handleRetry(id: string) {
    if (retryingId) return
    setRetryingId(id)
    setLogMessage(null)

    try {
      const response = await fetch('/api/admin/notifications/retry', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id }),
      })
      const data = (await response.json().catch(() => null)) as
        | { ok?: boolean; error?: string; status?: string }
        | null

      if (!response.ok || !data?.ok) {
        setLogMessage({ tone: 'error', text: data?.error ?? 'The retry failed. Check the error for details.' })
      } else {
        setLogMessage({
          tone: 'success',
          text: data.status === 'already_sent' ? 'That email had already been sent.' : 'Retry sent successfully.',
        })
      }
      router.refresh()
    } catch {
      setLogMessage({ tone: 'error', text: 'Could not reach the server while retrying.' })
    }

    setRetryingId(null)
  }

  const summaryCards = [
    { label: 'Pending', value: stats.pending, icon: Clock3, tone: 'default' as const },
    { label: 'Sent', value: stats.sent, icon: MailCheck, tone: 'success' as const },
    { label: 'Failed', value: stats.failed, icon: AlertTriangle, tone: stats.failed > 0 ? ('warning' as const) : ('default' as const) },
  ]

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
      {logMessage ? <FormMessage tone={logMessage.tone}>{logMessage.text}</FormMessage> : null}

      <section aria-labelledby="delivery-history" className="rounded-3xl border border-border bg-card p-5 shadow-card sm:p-6">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 id="delivery-history" className="text-lg font-extrabold tracking-tight text-foreground">
              Delivery history
            </h2>
            <p className="mt-0.5 text-sm text-muted-foreground">Showing the 100 most recent emails.</p>
          </div>

          <div role="group" aria-label="Filter by delivery status" className="flex flex-wrap gap-1.5">
            {FILTERS.map((option) => {
              const active = filter === option.value
              const count =
                option.value === 'all'
                  ? logs.length
                  : logs.filter((log) => log.status === option.value).length
              return (
                <button
                  key={option.value}
                  type="button"
                  aria-pressed={active}
                  onClick={() => setFilter(option.value)}
                  className={cn(
                    'inline-flex h-9 items-center gap-1.5 rounded-xl px-3 text-[13px] font-bold transition-colors',
                    active ? 'bg-secondary text-primary' : 'text-muted-foreground hover:bg-muted hover:text-foreground',
                  )}
                >
                  {option.label}
                  <span className={cn('rounded-full px-1.5 text-[11px] tabular-nums', active ? 'bg-card' : 'bg-muted')}>
                    {count}
                  </span>
                </button>
              )
            })}
          </div>
        </div>

        {visibleLogs.length === 0 ? (
          <p className="mt-5 rounded-2xl border border-dashed border-border bg-muted/50 px-4 py-8 text-center text-sm text-muted-foreground">
            {logs.length === 0
              ? 'No emails have been logged yet. Send a test email or publish an update to get started.'
              : 'No emails match this filter.'}
          </p>
        ) : (
          <>
            <ul className="mt-5 flex flex-col gap-3 md:hidden">
              {visibleLogs.map((log) => (
                <li key={log.id} className="rounded-2xl border border-border bg-background p-4">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <p className="text-sm font-extrabold text-foreground">{KIND_LABELS[log.kind] ?? log.kind}</p>
                      <p className="mt-0.5 text-xs text-muted-foreground">{transportLabel(log.transport)}</p>
                    </div>
                    <span
                      className={cn(
                        'inline-flex shrink-0 rounded-full px-2.5 py-1 text-[11px] font-bold capitalize',
                        statusPillClasses(log.status),
                      )}
                    >
                      {log.status}
                    </span>
                  </div>

                  <dl className="mt-3 grid grid-cols-[auto_minmax(0,1fr)] gap-x-3 gap-y-1.5 text-[13px]">
                    <dt className="font-semibold text-muted-foreground">To</dt>
                    <dd className="break-all font-semibold text-foreground">{log.to_email}</dd>
                    <dt className="font-semibold text-muted-foreground">Subject</dt>
                    <dd className="text-muted-foreground">{log.subject}</dd>
                    <dt className="font-semibold text-muted-foreground">Created</dt>
                    <dd className="text-muted-foreground">{formatDateTime(log.created_at)}</dd>
                    <dt className="font-semibold text-muted-foreground">Attempts</dt>
                    <dd className="tabular-nums text-muted-foreground">{log.attempts}</dd>
                  </dl>

                  {log.last_error ? (
                    <p className="mt-3 break-words rounded-xl bg-destructive/10 px-3 py-2 text-xs leading-relaxed text-destructive">
                      {log.last_error}
                    </p>
                  ) : log.sent_at ? (
                    <p className="mt-3 text-xs text-muted-foreground">Sent {formatDateTime(log.sent_at)}</p>
                  ) : (
                    <p className="mt-3 text-xs text-muted-foreground">Queued</p>
                  )}

                  {log.status === 'failed' ? (
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => void handleRetry(log.id)}
                      disabled={retryingId !== null}
                      className="mt-3 h-9 rounded-xl border-border bg-card px-3 text-xs font-bold text-foreground hover:bg-muted"
                    >
                      {retryingId === log.id ? (
                        <Loader2 className="size-3.5 animate-spin" aria-hidden />
                      ) : (
                        <RefreshCw className="size-3.5" aria-hidden />
                      )}
                      Retry
                      <span className="sr-only"> email to {log.to_email}</span>
                    </Button>
                  ) : null}
                </li>
              ))}
            </ul>

            <div className="mt-5 hidden overflow-x-auto md:block">
              <table className="w-full min-w-[820px] border-collapse text-left text-sm">
                <caption className="sr-only">Recent email delivery log</caption>
                <thead>
                  <tr className="border-b border-border text-[11px] font-extrabold uppercase tracking-[0.1em] text-muted-foreground">
                    <th scope="col" className="py-2 pr-3 font-extrabold">Type</th>
                    <th scope="col" className="py-2 pr-3 font-extrabold">Recipient &amp; subject</th>
                    <th scope="col" className="py-2 pr-3 font-extrabold">Status</th>
                    <th scope="col" className="py-2 pr-3 font-extrabold">Attempts</th>
                    <th scope="col" className="py-2 pr-3 font-extrabold">Created</th>
                    <th scope="col" className="py-2 pr-3 font-extrabold">Details</th>
                    <th scope="col" className="py-2 font-extrabold">
                      <span className="sr-only">Actions</span>
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {visibleLogs.map((log) => (
                    <tr key={log.id} className="border-b border-border/70 align-top last:border-b-0">
                      <td className="py-3 pr-3">
                        <span className="font-bold text-foreground">{KIND_LABELS[log.kind] ?? log.kind}</span>
                        <span className="mt-0.5 block text-xs text-muted-foreground">
                          {transportLabel(log.transport)}
                        </span>
                      </td>
                      <td className="max-w-[280px] py-3 pr-3">
                        <span className="block truncate font-semibold text-foreground">{log.to_email}</span>
                        <span className="mt-0.5 line-clamp-2 text-xs leading-relaxed text-muted-foreground">
                          {log.subject}
                        </span>
                      </td>
                      <td className="py-3 pr-3">
                        <span
                          className={cn(
                            'inline-flex rounded-full px-2.5 py-1 text-xs font-bold capitalize',
                            statusPillClasses(log.status),
                          )}
                        >
                          {log.status}
                        </span>
                      </td>
                      <td className="py-3 pr-3 tabular-nums text-muted-foreground">{log.attempts}</td>
                      <td className="whitespace-nowrap py-3 pr-3 text-xs text-muted-foreground">
                        {formatDateTime(log.created_at)}
                      </td>
                      <td className="min-w-[180px] max-w-[260px] py-3 pr-3">
                        {log.last_error ? (
                          <p className="break-words text-xs leading-relaxed text-destructive">{log.last_error}</p>
                        ) : log.sent_at ? (
                          <p className="text-xs text-muted-foreground">Sent {formatDateTime(log.sent_at)}</p>
                        ) : (
                          <p className="text-xs text-muted-foreground">Queued</p>
                        )}
                      </td>
                      <td className="py-3">
                        {log.status === 'failed' ? (
                          <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            onClick={() => void handleRetry(log.id)}
                            disabled={retryingId !== null}
                            className="h-8 rounded-lg border-border bg-card px-3 text-xs font-bold text-foreground hover:bg-muted"
                          >
                            {retryingId === log.id ? (
                              <Loader2 className="size-3.5 animate-spin" aria-hidden />
                            ) : (
                              <RefreshCw className="size-3.5" aria-hidden />
                            )}
                            Retry
                            <span className="sr-only"> email to {log.to_email}</span>
                          </Button>
                        ) : null}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </>
        )}
      </section>
    </div>
  )
}
