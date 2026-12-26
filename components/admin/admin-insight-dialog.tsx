'use client'

import { useState, type ReactNode } from 'react'
import { Eye, Loader2 } from 'lucide-react'
import useSWR from 'swr'
import { AdminDetailDialog } from '@/components/admin/admin-detail-dialog'
import { LogDetailDialog } from '@/components/admin/log-detail-dialog'
import { FormMessage } from '@/components/ui/field'
import { KIND_LABELS, formatDate, formatDateTime, statusPillClasses } from '@/lib/admin/present'
import type {
  AdminInsightKind,
  AdminInsightStatus,
  AdminInsightSuccess,
  AdminLogRow,
} from '@/lib/admin/types'
import { cn } from '@/lib/utils'

export type InsightTarget = { kind: AdminInsightKind; status?: AdminInsightStatus }

const EMPTY_MESSAGES: Record<AdminInsightKind, string> = {
  users: 'No registered users yet.',
  items: 'No items have been saved yet.',
  support: 'No support messages yet.',
  emails: 'No emails match this status.',
}

export function insightTitle(target: InsightTarget): string {
  if (target.kind === 'users') return 'Registered users'
  if (target.kind === 'items') return 'Saved items'
  if (target.kind === 'support') return 'Support messages'
  if (target.status === 'pending') return 'Pending email queue'
  if (target.status === 'failed') return 'Failed email deliveries'
  return 'Sent emails'
}

function insightDescription(target: InsightTarget): string {
  if (target.kind === 'users') return 'Every registered account with profile name, confirmation and saved items.'
  if (target.kind === 'items') return 'The most recently saved items with owner, room, location and notes.'
  if (target.kind === 'support') return 'Full messages received from the contact form, newest first.'
  if (target.status === 'pending') return 'Emails waiting to be sent from the queue.'
  if (target.status === 'failed') return 'Emails that could not be delivered and can be retried.'
  return 'The most recent emails delivered successfully.'
}

function insightUrl(target: InsightTarget): string {
  const params = new URLSearchParams({ type: target.kind })
  if (target.kind === 'emails') params.set('status', target.status ?? 'sent')
  return `/api/admin/overview/insight?${params.toString()}`
}

async function fetchInsight(url: string): Promise<AdminInsightSuccess> {
  const response = await fetch(url, { headers: { Accept: 'application/json' }, cache: 'no-store' })
  const payload = (await response.json().catch(() => null)) as Record<string, unknown> | null
  if (!response.ok || !payload || payload.ok !== true) {
    const message = typeof payload?.error === 'string' ? payload.error : 'Could not load these details. Try again.'
    throw new Error(message)
  }
  return payload as unknown as AdminInsightSuccess
}

function fullName(firstName: string, lastName: string, email: string): string {
  return `${firstName} ${lastName}`.trim() || email
}

function Badge({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <span className={cn('inline-flex rounded-full px-2.5 py-0.5 text-[11px] font-bold capitalize', className)}>
      {children}
    </span>
  )
}

type AdminInsightDialogProps = {
  target: InsightTarget | null
  onClose: () => void
}

export function AdminInsightDialog({ target, onClose }: AdminInsightDialogProps) {
  const [viewLogId, setViewLogId] = useState<string | null>(null)
  const { data, error, isLoading } = useSWR(target ? insightUrl(target) : null, fetchInsight, {
    revalidateOnFocus: false,
    shouldRetryOnError: false,
  })

  return (
    <>
      <AdminDetailDialog
        open={target !== null}
        title={target ? insightTitle(target) : 'Details'}
        description={target ? insightDescription(target) : null}
        onClose={onClose}
        widthClassName="max-w-3xl"
      >
        {isLoading && !data ? (
          <p className="flex items-center gap-2 text-sm text-muted-foreground">
            <Loader2 className="size-4 animate-spin" aria-hidden />
            Loading details…
          </p>
        ) : error && !data ? (
          <FormMessage tone="error">
            {error instanceof Error ? error.message : 'Could not load these details. Try again.'}
          </FormMessage>
        ) : data ? (
          data.rows.length === 0 ? (
            <p className="rounded-2xl border border-dashed border-border bg-muted/50 px-4 py-8 text-center text-sm text-muted-foreground">
              {EMPTY_MESSAGES[data.type]}
            </p>
          ) : data.type === 'users' ? (
            <ul className="flex flex-col gap-3">
              {data.rows.map((user) => (
                <li key={user.id} className="rounded-2xl border border-border bg-background px-4 py-3.5">
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div className="min-w-0">
                      <p className="break-words text-sm font-extrabold text-foreground">
                        {fullName(user.firstName, user.lastName, user.email)}
                      </p>
                      <p className="mt-0.5 break-all text-[13px] text-muted-foreground">{user.email}</p>
                    </div>
                    <Badge className={user.confirmed ? 'bg-secondary text-primary-deep' : 'bg-destructive/10 text-destructive'}>
                      {user.confirmed ? 'Confirmed' : 'Unconfirmed'}
                    </Badge>
                  </div>
                  <dl className="mt-3 grid grid-cols-2 gap-x-4 gap-y-1.5 text-[13px] sm:grid-cols-4">
                    <div>
                      <dt className="font-semibold text-muted-foreground">Joined</dt>
                      <dd className="text-foreground">{formatDate(user.joinedAt)}</dd>
                    </div>
                    <div>
                      <dt className="font-semibold text-muted-foreground">Last sign in</dt>
                      <dd className="text-foreground">{user.lastSignInAt ? formatDateTime(user.lastSignInAt) : 'Never'}</dd>
                    </div>
                    <div>
                      <dt className="font-semibold text-muted-foreground">Items saved</dt>
                      <dd className="tabular-nums text-foreground">{user.itemsCount}</dd>
                    </div>
                    <div>
                      <dt className="font-semibold text-muted-foreground">User ID</dt>
                      <dd className="break-all font-mono text-[11px] text-muted-foreground">{user.id}</dd>
                    </div>
                  </dl>
                </li>
              ))}
            </ul>
          ) : data.type === 'items' ? (
            <ul className="flex flex-col gap-3">
              {data.rows.map((item) => (
                <li key={item.id} className="rounded-2xl border border-border bg-background px-4 py-3.5">
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div className="min-w-0">
                      <p className="break-words text-sm font-extrabold text-foreground">{item.name}</p>
                      <p className="mt-0.5 break-all text-[13px] text-muted-foreground">
                        {item.ownerName ? `${item.ownerName} · ` : ''}
                        {item.ownerEmail ?? 'Unknown owner'}
                      </p>
                    </div>
                    <div className="flex shrink-0 flex-wrap items-center gap-1.5">
                      {item.isFavourite ? <Badge className="bg-secondary text-primary-deep">Favourite</Badge> : null}
                      <Badge className="bg-muted text-muted-foreground">Saved {formatDate(item.createdAt)}</Badge>
                    </div>
                  </div>
                  <p className="mt-2 flex flex-wrap gap-x-3 gap-y-1 text-[13px] text-foreground">
                    {item.room ? <span>Room: {item.room}</span> : null}
                    {item.category ? <span>Category: {item.category}</span> : null}
                    {item.location ? <span>Location: {item.location}</span> : null}
                    {item.exactLocation ? <span>Exact spot: {item.exactLocation}</span> : null}
                  </p>
                  {item.notes ? (
                    <p className="mt-2 whitespace-pre-wrap break-words rounded-xl bg-muted/60 px-3 py-2 text-[13px] leading-relaxed text-foreground">
                      {item.notes}
                    </p>
                  ) : null}
                </li>
              ))}
            </ul>
          ) : data.type === 'support' ? (
            <ul className="flex flex-col gap-3">
              {data.rows.map((message) => (
                <li key={message.id} className="rounded-2xl border border-border bg-background px-4 py-3.5">
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div className="min-w-0">
                      <p className="break-words text-sm font-extrabold text-foreground">{message.subject}</p>
                      <p className="mt-0.5 break-words text-[13px] text-muted-foreground">
                        {message.name} · <span className="break-all">{message.email}</span>
                      </p>
                    </div>
                    <div className="flex shrink-0 flex-wrap items-center gap-1.5">
                      <Badge className="bg-muted text-muted-foreground">{message.category}</Badge>
                      <Badge className="bg-secondary text-primary-deep">{message.status}</Badge>
                    </div>
                  </div>
                  <p className="mt-1 text-[11px] text-muted-foreground">
                    {message.referenceId ? `Reference ${message.referenceId} · ` : ''}
                    {formatDateTime(message.createdAt)}
                  </p>
                  <p className="mt-2 whitespace-pre-wrap break-words rounded-xl bg-muted/60 px-3 py-2 text-[13px] leading-relaxed text-foreground">
                    {message.message}
                  </p>
                </li>
              ))}
            </ul>
          ) : (
            <ul className="flex flex-col gap-2.5">
              {data.rows.map((log: AdminLogRow) => (
                <li
                  key={log.id}
                  className="flex flex-col gap-2 rounded-2xl border border-border bg-background px-4 py-3 sm:flex-row sm:items-start sm:justify-between"
                >
                  <div className="min-w-0">
                    <p className="text-sm font-extrabold text-foreground">{KIND_LABELS[log.kind] ?? log.kind}</p>
                    <p className="mt-0.5 break-all text-[13px] text-muted-foreground">{log.to_email}</p>
                    <p className="mt-0.5 line-clamp-2 text-[13px] text-muted-foreground">{log.subject}</p>
                    {log.last_error ? (
                      <p className="mt-1.5 break-words rounded-lg bg-destructive/10 px-2.5 py-1.5 text-xs leading-relaxed text-destructive">
                        {log.last_error}
                      </p>
                    ) : null}
                  </div>
                  <div className="flex shrink-0 items-center gap-2 sm:flex-col sm:items-end">
                    <div className="flex items-center gap-2">
                      <Badge className={statusPillClasses(log.status)}>{log.status}</Badge>
                      <button
                        type="button"
                        onClick={() => setViewLogId(log.id)}
                        aria-label={`View complete delivery details for ${log.to_email}`}
                        title="View complete log content"
                        className="grid size-8 place-items-center rounded-lg text-primary transition-colors hover:bg-secondary focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-primary/20"
                      >
                        <Eye className="size-4" aria-hidden />
                      </button>
                    </div>
                    <span className="whitespace-nowrap text-[11px] text-muted-foreground">
                      {formatDateTime(log.sent_at ?? log.created_at)}
                    </span>
                  </div>
                </li>
              ))}
            </ul>
          )
        ) : null}
      </AdminDetailDialog>

      <LogDetailDialog logId={viewLogId} onClose={() => setViewLogId(null)} />
    </>
  )
}
